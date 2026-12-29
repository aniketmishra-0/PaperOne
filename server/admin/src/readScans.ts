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
) {
  const output = [...rows]
  const work = rows.map((q, i) => ({ q, i })).filter(({ q }) => canRead(q))
  let converted = 0,
    failures = 0,
    done = 0
  progress(done, work.length, output)
  let reason = ''
  batch: for (const { q, i } of work) {
    const { question, solution } = parts(q)
    try {
      const payload = {
        question: await localData(question),
        solution: await localData(solution),
        count: q.opts.length,
      }
      let text: Reading & ScanCheck
      for (let attempt = 0; ; attempt++) {
        try {
          text = await api<Reading & ScanCheck>('admin/scan-text', 'POST', payload)
          if (
            text.models?.length !== 2 ||
            new Set(text.models).size !== 2 ||
            !Array.isArray(text.reasons)
          )
            throw Error('Two independent readings required.')
          break
        } catch (error) {
          if (!(error instanceof Error) || !('retrySeconds' in error)) throw error
          const seconds = Number(error.retrySeconds)
          if (!seconds || seconds > 45 || attempt >= 2) {
            reason = error.message
            break batch
          }
          if (progress(done, work.length, output, 'OneAI busy · retrying in ' + seconds + 's') === false)
            break batch
          await new Promise((resolve) => setTimeout(resolve, seconds * 1000))
          if (progress(done, work.length, output) === false) break batch
        }
      }
      const { models, reasons, readings } = text
      const next = { ...q, _scan: { models, reasons, readings, edited: q._scan?.edited } }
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
      failures = 0
    } catch {
      if (!q._scan)
        output[i] = {
          ...q,
          _scan: { models: [], reasons: ['Double check unavailable. Original scan retained.'] },
        }
      if (++failures >= 3) break
    }
    if (progress(++done, work.length, output) === false) break
  }
  const remaining = output.filter((q) => q.img || q.expImg).length
  const message = work.length
    ? ' · ' +
      converted +
      ' updated · ' +
      remaining +
      ' with original scans' +
      (reason
        ? ' · ' + reason + ' Retry remaining scans later.'
        : failures
          ? ' · Scan reading interrupted. Retry remaining scans.'
          : ' · Check transcriptions before publishing.')
    : ''
  return { rows: output, message }
}
