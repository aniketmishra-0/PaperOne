import type { Api } from './api'
import type { Question, Reading, ScanCheck } from './paper'
import type { ContentBlock, DetectedRegion, OptionBlock, VerificationMeta, VerificationStatus } from '../../src/contentBlocks'
import { imageData } from './import'

export type OcrMode = 'auto' | 'server_ocr' | 'local_mac'

export type SmartScanResponse = {
  ok: boolean
  cached?: boolean
  question: string
  options: string[]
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
  reasons: string[]
  optionCropUrls: Array<string | null>
  hasDiagram: boolean
  hasTable: boolean
  hasSolutionDiagram: boolean
}

function parts(q: Question, includeVisual = false) {
  const question =
    q.img &&
    /^(?:question\s*\d+(?:\s*·\s*choose the correct option shown in the question image\.?)?)?$/i.test(
      q.q.trim(),
    ) &&
    !q.optImgs.some(Boolean) &&
    q.opts.every((v, i) => v.trim().toUpperCase() === String.fromCharCode(65 + i))
  const solution =
    q.expImg &&
    /^(?:see (?:the )?(?:attached |step-by-step )?solution(?: image)?\.?)?$/i.test(q.exp.trim())
  return {
    question: question && (includeVisual || !q._visualQuestion) ? q.img : null,
    solution: solution && (includeVisual || !q._visualSolution) ? q.expImg : null,
  }
}

export function canRead(q: Question, smart = false) {
  const { question, solution } = parts(q, smart)
  return !q._approval && Boolean(question || solution)
}

async function localData(url?: string | null) {
  if (!url) return ''
  if (url.startsWith('data:image/')) return url
  if (!/^\/(uploads|milestone)\/[a-z0-9_.-]+$/i.test(url)) throw Error('Not a local scan')
  const response = await fetch(url, { redirect: 'error' })
  if (!response.ok) throw Error('Scan unavailable')
  return imageData(await response.blob())
}

/**
 * Legacy dual-reader transcription path (preserved for unit-test & fallback compatibility).
 * Only fill empty fields. The spreadsheet owns the key, scoring and display order.
 */
export async function readPaper(
  rows: Question[],
  api: Api,
  progress: (done: number, total: number, snapshot: Question[], notice?: string) => void | false,
  localOnly = false,
) {
  const output = [...rows]
  const work = rows.map((q, i) => ({ q, i })).filter(({ q }) => canRead(q, false))
  let converted = 0,
    failures = 0,
    fallbacks = 0,
    done = 0
  progress(done, work.length, output)
  for (const { q, i } of work) {
    const { question, solution } = parts(q, false)
    try {
      const payload = {
        question: await localData(question),
        solution: await localData(solution),
        count: q.opts.length,
        localOnly,
      }
      const text = await api<Reading & ScanCheck>('admin/scan-text', 'POST', payload)
      const { models, reasons, readings, fallback } = text
      if (models?.length !== 2 || new Set(models).size !== 2 || !Array.isArray(reasons))
        throw Error('Two independent readings required.')
      if (fallback) fallbacks++
      const next = { ...q, _scan: { models, reasons, readings, fallback, edited: q._scan?.edited } }
      if (question && !q._visualQuestion && text.question && text.options.length === q.opts.length) {
        next.q = text.question
        next.opts = text.options
        next.sourceImage = q.sourceImage || q._originalimg || question
        next.img = null
        delete next._originalimg
      }
      if (solution && !q._visualSolution && text.solution) {
        next.exp = text.solution
        next.sourceSolution = q.sourceSolution || q._originalexpImg || solution
        next.expImg = null
        delete next._originalexpImg
      }
      output[i] = next
      if (next.q !== q.q || next.exp !== q.exp) converted++
    } catch {
      if (!q._scan)
        output[i] = {
          ...q,
          _scan: { models: [], reasons: ['Double check unavailable. Original scan retained.'] },
        }
      failures++
    }
    if (progress(++done, work.length, output, fallbacks ? 'Server OCR fallback · ' + fallbacks + ' used' : undefined) === false) break
  }
  const remaining = output.filter((q) => q.img || q.expImg).length
  const message = work.length
    ? ' · ' +
      converted +
      ' updated · ' +
      remaining +
      ' with original scans' +
      (fallbacks ? ' · ' + fallbacks + ' used server OCR fallback' : '') +
      (failures ? ' · ' + failures + ' unavailable. Retry remaining scans.' : ' · Check transcriptions before publishing.')
    : ''
  return { rows: output, message }
}

