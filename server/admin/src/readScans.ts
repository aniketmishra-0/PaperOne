import type { Api } from './api'
import type { Question, Reading, ScanCheck } from './paper'
import { imageData } from './import'

function parts(q: Question) {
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
    question: question && !q._visualQuestion ? q.img : null,
    solution: solution && !q._visualSolution ? q.expImg : null,
  }
}
export function canRead(q: Question) {
  const { question, solution } = parts(q)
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

// Only fill empty fields. The spreadsheet owns the key, scoring and display order.
export async function readPaper(
  rows: Question[],
  api: Api,
  progress: (done: number, total: number, snapshot: Question[], notice?: string) => void | false,
  localOnly = false,
) {
  const output = [...rows]
  const work = rows.map((q, i) => ({ q, i })).filter(({ q }) => canRead(q))
  let converted = 0,
    failures = 0,
    fallbacks = 0,
    done = 0
  progress(done, work.length, output)
  for (const { q, i } of work) {
    const { question, solution } = parts(q)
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
    if (progress(++done, work.length, output, fallbacks ? "Server OCR fallback · " + fallbacks + " used" : undefined) === false) break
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
