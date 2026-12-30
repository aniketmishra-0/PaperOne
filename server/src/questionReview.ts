import { db, setKv } from './db'
import { isDeepStrictEqual } from 'node:util'
import { validateContentBlock } from './contentBlocks'

type Row = Record<string, unknown>

// A receipt is valid only for the exact JSON reviewed by an administrator.
// Store the digest, never a second copy of the question or private scan readings.
function reviewKey(row: unknown, receipt: string) {
  return 'question-review-v1:' + Bun.CryptoHasher.hash('sha256', JSON.stringify([receipt, row]), 'hex')
}

function validBlocks(list: unknown) {
  if (list === undefined) return true
  if (!Array.isArray(list) || list.length > 80) return false
  return list.every(validateContentBlock)
}

function validQuestion(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const row = value as Row
  for (const [short, long] of [
    ['q', 'text'],
    ['opts', 'options'],
    ['ans', 'correctIndex'],
    ['exp', 'explanation'],
    ['img', 'imageUrl'],
    ['expImg', 'explanationImageUrl'],
    ['optImgs', 'optionImageUrls'],
  ]) {
    if (short in row && long in row && !isDeepStrictEqual(row[short], row[long])) return false
  }
  const qType = String(row.type ?? row.questionType ?? 'mcq').toLowerCase()
  const text = row.q ?? row.text
  const options = row.opts ?? row.options
  const images = row.optImgs ?? row.optionImageUrls ?? []
  const answer = row.ans ?? row.correctIndex
  if (typeof text !== 'string' || (!text.trim() && !(row.img || row.imageUrl) && !Array.isArray(row.contentBlocks)))
    return false
  if (qType === 'numeric' || qType === 'numerical' || qType === 'integer') {
    if (row.numericAnswer !== undefined && typeof row.numericAnswer !== 'number' && !Number.isFinite(Number(row.numericAnswer)))
      return false
  } else {
    if (
      !Array.isArray(options) ||
      options.length < 2 ||
      options.length > 6 ||
      !Array.isArray(images) ||
      typeof answer !== 'number' ||
      !Number.isInteger(answer) ||
      answer < 0 ||
      answer >= options.length ||
      options.some((o, i) => typeof o !== 'string' || (!o.trim() && !images[i]))
    )
      return false
    const choices = options.map((o, i) =>
      JSON.stringify([o.trim().normalize('NFC').replace(/\s+/g, ' '), images[i] || null]),
    )
    if (new Set(choices).size !== choices.length) return false
  }
  if (!validBlocks(row.contentBlocks) || !validBlocks(row.solutionBlocks)) return false
  if (row.optionBlocks !== undefined) {
    if (!Array.isArray(row.optionBlocks) || row.optionBlocks.length > 6) return false
    if (
      row.optionBlocks.some(
        (ob) => !ob || typeof ob !== 'object' || !validBlocks((ob as Row).content),
      )
    )
      return false
  }
  if (row.marks !== undefined && (typeof row.marks !== 'number' || row.marks <= 0)) return false
  if (
    row.negativeMarks !== undefined &&
    (typeof row.negativeMarks !== 'number' || row.negativeMarks < 0)
  )
    return false
  return true
}

export async function approveQuestion(question: unknown) {
  if (!validQuestion(question)) return null
  const receipt = crypto.randomUUID()
  await setKv(reviewKey(question, receipt), { approvedAt: new Date().toISOString() })
  return receipt
}

export async function reviewProblem(body: Row) {
  const rows = body.questions ?? body.qs
  const receipts = body._approvals
  if (!Array.isArray(rows) || !rows.length) return 'Add questions before publishing.'
  if ('questions' in body && 'qs' in body && !isDeepStrictEqual(body.questions, body.qs))
    return 'The web and mobile questions differ. Reopen review.'
  if (!Array.isArray(receipts) || receipts.length !== rows.length)
    return 'Review and approve every question before publishing.'
  for (let start = 0; start < rows.length; start += 100) {
    const keys = rows.slice(start, start + 100).map((row, i) => {
      const receipt = receipts[start + i]
      return typeof receipt === 'string' && receipt.length === 36 ? reviewKey(row, receipt) : ''
    })
    const found = await db
      .query('SELECT key FROM kv WHERE key IN (' + keys.map(() => '?').join(',') + ')')
      .all(...keys)
    const approved = new Set(found.map((r) => r.key))
    const missing = keys.findIndex((k) => !approved.has(k))
    if (missing !== -1)
      return (
        'Review and approve question ' +
        (start + missing + 1) +
        ' again. Its approval is missing or outdated.'
      )
  }
  return ''
}
