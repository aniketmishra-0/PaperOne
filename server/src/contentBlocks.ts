/**
 * Structured, backward-compatible question content block representation.
 * Preserves existing flat fields (q/opts/ans/exp/img/optImgs/expImg) alongside
 * rich typed blocks (text, math, diagram, table) and real verification metadata.
 */
import { isSafeLatex, unicodeMathToLatex } from './latexSafety'

export type VerificationStatus =
  | 'matched'
  | 'needs_review'
  | 'low_confidence'
  | 'original_image_required'
  | 'manually_verified'
  | 'processing_failed'

export type QuestionKind =
  | 'mcq'
  | 'multiCorrect'
  | 'numeric'
  | 'assertionReason'
  | 'matchFollowing'
  | 'passage'

export type DetectedRegionKind = 'text' | 'math' | 'diagram' | 'table' | 'option'

export type DetectedRegion = {
  id: string
  kind: DetectedRegionKind
  /** [x, y, w, h] in pixels of the analyzed image */
  box: [number, number, number, number]
  imageWidth: number
  imageHeight: number
  label?: string
  status?: VerificationStatus
  confidence?: number | null
  engine?: string
}

export type ContentBlock =
  | {
      type: 'text'
      value: string
      confidence?: number | null
      status?: VerificationStatus
      engines?: string[]
    }
  | {
      type: 'math'
      latex: string
      /** Optional plain Unicode fallback for search/accessibility/legacy clients */
      text?: string
      display?: boolean
      confidence?: number | null
      status?: VerificationStatus
      engines?: string[]
      warning?: string
      regionBox?: [number, number, number, number]
    }
  | {
      type: 'diagram'
      url: string
      alt?: string
      /** Optional crop box [x, y, w, h, imageWidth, imageHeight] when served from original scan */
      crop?: [number, number, number, number, number, number]
      status?: VerificationStatus
    }
  | {
      type: 'table'
      rows?: string[][]
      headers?: string[]
      url?: string
      crop?: [number, number, number, number, number, number]
      alt?: string
      status?: VerificationStatus
    }

export type OptionBlock = {
  id: string
  content: ContentBlock[]
}

export type VerificationMeta = {
  /** Real mean/min engine confidence (0..1), or null if unavailable. Never fabricated. */
  confidence: number | null
  engines: string[]
  fallbackUsed?: boolean
  warnings: string[]
  confusionFlags: string[]
  processedAt?: string
  processingMs?: number
  engineMode?: string
  symbolicVerified?: boolean
}

export type StructuredQuestionPayload = {
  questionId?: string
  questionType?: QuestionKind
  subject?: string
  chapter?: string
  language?: string
  content?: ContentBlock[]
  options?: OptionBlock[]
  solution?: ContentBlock[]
  verificationStatus?: VerificationStatus
  verificationMeta?: VerificationMeta
  originalImage?: string | null
  originalSolutionImage?: string | null
  detectedRegions?: DetectedRegion[]
}

/**
 * Parse text containing $...$, $$...$$, \(...\), or \[...\] into ContentBlocks.
 * Unmatched delimiters stay as literal text so nothing is lost.
 */
export function parseInlineMathToBlocks(raw: string): ContentBlock[] {
  if (!raw || typeof raw !== 'string') return []
  const pattern = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)(?:\\.|[^$\\])+?(?<!\s)\$)/g
  const blocks: ContentBlock[] = []
  let last = 0
  for (const match of raw.matchAll(pattern)) {
    const start = match.index ?? 0
    if (start > last) {
      const text = raw.slice(last, start)
      if (text) blocks.push({ type: 'text', value: text })
    }
    const token = match[0]
    let display = false
    let inner = token
    if (token.startsWith('$$') && token.endsWith('$$')) {
      display = true
      inner = token.slice(2, -2).trim()
    } else if (token.startsWith('\\[') && token.endsWith('\\]')) {
      display = true
      inner = token.slice(2, -2).trim()
    } else if (token.startsWith('\\(') && token.endsWith('\\)')) {
      inner = token.slice(2, -2).trim()
    } else if (token.startsWith('$') && token.endsWith('$')) {
      inner = token.slice(1, -1).trim()
    }
    if (inner && isSafeLatex(inner).safe) {
      blocks.push({ type: 'math', latex: inner, display })
    } else {
      blocks.push({ type: 'text', value: token })
    }
    last = start + token.length
  }
  if (last < raw.length) {
    blocks.push({ type: 'text', value: raw.slice(last) })
  }
  return blocks
}

