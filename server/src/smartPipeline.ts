/**
 * OneAI Smart OCR Pipeline Orchestrator.
 * Manages a single warm CPU Python worker (RapidOCR + Tesseract TSV + RapidLaTeXOCR/Pix2Tex + SymPy)
 * and pairs it with Apple Vision (macOS) or OpenRouter vision (optional) for independent verification.
 * Preserves original scans, diagrams, option order, and real confidence metrics.
 */
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  type ContentBlock,
  type DetectedRegion,
  type OptionBlock,
  type VerificationMeta,
  type VerificationStatus,
  blocksToPlainString,
} from './contentBlocks'
import {
  canonicalMath,
  detectConfusionFlags,
  hasValidLatexSyntax,
  isSafeLatex,
  mathCompareKey,
  unicodeMathToLatex,
} from './latexSafety'

export type RawLineBox = { text: string; confidence: number; box: [number, number, number, number] }
export type VisionImageResult = { width: number; height: number; lines: RawLineBox[] }

export type SmartBlock = {
  type: 'text' | 'math' | 'diagram' | 'table'
  value?: string
  latex?: string
  text?: string
  rapidText?: string
  tesseractText?: string
  rapidConf?: number | null
  tesseractConf?: number | null
  mathCandidate?: boolean
  display?: boolean
  box?: [number, number, number, number]
  crop?: [number, number, number, number, number, number]
  dataUrl?: string
  alt?: string
  status?: VerificationStatus
}

export type SmartOption = {
  id: string
  box: [number, number, number, number]
  valueBox: [number, number, number, number]
  rapidText: string
  tesseractText: string
  rapidConf: number | null
  tesseractConf: number | null
  latex: string
  mathEngine: string
  isMath: boolean
  cropDataUrl: string
}

export type PythonAnalyzeResult = {
  ok: boolean
  error?: string
  kind?: string
  imageWidth?: number
  imageHeight?: number
  skewAngle?: number
  inverted?: boolean
  engines?: string[]
  meanConfidence?: number | null
  blocks?: SmartBlock[]
  options?: SmartOption[]
  detectedRegions?: DetectedRegion[]
  hasDiagram?: boolean
  hasTable?: boolean
  processingMs?: number
}

export type SmartQuestionResult = {
  ok: boolean
  /** Plain/LaTeX stem text for backward-compatible fields (`q`) */
  question: string
  /** Plain/LaTeX options in exact original order (`opts`) */
  options: string[]
  /** Plain/LaTeX solution steps (`exp`) */
  solution: string
  contentBlocks: ContentBlock[]
  optionBlocks: OptionBlock[]
  solutionBlocks: ContentBlock[]
  diagramUrl: string | null
  diagramCrop: [number, number, number, number, number, number] | null
  solutionDiagramUrl: string | null
  detectedRegions: DetectedRegion[]
  solutionRegions: DetectedRegion[]
  verificationStatus: VerificationStatus
  verificationMeta: VerificationMeta
  readings: {
    question: Record<string, string>
    options: Record<string, string[]>
    solution: Record<string, string>
  }
  /** Non-empty reasons for reviewer */
  reasons: string[]
  /** Per-option crop URLs for uncertain math options so reviewers keep original visual proof */
  optionCropUrls: Array<string | null>
  hasDiagram: boolean
  hasTable: boolean
  hasSolutionDiagram: boolean
}

function resolvePythonBin(): string {
  const configured = process.env.ONEAI_PYTHON_BIN?.trim()
  if (configured && existsSync(configured)) return configured
  const workerVenv = join(import.meta.dir, '..', 'worker', '.venv', 'bin', 'python')
  if (existsSync(workerVenv)) return workerVenv
  return 'python3'
}

type PendingReq = {
  resolve: (val: Record<string, unknown>) => void
  reject: (err: Error) => void
  timer: ReturnType<typeof setTimeout>
}

/**
 * Single warm persistent subprocess running smart_ocr.py --serve.
 * Loads RapidOCR and RapidLaTeXOCR/Pix2Tex ONCE per worker instead of per question.
 */
class SmartOcrWorker {
  private proc: Bun.Subprocess<'pipe', 'pipe', 'ignore'> | null = null
  private seq = 0
  private pending = new Map<number, PendingReq>()
  private buffer = ''
  private reading = false
  private idleTimer: ReturnType<typeof setTimeout> | null = null
  private queueChain: Promise<void> = Promise.resolve()

  private start() {
    if (this.proc) return
    const python = resolvePythonBin()
    const script = join(import.meta.dir, 'smart_ocr.py')
    this.proc = Bun.spawn([python, script, '--serve'], {
      stdin: 'pipe',
      stdout: 'pipe',
      stderr: 'ignore',
      env: {
        PATH: process.env.PATH || '',
        HOME: process.env.HOME || '',
        OMP_THREAD_LIMIT: '1',
        OPENBLAS_NUM_THREADS: '1',
        MKL_NUM_THREADS: '1',
        ONEAI_MATH_ENGINE: process.env.ONEAI_MATH_ENGINE || 'auto',
        PYTHONUNBUFFERED: '1',
      },
    })
    this.buffer = ''
    this.pumpStdout()
    this.proc.exited.then(() => {
      this.proc = null
      for (const [, p] of this.pending) {
        clearTimeout(p.timer)
        p.reject(new Error('OCR worker exited'))
      }
      this.pending.clear()
    })
  }