/**
 * Apply a SmartScanResponse onto a Question draft WITHOUT ever modifying
 * the Excel answer key (`ans`), marks, negativeMarks, or option order.
 */
export function applySmartResult(q: Question, res: SmartScanResponse, originalQ: string | null, originalS: string | null): Question {
  const next: Question = {
    ...q,
    verificationStatus: res.verificationStatus,
    verificationMeta: res.verificationMeta,
    _scan: {
      models: res.verificationMeta.engines || [],
      reasons: res.reasons || [],
      fallback: res.verificationMeta.fallbackUsed,
      edited: q._scan?.edited,
      smart: {
        verificationStatus: res.verificationStatus,
        verificationMeta: res.verificationMeta,
        detectedRegions: res.detectedRegions,
        solutionRegions: res.solutionRegions,
        optionCropUrls: res.optionCropUrls,
        readings: res.readings,
        diagramUrl: res.diagramUrl,
        diagramCrop: res.diagramCrop,
        solutionDiagramUrl: res.solutionDiagramUrl,
      },
    },
  }

  // Always preserve original uploaded scans for side-by-side verification & restoration!
  if (originalQ) {
    next.originalImage = q.originalImage || q._originalimg || originalQ
    next.sourceImage = q.sourceImage || q._originalimg || originalQ
  }
  if (originalS) {
    next.originalSolutionImage = q.originalSolutionImage || q._originalexpImg || originalS
    next.sourceSolution = q.sourceSolution || q._originalexpImg || originalS
  }

  if (originalQ && res.question && res.options.length === q.opts.length && res.verificationStatus !== 'processing_failed') {
    next.q = res.question
    next.opts = res.options
    next.contentBlocks = res.contentBlocks
    next.optionBlocks = res.optionBlocks
    // If question has a diagram/table, keep the cropped diagram (or original figure crop box) as `img`
    // while keeping stem & options editable!
    if (res.hasDiagram || res.hasTable) {
      if (res.diagramUrl) {
        next.img = res.diagramUrl
        if (res.diagramCrop) next.figure = res.diagramCrop
        next.figureAlt = res.hasTable ? 'Question table' : 'Question diagram'
      } else {
        next.img = originalQ
      }
    } else if (res.verificationStatus === 'original_image_required') {
      next.img = originalQ
    } else {
      // Pure text/math question successfully converted to editable text + LaTeX!
      next.img = null
      delete next._originalimg
    }
  }

  if (originalS && res.solution && res.verificationStatus !== 'processing_failed') {
    next.exp = res.solution
    next.solutionBlocks = res.solutionBlocks
    if (res.hasSolutionDiagram && res.solutionDiagramUrl) {
      next.expImg = res.solutionDiagramUrl
    } else if (!res.hasSolutionDiagram) {
      next.expImg = null
      delete next._originalexpImg
    }
  }
  return next
}

/**
 * OneAI Smart Import batch runner with pause/resume/cancel, live measurable ETA,
 * diagram preservation, and per-region math OCR.
 */