/**
 * Convert ContentBlocks back into a compact text representation with $...$ / $$...$$ math
 * for backward-compatible flat fields (`q`, `opts[i]`, `exp`) and legacy clients.
 */
export function blocksToPlainString(blocks: ContentBlock[]): string {
  const parts: string[] = []
  for (const block of blocks) {
    if (block.type === 'text') {
      parts.push(block.value)
    } else if (block.type === 'math') {
      if (block.text && !block.latex) parts.push(block.text)
      else if (block.latex) parts.push(block.display ? `\n\\[${block.latex}\\]\n` : `$${block.latex}$`)
    }
  }
  return parts.join('').replace(/\n{3,}/g, '\n\n').trim()
}

/**
 * Convert a ContentBlock[] into readable plain Unicode text (for CSV export or search).
 */
export function blocksToSearchText(blocks: ContentBlock[]): string {
  return blocks
    .map((b) => (b.type === 'text' ? b.value : b.type === 'math' ? b.text || b.latex : b.alt || ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Wrap a plain option string (which may already contain Unicode math or $...$) into OptionBlock.
 */
export function buildOptionBlock(id: string, raw: string, imageUrl?: string | null): OptionBlock {
  const content: ContentBlock[] = []
  if (imageUrl) {
    content.push({ type: 'diagram', url: imageUrl, alt: `Option ${id}` })
  }
  const trimmed = raw.trim()
  if (trimmed && !(imageUrl && trimmed === id)) {
    const parsed = parseInlineMathToBlocks(trimmed)
    if (parsed.length === 1 && parsed[0].type === 'text' && /[∠△Δ≅√∫∑∏πθαβγμΩ±×÷≤≥≠≈²³⁴⁵⁶°]/.test(trimmed)) {
      content.push({
        type: 'math',
        latex: unicodeMathToLatex(trimmed),
        text: trimmed,
        display: false,
      })
    } else {
      content.push(...parsed)
    }
  }
  return { id, content }
}

export function validateContentBlock(value: unknown): value is ContentBlock {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const b = value as Record<string, unknown>
  if (b.type === 'text') return typeof b.value === 'string' && b.value.length <= 10000
  if (b.type === 'math') return typeof b.latex === 'string' && isSafeLatex(b.latex).safe
  if (b.type === 'diagram') {
    if (typeof b.url !== 'string' || !b.url) return false
    return /^(\/(?:uploads|milestone|protected-assets)\/[A-Za-z0-9._-]+|asset:\/\/[A-Za-z0-9._/-]+|data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/]+=*)$/.test(
      b.url,
    )
  }
  if (b.type === 'table') {
    if (b.url !== undefined) {
      if (typeof b.url !== 'string') return false
      if (
        !/^(\/(?:uploads|milestone|protected-assets)\/[A-Za-z0-9._-]+|asset:\/\/[A-Za-z0-9._/-]+|data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/]+=*)$/.test(
          b.url,
        )
      )
        return false
    }
    if (b.rows !== undefined) {
      if (!Array.isArray(b.rows) || b.rows.length > 50) return false
      if (b.rows.some((r) => !Array.isArray(r) || r.length > 20 || r.some((c) => typeof c !== 'string'))) return false
    }
    return Boolean(b.url || b.rows)
  }
  return false
}

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  matched: 'Matched',
  needs_review: 'Needs Review',
  low_confidence: 'Low Confidence',
  original_image_required: 'Original Image Required',
  manually_verified: 'Manually Verified',
  processing_failed: 'Processing Failed',
}