  private async pumpStdout() {
    if (this.reading || !this.proc) return
    this.reading = true
    const reader = this.proc.stdout.getReader()
    const decoder = new TextDecoder()
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        this.buffer += decoder.decode(value, { stream: true })
        let idx: number
        while ((idx = this.buffer.indexOf('\n')) !== -1) {
          const line = this.buffer.slice(0, idx).trim()
          this.buffer = this.buffer.slice(idx + 1)
          if (!line) continue
          try {
            const msg = JSON.parse(line) as Record<string, unknown>
            const id = Number(msg.id)
            const entry = this.pending.get(id)
            if (entry) {
              this.pending.delete(id)
              clearTimeout(entry.timer)
              entry.resolve(msg)
            }
          } catch {
            // Ignore non-JSON stray output from third-party libraries
          }
        }
      }
    } catch {
      // Stream closed on exit/kill
    } finally {
      this.reading = false
    }
  }

  private scheduleIdleStop() {
    if (this.idleTimer) clearTimeout(this.idleTimer)
    // Release model RAM after 5 minutes of inactivity on shared CPU Space.
    const ttl = Number(process.env.ONEAI_WORKER_IDLE_MS || 300000)
    if (ttl <= 0) return
    this.idleTimer = setTimeout(() => {
      if (this.pending.size === 0) this.stop()
    }, ttl)
  }

  stop() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer)
      this.idleTimer = null
    }
    if (this.proc) {
      try {
        this.proc.kill()
      } catch {}
      this.proc = null
    }
  }

  async request<T = Record<string, unknown>>(payload: Record<string, unknown>, timeoutMs = 45000): Promise<T> {
    if (this.idleTimer) clearTimeout(this.idleTimer)
    const run = () =>
      new Promise<T>((resolve, reject) => {
        try {
          this.start()
        } catch (err) {
          return reject(err instanceof Error ? err : new Error('Failed to start OCR worker'))
        }
        const id = ++this.seq
        const timer = setTimeout(() => {
          this.pending.delete(id)
          // Kill wedged worker so next request starts clean.
          this.stop()
          reject(new Error('OCR worker timed out'))
        }, timeoutMs)
        this.pending.set(id, {
          resolve: (val) => resolve(val as T),
          reject,
          timer,
        })
        try {
          this.proc!.stdin.write(JSON.stringify({ ...payload, id }) + '\n')
          this.proc!.stdin.flush()
        } catch (err) {
          this.pending.delete(id)
          clearTimeout(timer)
          this.stop()
          reject(err instanceof Error ? err : new Error('OCR worker write failed'))
        }
      })
    // Serialize calls through one worker so CPU/RAM stay strictly bounded.
    const result = this.queueChain.then(run, run)
    this.queueChain = result.then(
      () => undefined,
      () => undefined,
    )
    try {
      return await result
    } finally {
      this.scheduleIdleStop()
    }
  }
}

export const ocrWorker = new SmartOcrWorker()

export async function smartWorkerHealth(probeMath = false) {
  try {
    return await ocrWorker.request<{
      ok: boolean
      rapidOcr: boolean
      mathEngine: string | null
      sympy: boolean
      tesseractLangs: string
    }>({ action: 'health', mathOcr: probeMath }, probeMath ? 40000 : 12000)
  } catch {
    return {
      ok: false,
      rapidOcr: false,
      mathEngine: null,
      sympy: false,
      tesseractLangs: '',
    }
  }
}

