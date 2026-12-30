import Papa from 'papaparse'
import readExcel from 'read-excel-file'
import { unzipSync } from 'fflate'
import { question, type Question } from './paper'
export const template =
  'question,option_a,option_b,option_c,option_d,answer,subject,explanation,chapter,difficulty,question_hi,a_hi,b_hi,c_hi,d_hi\n"SI unit of charge?",Volt,Coulomb,Ohm,Watt,B,Physics,"Coulomb"'
export const milestoneTemplate =
  'Display Order*,Question text,Question Image,Option Text,Answer,Positive Marks*,Negative Marks,Subject,Chapter,Difficulty,Language*,Sol Text,Sol Image\n1,"Question 1",q1.png,"A~B~C~D",B,2,0.5,General Studies,Polity,Moderate,English,"See attached solution",q1_sol.png'
export function imageData(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}
// A tall uninterrupted band of ink can be a diagram or a stacked formula.
// Preserve the original in ambiguous cases, including lightly drawn geometry.
export function hasVisualBand(bands: number[], width: number) {
  if (!width || !bands.length) return false
  const sorted = bands.slice().sort((a, b) => a - b)
  const typical = sorted[Math.floor(sorted.length / 2)]
  return sorted.at(-1)! > Math.max(typical * 2.8, width * 0.115)
}
async function trimMargins(url: string, markVisual: () => void) {
  if (!url || !/^data:image\/(png|jpeg|webp);base64,/.test(url)) return url
  const img = new Image()
  img.src = url
  await img.decode()
  const w = img.naturalWidth,
    h = img.naturalHeight
  if (!w || !h || w * h > 12000000) return url
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0)
  const pixels = ctx.getImageData(0, 0, w, h).data
  let x0 = w,
    y0 = h,
    x1 = -1,
    y1 = -1
  const bands: number[] = []
  let band = 0
  for (let y = 0; y < h; y++) {
    let ink = false
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (pixels[i + 3] < 8 || Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 249) continue
      if (Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) < 220) ink = true
      x0 = Math.min(x, x0)
      x1 = Math.max(x, x1)
      y0 = Math.min(y, y0)
      y1 = Math.max(y, y1)
    }
    if (ink) band++
    else if (band) {
      bands.push(band)
      band = 0
    }
  }
  if (band) bands.push(band)
  if (hasVisualBand(bands, w)) markVisual()
  if (x1 < x0) return url
  x0 = Math.max(0, x0 - 10)
  y0 = Math.max(0, y0 - 10)
  x1 = Math.min(w, x1 + 11)
  y1 = Math.min(h, y1 + 11)
  if ((x1 - x0) * (y1 - y0) > w * h * 0.97) return url
  canvas.width = x1 - x0
  canvas.height = y1 - y0
  ctx.drawImage(img, -x0, -y0)
  const result = canvas.toDataURL('image/png')
  return result.length < 5400000 ? result : url
}
function answerIndex(value: unknown) {
  const token = String(value ?? '')
    .trim()
    .toUpperCase()
  return /^[1-4]$/.test(token) ? Number(token) - 1 : /^[A-D]$/.test(token) ? 'ABCD'.indexOf(token) : -1
}
function readKey(rows: string[][], keys: Map<number, number>) {
  for (const row of rows) {
    const id = String(row[0] ?? '')
      .trim()
      .match(/^q?0*(\d+)$/i)
    if (!id) continue
    const idx = answerIndex(row[1])
    if (idx < 0) throw new Error('Invalid answer for Q' + id[1])
    if (keys.has(+id[1]) && keys.get(+id[1]) !== idx)
      throw new Error('Conflicting answers for Q' + id[1])
    keys.set(+id[1], idx)
  }
}
function parseQuestionRows(rows: string[][]) {
  const start = /question|ques/i.test((rows[0] || [])[0] || '') ? 1 : 0
  const items = []
  let invalid = 0
  for (const x of rows.slice(start).filter((row) => row.some((cell) => String(cell || '').trim()))) {
    const token = String(x[5] || '')
      .trim()
      .toUpperCase()
    const idx = /^[A-D]$/.test(token)
      ? 'ABCD'.indexOf(token)
      : /^[1-4]$/.test(token)
        ? Number(token) - 1
        : -1
    const opts = [x[1], x[2], x[3], x[4]].map((v) => String(v || '').trim())
    if (x.length < 5 || !String(x[0] || '').trim() || opts.some((v) => !v)) {
      invalid++
      continue
    }
    items.push({
      chapter: x[8] || '',
      difficulty: x[9] || '',
      textHi: x[10] || '',
      optionsHi: x.slice(11, 15),
      subj: String(x[6] || 'General').trim() || 'General',
      q: String(x[0]).trim(),
      img: null,
      opts,
      optImgs: [null, null, null, null],
      ans: idx,
      exp: String(x[7] || '').trim(),
    })
  }
  return { items, invalid }
}
function parseAnswerSpec(value: unknown, questionType: string) {
  const raw = String(value ?? '').trim()
  const upper = raw.toUpperCase()
  if (questionType === 'numeric') {
    const num = Number(raw)
    return { ans: 0, correctIndices: undefined, numericAnswer: Number.isFinite(num) ? num : undefined }
  }
  if (questionType === 'multiCorrect' && /[,;~]/.test(upper)) {
    const tokens = upper.split(/[,;~\s]+/).filter(Boolean)
    const indices = tokens
      .map((t) => (/^[1-6]$/.test(t) ? Number(t) - 1 : /^[A-F]$/.test(t) ? 'ABCDEF'.indexOf(t) : -1))
      .filter((i) => i >= 0)
    const unique = [...new Set(indices)].sort((a, b) => a - b)
    return { ans: unique[0] ?? -1, correctIndices: unique.length ? unique : undefined, numericAnswer: undefined }
  }
  const ans = /^[A-F]$/.test(upper)
    ? 'ABCDEF'.indexOf(upper)
    : /^[1-6]$/.test(upper)
      ? Number(upper) - 1
      : -1
  return { ans, correctIndices: undefined, numericAnswer: undefined }
}