export async function readPaperSmart(
  rows: Question[],
  api: Api,
  options: {
    mode: OcrMode
    mathOcr: boolean
    language?: string
    title?: string
    shouldPause?: () => boolean
    shouldStop?: () => boolean
    progress: (info: {
      done: number
      total: number
      matched: number
      needsReview: number
      failed: number
      etaSeconds: number | null
      snapshot: Question[]
      notice?: string
      jobId?: string
    }) => void | false
  },
) {
  const output = [...rows]
  const work = rows.map((q, i) => ({ q, i })).filter(({ q }) => canRead(q, true))
  let done = 0,
    matched = 0,
    needsReview = 0,
    failed = 0
  const durations: number[] = []

  const emit = (notice?: string, jobId?: string) => {
    const avgMs = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null
    const remaining = Math.max(0, work.length - done)
    const etaSeconds = avgMs !== null && remaining > 0 ? Math.ceil((avgMs * remaining) / 1000) : null
    return options.progress({ done, total: work.length, matched, needsReview, failed, etaSeconds, snapshot: [...output], notice, jobId })
  }
  emit()

  // Local Mac Worker mode queues a persistent background job on the server for the user's Mac to claim.
  if (options.mode === 'local_mac' && work.length > 0) {
    const items = await Promise.all(
      work.map(async ({ q, i }) => {
        const { question, solution } = parts(q, true)
        return {
          sourceOrder: q.sourceOrder ?? i + 1,
          questionScan: await localData(question),
          solutionScan: await localData(solution),
          optionCount: q.opts.length,
        }
      }),
    )
    const { job } = await api<{ job: { id: string; status: string; completedItems: number; totalItems: number; etaSeconds: number | null } }>(
      'admin/import/jobs',
      'POST',
      {
        title: options.title || 'PaperAdmin Smart Import',
        mode: 'local_mac',
        mathOcr: options.mathOcr,
        language: options.language || 'auto',
        items,
      },
    )
    emit(`Queued for Local Mac Worker (${job.id.slice(0, 12)}…)`, job.id)
    // Poll job progress gently until complete or cancelled.
    for (let poll = 0; poll < 600; poll++) {
      if (options.shouldStop?.()) break
      await new Promise((r) => setTimeout(r, 2500))
      const snap = await api<{
        job: {
          id: string
          status: string
          completedItems: number
          totalItems: number
          matchedItems: number
          reviewItems: number
          failedItems: number
          etaSeconds: number | null
          items: Array<{ itemIndex: number; status: string; result?: SmartScanResponse }>
        }
      }>(`admin/import/jobs/${job.id}?results=1`, 'GET')
      done = snap.job.completedItems
      matched = snap.job.matchedItems
      needsReview = snap.job.reviewItems
      failed = snap.job.failedItems
      for (const it of snap.job.items) {
        const target = work[it.itemIndex]
        if (target && it.result) {
          const { question, solution } = parts(target.q, true)
          output[target.i] = applySmartResult(target.q, it.result, question ?? null, solution ?? null)
        }
      }
      if (emit(`Local Mac worker · ${snap.job.status}`, job.id) === false) break
      if (['completed', 'completed_with_errors', 'cancelled'].includes(snap.job.status)) break
    }
    return { rows: output, message: ` · ${matched} matched · ${needsReview} review · ${failed} failed` }
  }

  for (const { q, i } of work) {
    while (options.shouldPause?.() && !options.shouldStop?.()) {
      await new Promise((r) => setTimeout(r, 400))
    }
    if (options.shouldStop?.()) break
    const { question, solution } = parts(q, true)
    const t0 = performance.now()
    try {
      const payload = {
        question: await localData(question),
        solution: await localData(solution),
        count: Math.max(2, q.opts.length || 4),
        mathOcr: options.mathOcr,
        language: options.language || q.language || 'auto',
        mode: options.mode,
      }
      const res = await api<SmartScanResponse>('admin/import/smart-scan', 'POST', payload)
      durations.push(performance.now() - t0)
      output[i] = applySmartResult(q, res, question ?? null, solution ?? null)
      if (res.verificationStatus === 'matched') matched++
      else if (res.verificationStatus === 'processing_failed') failed++
      else needsReview++
    } catch {
      durations.push(performance.now() - t0)
      failed++
      output[i] = {
        ...q,
        verificationStatus: 'processing_failed',
        _scan: {
          models: [],
          reasons: ['Smart OCR unavailable. Original image retained — retry anytime.'],
        },
      }
    }
    done++
    if (emit() === false) break
  }

  const message = work.length
    ? ` · ${matched} matched · ${needsReview} need review · ${failed} failed`
    : ''
  return { rows: output, message }
}
