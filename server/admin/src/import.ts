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
    optCol = col('Option Text')
  const subjectCol = col('Subject'),
    marksCol = col('Positive Marks*'),
    negCol = col('Negative Marks'),
    languageCol = col('Language*')
  if (qCol < 0 || solCol < 0 || answerCol < 0 || orderCol < 0)
    return { recognized: false, items: [], invalid: 0, matched: 0 }
  const items = []
  let invalid = 0,
    matched = 0
  for (const row of rows.slice(1).filter((r) => r.some((v) => String(v || '').trim()))) {
    const answer = String(row[answerCol] ?? '')
      .trim()
      .toUpperCase()
    const ans = /^[A-D]$/.test(answer)
      ? 'ABCD'.indexOf(answer)
      : /^[1-4]$/.test(answer)
        ? Number(answer) - 1
        : -1
    const qName = String(row[qCol] || '')
        .split('/')
        .pop()!
        .trim(),
      solName = String(row[solCol] || '')
        .split('/')
        .pop()!
        .trim()
    const img = imageAssets.get(qName),
      expImg = imageAssets.get(solName)
    if ((qName && !img) || (solName && !expImg))
      throw new Error(
        'Missing image for row ' + row[orderCol] + ': ' + (qName && !img ? qName : solName),
      )
    const order = String(row[orderCol] || items.length + 1).trim()
    const optionLabels = String(row[optCol] || 'A~B~C~D')
      .split('~')
      .map((v) => v.trim())
      .filter(Boolean)
    if (optionLabels.length !== 4 || (!img && (!row[textCol]?.trim() || !row[optCol]?.trim()))) {
      throw Error('Missing question or four options for row ' + order)
    }
    const options = optionLabels
    items.push({
      subj: String(subjectCol >= 0 ? row[subjectCol] || 'General' : 'General'),
      chapter: row[col('Chapter')] || '',
      difficulty: row[col('Difficulty')] || '',
      q: String(row[textCol] || '').replace(/^Question \d+$/i, ''),
      img: img || null,
      opts: options,
      optImgs: [null, null, null, null],
      ans,
      exp: String(row[col('Sol Text')] || ''),
      expImg,
      sourceOrder: order,
      marks: Number(marksCol >= 0 ? row[marksCol] || 1 : 1),
      negativeMarks: Number(negCol >= 0 ? row[negCol] || 0 : 0),
      language: String(languageCol >= 0 ? row[languageCol] || 'English' : 'English'),
    })
    matched++
  }
  items.sort((a, b) => Number(a.sourceOrder) - Number(b.sourceOrder))
  return { recognized: true, items, invalid, matched }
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
        if (entry.name.includes('__MACOSX') || !/\.(png|jpe?g|gif|webp|csv|tsv|txt)$/i.test(entry.name))
          return false
        bytesTotal += entry.originalSize
        if (bytesTotal > 180 * 1024 * 1024) throw Error('Split this archive into smaller files.')
        return true
      },
    })
    for (const [name, bytes] of Object.entries(entries)) {
      const base = name.split('/').pop()!
      if (base.startsWith('._')) continue
      if (/\.(txt|csv|tsv)$/i.test(base)) {
        extra.push([base, decoder.decode(bytes)])
        continue
      }
      const type = 'image/' + base.split('.').pop()!.toLowerCase().replace(/^jpg$/, 'jpeg')
      images.set(base, await imageData(new Blob([new Uint8Array(bytes)], { type })))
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
    for (const [name, url] of images) {
      const match = name.toLowerCase().match(/^(?:q|ques)?0*(\d+)(?:[_-]?([a-d]|ans|sol))?\.[a-z]+$/)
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