function mapQuestionType(raw: unknown): Question['questionType'] {
  const t = String(raw || '').trim().toLowerCase()
  if (/multi/.test(t)) return 'multiCorrect'
  if (/num|int|decimal/.test(t)) return 'numeric'
  if (/assert|reason/.test(t)) return 'assertionReason'
  if (/match/.test(t)) return 'matchFollowing'
  if (/passage|comp/.test(t)) return 'passage'
  return 'mcq'
}

function parseMilestoneWorkbook(rows: string[][], imageAssets: Map<string, string>) {
  const headers = (rows[0] || []).map((v) =>
    String(v || '')
      .trim()
      .toLowerCase(),
  )
  const col = (name: string) => headers.indexOf(name.toLowerCase())
  const qCol = col('Question Image'),
    solCol = col('Sol Image'),
    answerCol = col('Answer')
  const orderCol = col('Display Order*'),
    textCol = col('Question text'),
    optCol = col('Option Text'),
    optImgCol = col('Option Image')
  const subjectCol = col('Subject') >= 0 ? col('Subject') : col('Subject Id*'),
    marksCol = col('Positive Marks*'),
    negCol = col('Negative Marks'),
    partialCol = col('Partial Marks'),
    diffCol = col('Difficulty') >= 0 ? col('Difficulty') : col('Difficulty level'),
    typeCol = col('Question Type'),
    languageCol = col('Language*'),
    compIdCol = col('Comp Id'),
    compTextCol = col('Comp Texts'),
    compImgCol = col('Comp Image')
  if (qCol < 0 || solCol < 0 || answerCol < 0 || orderCol < 0)
    return { recognized: false, items: [], invalid: 0, matched: 0, mappedImages: 0 }
  const items: Question[] = []
  let invalid = 0,
    matched = 0,
    mappedImages = 0
  const safeBase = (raw: unknown) =>
    String(raw || '')
      .replace(/\\/g, '/')
      .split('/')
      .pop()!
      .replace(/\.\./g, '')
      .trim()
  for (const row of rows.slice(1).filter((r) => r.some((v) => String(v || '').trim()))) {
    const qType = mapQuestionType(typeCol >= 0 ? row[typeCol] : '')
    const { ans, correctIndices, numericAnswer } = parseAnswerSpec(row[answerCol], qType || 'mcq')
    const qName = safeBase(row[qCol]),
      solName = safeBase(row[solCol])
    const img = qName ? imageAssets.get(qName) || imageAssets.get(qName.toLowerCase()) : undefined,
      expImg = solName ? imageAssets.get(solName) || imageAssets.get(solName.toLowerCase()) : undefined
    if ((qName && !img) || (solName && !expImg))
      throw new Error(
        'Missing image for row ' + row[orderCol] + ': ' + (qName && !img ? qName : solName),
      )
    if (img) mappedImages++
    if (expImg) mappedImages++
    const order = String(row[orderCol] || items.length + 1).trim()
    const rawOptText = String(row[optCol] || (qType === 'numeric' ? '' : 'A~B~C~D'))
    const optionLabels =
      qType === 'numeric'
        ? []
        : rawOptText
            .split('~')
            .map((v) => v.trim())
            .filter(Boolean)
    const rawOptImgs = optImgCol >= 0 ? String(row[optImgCol] || '').split('~') : []
    const optImgs =
      qType === 'numeric'
        ? []
        : optionLabels.map((_, i) => {
            const name = safeBase(rawOptImgs[i])
            if (!name) return null
            const found = imageAssets.get(name) || imageAssets.get(name.toLowerCase()) || null
            if (found) mappedImages++
            return found
          })
    if (qType !== 'numeric' && (optionLabels.length < 2 || optionLabels.length > 6 || (!img && (!row[textCol]?.trim() || !row[optCol]?.trim())))) {
      throw Error('Missing question or options for row ' + order)
    }
    const passageImgName = compImgCol >= 0 ? safeBase(row[compImgCol]) : ''
    const passageImage = passageImgName ? imageAssets.get(passageImgName) || imageAssets.get(passageImgName.toLowerCase()) || null : null
    const passageText = compTextCol >= 0 ? String(row[compTextCol] || '').trim() : ''
    const passageId = compIdCol >= 0 ? String(row[compIdCol] || '').trim() : ''
    const subjRaw = subjectCol >= 0 ? String(row[subjectCol] || '').trim() : ''
    const subj = subjRaw && !/^[0-9a-f]{20,}$/i.test(subjRaw) ? subjRaw : 'General'
    items.push({
      subj,
      chapter: col('Chapter') >= 0 ? row[col('Chapter')] || '' : '',
      difficulty: diffCol >= 0 ? String(row[diffCol] || '') : '',
      q: String(row[textCol] || '').replace(/^Question \d+$/i, ''),
      img: img || null,
      originalImage: img || null,
      opts: optionLabels,
      optImgs,
      ans,
      questionType: qType,
      type: qType,
      ...(correctIndices ? { correctIndices } : {}),
      ...(numericAnswer !== undefined ? { numericAnswer } : {}),
      ...(passageId ? { passageId } : {}),
      ...(passageText ? { passageText } : {}),
      ...(passageImage ? { passageImage } : {}),
      exp: String(row[col('Sol Text')] || ''),
      expImg,
      originalSolutionImage: expImg || null,
      sourceOrder: order,
      marks: Number(marksCol >= 0 ? row[marksCol] || 1 : 1),
      negativeMarks: Number(negCol >= 0 ? row[negCol] || 0 : 0),
      ...(partialCol >= 0 && row[partialCol] !== '' ? { partialMarks: Number(row[partialCol]) || 0 } : {}),
      language: String(languageCol >= 0 ? row[languageCol] || 'English' : 'English'),
    })
    matched++
  }
  items.sort((a, b) => Number(a.sourceOrder) - Number(b.sourceOrder))
  return { recognized: true, items, invalid, matched, mappedImages }
}
export async function importFiles(files: File[]) {
  const images = new Map<string, string>(),
    keys = new Map<number, number>(),
    rows: Question[] = []
  let skipped = 0,
    milestone = false,
    title = ''
  const readAnswers = (text: string) =>
    readKey(
      text.split(/\r?\n/).map((x) => x.trim().split(/[,;\s]+/)),
      keys,
    )
  const add = (data: string[][]) => {
    const result = parseQuestionRows(data)
    skipped += result.invalid
    rows.push(...result.items)
  }
  const readText = (name: string, text: string) => {
    if (/^(answers?|key)\.(txt|csv|tsv)$/i.test(name)) readAnswers(text)
    else if (/\.(csv|tsv)$/i.test(name)) {
      const data = Papa.parse<string[]>(text, {
        delimiter: /\.tsv$/i.test(name) ? '\t' : ',',
        skipEmptyLines: true,
      }).data
      const paired = parseMilestoneWorkbook(data, images)
      if (paired.recognized) {
        milestone = true
        rows.push(...paired.items)
      } else add(data)
    }
  }
  const extra: Array<[string, string]> = []
  const decoder = new TextDecoder()
  let bytesTotal = 0
  for (const f of files.filter((f) => /\.zip$/i.test(f.name))) {
    const entries = unzipSync(new Uint8Array(await f.arrayBuffer()), {
      filter: (entry) => {
        // Protect against path traversal and __MACOSX metadata entries
        if (entry.name.includes('__MACOSX') || /(?:^|\/)\.\.(?:\/|$)/.test(entry.name) || entry.name.startsWith('/'))
          return false
        if (!/\.(png|jpe?g|gif|webp|csv|tsv|txt)$/i.test(entry.name)) return false
        if (entry.originalSize > 25 * 1024 * 1024) throw Error('Single file inside archive exceeds 25 MB limit.')
        bytesTotal += entry.originalSize
        if (bytesTotal > 180 * 1024 * 1024) throw Error('Split this archive into smaller files.')
        return true
      },
    })
    for (const [name, bytes] of Object.entries(entries)) {
      const base = name.replace(/\\/g, '/').split('/').pop()!
      if (!base || base.startsWith('._') || base.startsWith('.')) continue
      if (/\.(txt|csv|tsv)$/i.test(base)) {
        extra.push([base, decoder.decode(bytes)])
        continue
      }
      const type = 'image/' + base.split('.').pop()!.toLowerCase().replace(/^jpg$/, 'jpeg')
      const url = await imageData(new Blob([new Uint8Array(bytes)], { type }))
      images.set(base, url)
      images.set(base.toLowerCase(), url)
    }
  }
  for (const f of files) {
    if (/\.xlsx$/i.test(f.name)) {
      const data = (await readExcel(f)).map((r) => r.map((x) => String(x ?? '')))
      if (images.size && data.every((r) => r.length <= 2)) {
        readKey(data, keys)
        continue
      }
      const paired = parseMilestoneWorkbook(data, images)
      if (!paired.recognized) {
        add(data)
        continue
      }
      milestone = true
      rows.push(...paired.items)
      title = f.name.replace(/\s*\(?\.xlsx$/i, '')
    } else if (/\.(txt|csv|tsv)$/i.test(f.name)) readText(f.name, await f.text())
    else if (/\.(png|jpe?g|webp|gif)$/i.test(f.name))
      rows.push({ ...question('Photo Set'), img: await imageData(f), opts: [...'ABCD'] })
  }
  if (!milestone) {
    extra.forEach(([name, text]) => readText(name, text))
  }
  if (!milestone) {
    const grouped = new Map<number, Question>()
    const seenLower = new Set<string>()
    for (const [name, url] of images) {
      const lower = name.toLowerCase()
      if (seenLower.has(lower)) continue
      seenLower.add(lower)
      const match = lower.match(/^(?:q|ques)?0*(\d+)(?:[_-]?([a-d]|ans|sol))?\.[a-z]+$/)
      if (!match) {
        skipped++
        continue
      }
      const id = +match[1],
        key = match[2]
      const q: Question = grouped.get(id) ?? {
        ...question('Photo Set'),
        opts: [...'ABCD'],
        sourceOrder: id,
      }
      if (!key) q.img = url
      else if (key === 'ans' || key === 'sol') q.expImg = url
      else q.optImgs['abcd'.indexOf(key)] = url
      grouped.set(id, q)
    }
    rows.push(...[...grouped].sort(([a], [b]) => a - b).map(([, v]) => v))
  }
  if (!rows.length) throw Error('No questions detected. Check the file format or use the CSV template.')
  for (const [i, d] of rows.entries()) {
    const key = keys.get(Number(d.sourceOrder ?? i + 1))
    if (key !== undefined && d.ans < 0) d.ans = key
    for (const k of ['img', 'expImg'] as const) {
      const url = d[k]
      if (!url) continue
      const trimmed = await trimMargins(url, () => {
        d[k === 'img' ? '_visualQuestion' : '_visualSolution'] = true
      })
      if (trimmed !== url) {
        d[k] = trimmed
        d[k === 'img' ? '_originalimg' : '_originalexpImg'] = url
      }
    }
  }
  return { rows, title, skipped }
}

export type ZipAssetInfo = {
  name: string
  lower: string
  dataUrl: string
  bytes: number
}

export async function inspectZipAssets(file: File): Promise<ZipAssetInfo[]> {
  const out: ZipAssetInfo[] = []
  let bytesTotal = 0
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (entry) => {
      if (entry.name.includes('__MACOSX') || /(?:^|\/)\.\.(?:\/|$)/.test(entry.name) || entry.name.startsWith('/'))
        return false
      if (!/\.(png|jpe?g|gif|webp)$/i.test(entry.name)) return false
      if (entry.originalSize > 25 * 1024 * 1024) throw Error('Single file inside archive exceeds 25 MB limit.')
      bytesTotal += entry.originalSize
      if (bytesTotal > 180 * 1024 * 1024) throw Error('Split this archive into smaller files.')
      return true
    },
  })
  for (const [name, bytes] of Object.entries(entries)) {
    const base = name.replace(/\\/g, '/').split('/').pop()!
    if (!base || base.startsWith('._') || base.startsWith('.')) continue
    const type = 'image/' + base.split('.').pop()!.toLowerCase().replace(/^jpg$/, 'jpeg')
    const dataUrl = await imageData(new Blob([new Uint8Array(bytes)], { type }))
    out.push({ name: base, lower: base.toLowerCase(), dataUrl, bytes: bytes.byteLength })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
}