export async function readAppleVisionBoxes(scans: string[]): Promise<VisionImageResult[] | null> {
  if (process.platform !== 'darwin' || !scans.length) return null
  try {
    const child = Bun.spawn(['/usr/bin/swift', join(import.meta.dir, 'scanVision.swift'), '--boxes'], {
      stdin: new Blob([JSON.stringify(scans)]),
      stdout: 'pipe',
      stderr: 'ignore',
      env: { PATH: process.env.PATH || '', HOME: process.env.HOME || '' },
      timeout: 30000,
    })
    const [code, output] = await Promise.all([child.exited, new Response(child.stdout).text()])
    if (code !== 0) return null
    const parsed = JSON.parse(output) as VisionImageResult[]
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function cleanTextLine(s: string): string {
  return s
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\uFFFD/g, '')
    .trim()
}

function overlapY(a: [number, number, number, number], b: [number, number, number, number]): boolean {
  const cyA = a[1] + a[3] / 2
  const cyB = b[1] + b[3] / 2
  return cyA >= b[1] - 6 && cyA <= b[1] + b[3] + 6 && Math.abs(cyA - cyB) <= Math.max(14, Math.max(a[3], b[3]) * 0.75)
}

function visionTextInBox(vision: VisionImageResult | null, box: [number, number, number, number]): { text: string; conf: number | null } {
  if (!vision || !vision.lines.length) return { text: '', conf: null }
  const hits = vision.lines.filter((ln) => overlapY(ln.box, box))
  if (!hits.length) return { text: '', conf: null }
  // Sort strictly in reading order (top-to-bottom baseline group, THEN left-to-right).
  // Never sort purely by box[0] — slight x jitter (e.g. -1 vs 0) can swap stacked lines!
  hits.sort((a, b) => {
    const cyA = a.box[1] + a.box[3] / 2
    const cyB = b.box[1] + b.box[3] / 2
    if (Math.abs(cyA - cyB) > Math.max(6, Math.min(a.box[3], b.box[3]) * 0.42)) {
      return cyA - cyB
    }
    return a.box[0] - b.box[0]
  })
  const text = hits.map((h) => h.text).join(' ').trim()
  const conf = hits.reduce((sum, h) => sum + h.confidence, 0) / hits.length
  return { text, conf: Math.round(conf * 10000) / 10000 }
}

function normalizeProseForMatch(s: string): string {
  return canonicalMath(s)
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f∠△≅√πθ±×÷≥≤≠≈°²³.,()\-+=/ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function stripLeadingOptionLabel(s: string): string {
  return s
    .trim()
    .replace(/^\(([АВСЕ])\)\s*/i, '')
    .replace(/^(?:\([A-Fa-f1-6]\)|[A-Fa-f1-6][.)])\s*/, '')
    .trim()
}

/**
 * Guard against Pix2Tex/LaTeX-OCR hallucinations on plain-text crops or units:
 * rejects implausible LaTeX commands (e.g., `\cot` for `cm`, `\Pi` for `m`, `\mathbb{Z}` for `∠`,
 * `\operatorname{sem}` for `5 cm`) when the independent text OCR engines do not support them.
 */
function isPlausibleLatex(latex: string, textRef: string): boolean {
  if (!latex || !isSafeLatex(latex).safe || !hasValidLatexSyntax(latex)) return false
  // Multi-line prose wrapped in \begin{array} is not a formula!
  if (/\\begin\{array\}/.test(latex) && /[a-z]{4,}/i.test(textRef) && (textRef.match(/\b[a-z]{3,}\b/g) || []).length >= 4) {
    return false
  }
  const refLower = textRef.toLowerCase()
  const badCmds: Array<[RegExp, string]> = [
    [/\\(?:sin|cos|tan|cot|sec|csc)(?![a-zA-Z])/i, 'trig'],
    [/\\mathbb(?![a-zA-Z])/i, 'bb'],
    [/\\mathsf(?![a-zA-Z])/i, 'sf'],
    [/\\complement(?![a-zA-Z])/i, 'comp'],
    [/\\mathfrak(?![a-zA-Z])|\\mathcal(?![a-zA-Z])/i, 'fancy'],
    [/\\operatorname\{(?:sem|deg)\}/i, 'unit'],
    [/\\Pi(?![a-zA-Z])/, 'cap_pi'],
    [/\\scriptstyle(?![a-zA-Z])/i, 'script'],
  ]
  for (const [re, kind] of badCmds) {
    if (!re.test(latex)) continue
    if (kind === 'trig' && /\b(?:sin|cos|tan|cot|sec|csc)\b/i.test(refLower)) continue
    return false
  }
  // Check numeric digit sequences agree when textRef has clear multi-digit numbers (prevents 1211 -> 121).
  const refNums = [...refLower.matchAll(/\d{2,}/g)].map((m) => m[0])
  if (refNums.length) {
    const latexDigits = latex.replace(/\s+/g, '').replace(/\{\s*\}/g, '')
    // Only reject if a >= 3-digit number from text OCR is completely missing from LaTeX output.
    for (const num of refNums) {
      if (num.length >= 3 && !latexDigits.includes(num)) return false
    }
  }
  return true
}

/**
 * Flag likely serif-math OCR corruptions inside plain OCR text so we NEVER
 * falsely report "matched" just because three plain-text engines made the same mistake
 * (e.g. `4 PQR`, `<R = LP`, `LACO = LBDO`, `AABC E A DEF`, `2v3`, `cm?`, `sq.urits`).
 */
function detectCorruptedMathGlyphs(text: string): string[] {
  const flags: string[] = []
  if (/(?:^|\s)4\s+[A-Z]{2,3}\b/.test(text)) flags.push('△ vs 4')
  if (/(?:^|\s)[AД]([A-Z]{3})\b/.test(text)) flags.push('△ vs A')
  if (/(?:^|\s)(?:L|<)[A-Z]{1,3}\s*=\s*(?:L|<)[A-Z]{1,3}\b/.test(text)) flags.push('∠ vs L/<')
  if (/(?:^|\s)L(?:O[A-Z]{2}|[A-Z]{2,3})\b/.test(text) && !/\b(?:LAB|LED|LCD|LAW|LET|LOW|LOG|LOT)\b/.test(text)) flags.push('∠ vs L')
  if (/\b[A-Z]{3}\s+E\s+[A-Z]{3}\b/.test(text)) flags.push('≅ vs E')
  if (/\d\s*[vV]\s*\d/.test(text) || /(?:^|\s)[vV]s\s*\(/.test(text)) flags.push('√ vs V')
  if (/(?:^|\s)\d+(?:\.\d+)?\s+2\s*(?:cm|mm|m|km)\b/i.test(text)) flags.push('cm² vs cm')
  if (/\b(?:cm|mm|m|km)\s*\?|\b[cC][mM]\s*2\b/.test(text)) flags.push('cm² vs cm')
  if (/sq\.\s*(?:urits|unjts|u\s*r\s*i\s*t\s*s)/i.test(text)) flags.push('units OCR unclear')
  return [...new Set(flags)]
}

/**
 * Reconcile multiple independent engine readings for a single math/text region.
 * Never silently replaces a disputed symbol; records exact confusion flags and picks
 * the safest representation while preserving original crop references when uncertain.
 */
function reconcileRegionText(
  candidates: Array<{ engine: string; text: string; conf: number | null; isLatex?: boolean }>,
): {
  chosen: string
  latex: string
  agreed: boolean
  conf: number | null
  confusionFlags: string[]
  status: VerificationStatus
  engines: string[]
} {
  const usable = candidates.filter((c) => c.text && c.text.trim())
  if (!usable.length) {
    return {
      chosen: '',
      latex: '',
      agreed: false,
      conf: null,
      confusionFlags: [],
      status: 'original_image_required',
      engines: [],
    }
  }
  const engines = usable.map((c) => c.engine)
  const confVals = usable.map((c) => c.conf).filter((c): c is number => c !== null && Number.isFinite(c))
  const meanConf = confVals.length ? Math.round((confVals.reduce((a, b) => a + b, 0) / confVals.length) * 10000) / 10000 : null

  // Collect confusion flags across all non-LaTeX pairs + LaTeX canonical comparisons
  const flags = new Set<string>()
  let allMatch = usable.length >= 2
  const keys = usable.map((c) => mathCompareKey(c.text))
  const firstKey = keys[0]
  if (keys.some((k) => k !== firstKey)) allMatch = false
  for (let i = 0; i < usable.length; i++) {
    for (let j = i + 1; j < usable.length; j++) {
      for (const f of detectConfusionFlags(usable[i].text, usable[j].text)) flags.add(f)
    }
  }

  // Prefer highest real-confidence OCR text, penalizing obvious garbage characters
  // (e.g. Ukrainian/Cyrillic junk `₴`, `т`, `Д`, or `cm?`/`cm'` when another engine is clean).
  const textCands = usable.filter((c) => !c.isLatex)
  const junkPenalty = (s: string) => {
    let pen = 0
    if (/[₴тДбгжзйлпфцчшщъыьэюя]/i.test(s)) pen += 0.45
    if (/(?:cm|mm|m|km)\s*['"?]/i.test(s)) pen += 0.25
    if (/\d[vV]I\d/.test(s)) pen += 0.3
    return pen
  }
  const squash = (s: string) => s.toLowerCase().replace(/\s+/g, '')
  const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length
  textCands.sort((a, b) => {
    const scoreA = (a.conf ?? 0.5) - junkPenalty(a.text)
    const scoreB = (b.conf ?? 0.5) - junkPenalty(b.text)
    if (squash(a.text) === squash(b.text) && wordCount(a.text) !== wordCount(b.text)) {
      return wordCount(b.text) - wordCount(a.text)
    }
    return scoreB - scoreA
  })
  const bestText = textCands[0]?.text || usable[0].text
  // Check for LaTeX-OCR hallucinations BEFORE accepting any LaTeX string.
  const rawLatex = usable.find((c) => c.isLatex)?.text || ''
  const chosenLatex = rawLatex && isPlausibleLatex(rawLatex, bestText) ? rawLatex : ''
  if (rawLatex && !chosenLatex) {
    flags.add('LaTeX-OCR disagreed with text OCR')
  }
  // Never blindly mark corrupted serif-math glyphs (4 PQR, <R = LP, V15) as "matched"!
  for (const f of detectCorruptedMathGlyphs(chosenLatex || bestText)) {
    if (!chosenLatex || !/\\(?:angle|triangle|Delta|cong|sqrt)/.test(chosenLatex)) flags.add(f)
  }

  // Check if at least two independent engines agree (strong evidence!)
  let pairAgreed = false
  for (let i = 0; i < usable.length; i++) {
    for (let j = i + 1; j < usable.length; j++) {
      if (usable[i].engine === usable[j].engine) continue
      if (usable[i].isLatex && !chosenLatex) continue
      if (usable[j].isLatex && !chosenLatex) continue
      if (mathCompareKey(usable[i].text) === mathCompareKey(usable[j].text)) {
        pairAgreed = true
        break
      }
      if (normalizeProseForMatch(usable[i].text) === normalizeProseForMatch(usable[j].text)) {
        pairAgreed = true
        break
      }
    }
    if (pairAgreed) break
  }

  const confusionFlags = [...flags]
  let status: VerificationStatus
  if (rawLatex && !chosenLatex) {
    status = 'needs_review'
  } else if (confusionFlags.length > 0 && !pairAgreed) {
    status = 'low_confidence'
  } else if (confusionFlags.length > 0) {
    status = 'needs_review'
  } else if (meanConf !== null && meanConf < 0.72) {
    status = 'low_confidence'
  } else if (pairAgreed && (meanConf === null || meanConf >= 0.85)) {
    status = 'matched'
  } else if (pairAgreed && (meanConf === null || meanConf >= 0.78)) {
    status = 'needs_review'
  } else {
    status = usable.length >= 2 ? 'needs_review' : meanConf !== null && meanConf >= 0.9 ? 'needs_review' : 'low_confidence'
  }

  return {
    chosen: bestText,
    latex: chosenLatex,
    agreed: pairAgreed || allMatch,
    conf: meanConf,
    confusionFlags,
    status,
    engines,
  }
}

export function hashScanKey(parts: unknown[]): string {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex')
}

export async function analyzeQuestionScans(input: {
  questionScan?: string
  solutionScan?: string
  optionCount: number
  mathOcr?: boolean
  language?: string
  engineMode?: string
  /** Optional external vision reading already obtained (e.g. from OpenRouter) */
  externalVision?: { question: string; options: string[]; solution: string; model: string } | null
}): Promise<SmartQuestionResult> {
  const t0 = performance.now()
  const count = Math.max(2, Math.min(6, input.optionCount || 4))
  const mathOcr = input.mathOcr !== false
  const lang = input.language || 'auto'

  const qScan = input.questionScan || ''
  const sScan = input.solutionScan || ''

  // Run Python layout + RapidOCR + Tesseract TSV + RapidLaTeXOCR/Pix2Tex AND macOS Apple Vision in parallel!
  const visionTargets = [qScan, sScan].filter(Boolean)
  const [pyQ, pyS, visionResults] = await Promise.all([
    qScan
      ? ocrWorker.request<PythonAnalyzeResult>({
          action: 'analyze',
          image: qScan,
          kind: 'question',
          expectedOptions: count,
          mathOcr,
          lang,
        })
      : Promise.resolve(null),
    sScan
      ? ocrWorker.request<PythonAnalyzeResult>({
          action: 'analyze',
          image: sScan,
          kind: 'solution',
          expectedOptions: 0,
          mathOcr,
          lang,
        })
      : Promise.resolve(null),
    visionTargets.length && process.platform === 'darwin'
      ? readAppleVisionBoxes([qScan, sScan])
      : Promise.resolve(null),
  ])

  const visionQ = visionResults?.[0] || null
  const visionS = visionResults?.[1] || null
  const enginesSet = new Set<string>()
  const allConfs: number[] = []
  const confusionSet = new Set<string>()
  const reasons = new Set<string>()
  let symbolicVerified = false

  if (qScan && (!pyQ || !pyQ.ok)) {
    reasons.add('Question image processing failed; original scan retained.')
  }
  if (sScan && (!pyS || !pyS.ok)) {
    reasons.add('Solution image processing failed; original scan retained.')
  }

  for (const e of pyQ?.engines || []) enginesSet.add(e)
  for (const e of pyS?.engines || []) enginesSet.add(e)
  if (visionQ?.lines.length || visionS?.lines.length) enginesSet.add('apple-vision')
  if (input.externalVision?.model) enginesSet.add(input.externalVision.model)

  // --- Process Question Stem & Diagrams ---
  const contentBlocks: ContentBlock[] = []
  const stemPlainParts: string[] = []
  const rapidStemLines: string[] = []
  const tessStemLines: string[] = []
  const visionStemLines: string[] = []
  let diagramUrl: string | null = null
  let diagramCrop: [number, number, number, number, number, number] | null = null
  let stemStatus: VerificationStatus = 'matched'

  const statusRank: Record<VerificationStatus, number> = {
    matched: 0,
    manually_verified: 0,
    needs_review: 1,
    low_confidence: 2,
    original_image_required: 3,
    processing_failed: 4,
  }
  const escalate = (current: VerificationStatus, next: VerificationStatus): VerificationStatus =>
    statusRank[next] > statusRank[current] ? next : current

  if (pyQ?.ok) {
    for (const blk of pyQ.blocks || []) {
      if (blk.type === 'diagram' || blk.type === 'table') {
        if (blk.dataUrl && !diagramUrl) {
          diagramUrl = blk.dataUrl
          diagramCrop = blk.crop || null
        }
        contentBlocks.push(
          blk.type === 'diagram'
            ? { type: 'diagram', url: blk.dataUrl || '', crop: blk.crop, alt: blk.alt || 'Question diagram', status: 'needs_review' }
            : { type: 'table', url: blk.dataUrl || '', crop: blk.crop, alt: blk.alt || 'Question table', status: 'original_image_required' },
        )
        reasons.add(blk.type === 'diagram' ? 'Diagram preserved as image crop' : 'Table preserved as image crop')
        stemStatus = escalate(stemStatus, blk.type === 'table' ? 'original_image_required' : 'needs_review')
        continue
      }

      const box = blk.box || [0, 0, 0, 0]
      const vis = visionTextInBox(visionQ, box)
      if (blk.rapidText) rapidStemLines.push(blk.rapidText)
      if (blk.tesseractText) tessStemLines.push(blk.tesseractText)
      if (vis.text) visionStemLines.push(vis.text)

      const candidates: Array<{ engine: string; text: string; conf: number | null; isLatex?: boolean }> = []
      if (blk.rapidText) candidates.push({ engine: 'rapidocr', text: blk.rapidText, conf: blk.rapidConf ?? null })
      if (blk.tesseractText) candidates.push({ engine: 'tesseract', text: blk.tesseractText, conf: blk.tesseractConf ?? null })
      if (vis.text) candidates.push({ engine: 'apple-vision', text: vis.text, conf: vis.conf })
      if (blk.latex && isSafeLatex(blk.latex).safe) {
        candidates.push({ engine: 'latex-ocr', text: blk.latex, conf: null, isLatex: true })
      }
      const rec = reconcileRegionText(candidates)
      if (rec.conf !== null) allConfs.push(rec.conf)
      for (const f of rec.confusionFlags) confusionSet.add(f)
      stemStatus = escalate(stemStatus, rec.status)

      if (blk.type === 'math' && rec.latex) {
        // Optional SymPy symbolic equivalence check between OCR reading & LaTeX-OCR reading
        const textRef = blk.rapidText || vis.text || blk.tesseractText || ''
        if (textRef && rec.status !== 'matched') {
          const sym = await ocrWorker
            .request<{ available: boolean; equivalent: boolean | null }>({ action: 'verify_math', a: rec.latex, b: textRef }, 5000)
            .catch(() => null)
          if (sym?.equivalent === true) {
            rec.status = 'matched'
            symbolicVerified = true
          }
        }
        contentBlocks.push({
          type: 'math',
          latex: rec.latex,
          text: rec.chosen,
          display: Boolean(blk.display),
          confidence: rec.conf,
          status: rec.status,
          engines: rec.engines,
          regionBox: blk.box,
          ...(rec.confusionFlags.length ? { warning: `Check symbols: ${rec.confusionFlags.join(', ')}` } : {}),
        })
        stemPlainParts.push(rec.chosen ? rec.chosen : `$${rec.latex}$`)
      } else {
        const cleanVal = cleanTextLine(rec.chosen)
        if (cleanVal) {
          contentBlocks.push({
            type: 'text',
            value: cleanVal,
            confidence: rec.conf,
            status: rec.status,
            engines: rec.engines,
          })
          stemPlainParts.push(cleanVal)
        }
      }
    }
  }

  // --- Process Options (preserving exact order!) ---
  const optionsPlain: string[] = []
  const optionBlocks: OptionBlock[] = []
  const optionCropUrls: Array<string | null> = []
  const rapidOptVals: string[] = []
  const tessOptVals: string[] = []
  const visionOptVals: string[] = []
  let optionsStatus: VerificationStatus = 'matched'

  const pyOptions = pyQ?.options || []
  if (pyQ?.ok && pyOptions.length === count) {
    for (let i = 0; i < count; i++) {
      const opt = pyOptions[i]
      const id = 'ABCDEF'[i]
      const vis = visionTextInBox(visionQ, opt.valueBox)
      const visClean = stripLeadingOptionLabel(vis.text)
      const rClean = stripLeadingOptionLabel(opt.rapidText || '')
      const tClean = stripLeadingOptionLabel(opt.tesseractText || '')
      rapidOptVals.push(rClean)
      tessOptVals.push(tClean)
      visionOptVals.push(visClean)

      const candidates: Array<{ engine: string; text: string; conf: number | null; isLatex?: boolean }> = []
      if (rClean) candidates.push({ engine: 'rapidocr', text: rClean, conf: opt.rapidConf })
      if (tClean) candidates.push({ engine: 'tesseract', text: tClean, conf: opt.tesseractConf })
      if (visClean) candidates.push({ engine: 'apple-vision', text: visClean, conf: vis.conf })
      if (opt.latex && isSafeLatex(opt.latex).safe) {
        candidates.push({ engine: opt.mathEngine || 'latex-ocr', text: opt.latex, conf: null, isLatex: true })
      }
      const rec = reconcileRegionText(candidates)
      if (rec.conf !== null) allConfs.push(rec.conf)
      for (const f of rec.confusionFlags) confusionSet.add(f)

      // Check symbolic equivalence via SymPy when math OCR and text OCR differ syntactically!
      const refText = rClean || visClean || tClean
      if (rec.latex && refText && !rec.agreed) {
        const sym = await ocrWorker
          .request<{ available: boolean; equivalent: boolean | null }>({ action: 'verify_math', a: rec.latex, b: refText }, 5000)
          .catch(() => null)
        if (sym?.equivalent === true) {
          rec.agreed = true
          rec.status = rec.confusionFlags.length ? 'needs_review' : 'matched'
          symbolicVerified = true
        }
      }

      if (rec.status === 'low_confidence' || rec.status === 'original_image_required') {
        reasons.add(`Check option ${id}${rec.confusionFlags.length ? ' (' + rec.confusionFlags.join(', ') + ')' : ''}`)
      }
      optionsStatus = escalate(optionsStatus, rec.status)
      // Normalize `cm2` / `cm?` / `m2` display cautiously? NO — never silently rewrite! Keep raw & flag.
      const useMathBlock = Boolean(opt.isMath && rec.latex && hasValidLatexSyntax(rec.latex))
      if (useMathBlock) {
        optionBlocks.push({
          id,
          content: [
            {
              type: 'math',
              latex: rec.latex,
              text: rec.chosen || refText,
              display: false,
              confidence: rec.conf,
              status: rec.status,
              engines: rec.engines,
              regionBox: opt.valueBox,
              ...(rec.confusionFlags.length ? { warning: `Check symbols: ${rec.confusionFlags.join(', ')}` } : {}),
            },
          ],
        })
        optionsPlain.push(`$${rec.latex}$`)
      } else {
        const txt = cleanTextLine(rec.chosen || refText || opt.latex)
        const maybeLatex = /[∠△Δ≅√°²³πθ]/.test(txt) ? unicodeMathToLatex(txt) : ''
        optionBlocks.push({
          id,
          content: maybeLatex
            ? [
                {
                  type: 'math',
                  latex: maybeLatex,
                  text: txt,
                  display: false,
                  confidence: rec.conf,
                  status: rec.status,
                  engines: rec.engines,
                  regionBox: opt.valueBox,
                },
              ]
            : [
                {
                  type: 'text',
                  value: txt,
                  confidence: rec.conf,
                  status: rec.status,
                  engines: rec.engines,
                },
              ],
        })
        optionsPlain.push(txt)
      }
      optionCropUrls.push(opt.cropDataUrl || null)
    }
  } else if (qScan) {
    // Option segmentation couldn't locate all expected options cleanly — preserve original image!
    reasons.add('Could not cleanly isolate all options; original question image retained.')
    optionsStatus = 'original_image_required'
    for (let i = 0; i < count; i++) {
      const id = 'ABCDEF'[i]
      optionsPlain.push(id)
      optionBlocks.push({ id, content: [{ type: 'text', value: id, status: 'original_image_required' }] })
      optionCropUrls.push(null)
    }
  }

  // --- Compare with optional external Vision model (e.g. OpenRouter) ---
  if (input.externalVision?.question && stemPlainParts.length) {
    const joined = stemPlainParts.join(' ')
    const extFlags = detectConfusionFlags(joined, input.externalVision.question)
    for (const f of extFlags) confusionSet.add(f)
    if (normalizeProseForMatch(joined) !== normalizeProseForMatch(input.externalVision.question)) {
      reasons.add('OneAI vision stem differs from local OCR')
      stemStatus = escalate(stemStatus, extFlags.length ? 'low_confidence' : 'needs_review')
    }
  }

  // --- Process Solution Steps & Diagrams ---
  const solutionBlocks: ContentBlock[] = []
  const solPlainParts: string[] = []
  const rapidSolLines: string[] = []
  const tessSolLines: string[] = []
  const visionSolLines: string[] = []
  let solutionDiagramUrl: string | null = null
  let solutionStatus: VerificationStatus = 'matched'

  if (pyS?.ok) {
    for (const blk of pyS.blocks || []) {
      if (blk.type === 'diagram' || blk.type === 'table') {
        if (blk.dataUrl && !solutionDiagramUrl) solutionDiagramUrl = blk.dataUrl
        solutionBlocks.push(
          blk.type === 'diagram'
            ? { type: 'diagram', url: blk.dataUrl || '', crop: blk.crop, alt: 'Solution diagram', status: 'needs_review' }
            : { type: 'table', url: blk.dataUrl || '', crop: blk.crop, alt: 'Solution table', status: 'original_image_required' },
        )
        reasons.add(`Solution ${blk.type} preserved as image crop`)
        solutionStatus = escalate(solutionStatus, blk.type === 'table' ? 'original_image_required' : 'needs_review')
        continue
      }
      const box = blk.box || [0, 0, 0, 0]
      const vis = visionTextInBox(visionS, box)
      if (blk.rapidText) rapidSolLines.push(blk.rapidText)
      if (blk.tesseractText) tessSolLines.push(blk.tesseractText)
      if (vis.text) visionSolLines.push(vis.text)

      const candidates: Array<{ engine: string; text: string; conf: number | null; isLatex?: boolean }> = []
      if (blk.rapidText) candidates.push({ engine: 'rapidocr', text: blk.rapidText, conf: blk.rapidConf ?? null })
      if (blk.tesseractText) candidates.push({ engine: 'tesseract', text: blk.tesseractText, conf: blk.tesseractConf ?? null })
      if (vis.text) candidates.push({ engine: 'apple-vision', text: vis.text, conf: vis.conf })
      if (blk.latex && isSafeLatex(blk.latex).safe) {
        candidates.push({ engine: 'latex-ocr', text: blk.latex, conf: null, isLatex: true })
      }
      const rec = reconcileRegionText(candidates)
      if (rec.conf !== null) allConfs.push(rec.conf)
      for (const f of rec.confusionFlags) confusionSet.add(f)
      solutionStatus = escalate(solutionStatus, rec.status)

      if (blk.type === 'math' && rec.latex && hasValidLatexSyntax(rec.latex)) {
        solutionBlocks.push({
          type: 'math',
          latex: rec.latex,
          text: rec.chosen,
          display: true,
          confidence: rec.conf,
          status: rec.status,
          engines: rec.engines,
          regionBox: blk.box,
        })
        solPlainParts.push(`\\[${rec.latex}\\]`)
      } else {
        const cleanVal = cleanTextLine(rec.chosen)
        if (cleanVal) {
          solutionBlocks.push({
            type: 'text',
            value: cleanVal,
            confidence: rec.conf,
            status: rec.status,
            engines: rec.engines,
          })
          solPlainParts.push(cleanVal)
        }
      }
    }
  }

  let overallStatus: VerificationStatus = 'matched'
  if ((qScan && !pyQ?.ok) || (sScan && !pyS?.ok)) overallStatus = 'processing_failed'
  else {
    if (qScan) overallStatus = escalate(overallStatus, stemStatus)
    if (qScan) overallStatus = escalate(overallStatus, optionsStatus)
    if (sScan) overallStatus = escalate(overallStatus, solutionStatus)
  }

  const questionPlain = stemPlainParts.join(' ').replace(/\s+/g, ' ').trim() || blocksToPlainString(contentBlocks)
  const solutionPlain = solPlainParts.join('\n').trim() || blocksToPlainString(solutionBlocks)
  const realMeanConf = allConfs.length
    ? Math.round((allConfs.reduce((a, b) => a + b, 0) / allConfs.length) * 10000) / 10000
    : null

  return {
    ok: overallStatus !== 'processing_failed',
    question: questionPlain,
    options: optionsPlain,
    solution: solutionPlain,
    contentBlocks,
    optionBlocks,
    solutionBlocks,
    diagramUrl,
    diagramCrop,
    solutionDiagramUrl,
    detectedRegions: pyQ?.detectedRegions || [],
    solutionRegions: pyS?.detectedRegions || [],
    verificationStatus: overallStatus,
    verificationMeta: {
      confidence: realMeanConf,
      engines: [...enginesSet],
      fallbackUsed: false,
      warnings: [...reasons],
      confusionFlags: [...confusionSet],
      processedAt: new Date().toISOString(),
      processingMs: Math.round(performance.now() - t0),
      engineMode: input.engineMode || 'auto',
      symbolicVerified,
    },
    readings: {
      question: {
        rapidocr: rapidStemLines.join(' ').trim(),
        tesseract: tessStemLines.join(' ').trim(),
        ...(visionStemLines.length ? { 'apple-vision': visionStemLines.join(' ').trim() } : {}),
        ...(input.externalVision?.question ? { [input.externalVision.model]: input.externalVision.question } : {}),
      },
      options: {
        rapidocr: rapidOptVals,
        tesseract: tessOptVals,
        ...(visionOptVals.some(Boolean) ? { 'apple-vision': visionOptVals } : {}),
        ...(input.externalVision?.options?.length ? { [input.externalVision.model]: input.externalVision.options } : {}),
      },
      solution: {
        rapidocr: rapidSolLines.join('\n').trim(),
        tesseract: tessSolLines.join('\n').trim(),
        ...(visionSolLines.length ? { 'apple-vision': visionSolLines.join('\n').trim() } : {}),
        ...(input.externalVision?.solution ? { [input.externalVision.model]: input.externalVision.solution } : {}),
      },
    },
    reasons: [...reasons],
    optionCropUrls,
    hasDiagram: Boolean(pyQ?.hasDiagram),
    hasTable: Boolean(pyQ?.hasTable),
    hasSolutionDiagram: Boolean(pyS?.hasDiagram || pyS?.hasTable),
  }
}

export async function retrySelectedRegion(input: {
  image: string
  box: [number, number, number, number]
  mode?: 'auto' | 'text' | 'math'
  language?: string
}) {
  return ocrWorker.request<{
    ok: boolean
    rapidText?: string
    tesseractText?: string
    rapidConf?: number | null
    tesseractConf?: number | null
    latex?: string
    mathEngine?: string
    engines?: string[]
    processingMs?: number
    error?: string
  }>({
    action: 'read_region',
    image: input.image,
    box: input.box,
    mode: input.mode || 'auto',
    lang: input.language || 'auto',
  })
}
