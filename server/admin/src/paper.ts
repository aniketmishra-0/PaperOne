import { type Api, type Paper } from './api'
export type ImageUrl = string | null
export type Question = {
  subj: string
  q: string
  opts: string[]
  ans: number
  exp: string
  img: ImageUrl
  optImgs: ImageUrl[]
  expImg?: ImageUrl
  _originalimg?: string
  _originalexpImg?: string
  chapter?: string
  difficulty?: string
  textHi?: string
  optionsHi?: string[]
  marks?: number
  negativeMarks?: number
  sourceOrder?: number | string
  _dup?: boolean
}
export type Meta = {
  id?: string
  title: string
  desc: string
  exam: string
  subExam: string
  tier: string
  seriesTitle: string
  yearTag: string
  shiftTag: string
  cat: string
  level: string
  mins: number | string
  marks: number | string
  neg: number | string
  schedule: string
  isPro: boolean
}
export type Draft = { meta: Meta; drafts: Question[]; sectionTimes: Record<string, number> }
export const kinds: Record<string, string> = {
  full: 'Full mock',
  sectional: 'Sectional test',
  live: 'Live test',
  pyq: 'Previous year paper',
}
export const blank = (exam = 'ssc'): Draft => ({
  meta: {
    title: '',
    desc: '',
    exam,
    subExam: '',
    tier: '',
    seriesTitle: '',
    yearTag: '',
    shiftTag: '',
    cat: 'full',
    level: 'Moderate',
    mins: 30,
    marks: 4,
    neg: 1,
    schedule: '',
    isPro: false,
  },
  drafts: [],
  sectionTimes: {},
})
export const question = (subj = ''): Question => ({
  subj,
  q: '',
  opts: ['', '', '', ''],
  ans: -1,
  optImgs: [null, null, null, null],
  exp: '',
  img: null,
})
let db: IDBDatabase | undefined
export async function readDraft(): Promise<Draft | undefined> {
  if (!db)
    db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('paperadmin-workspace', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('drafts')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  const req = db.transaction('drafts').objectStore('drafts').get('current')
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
export async function saveDraft(d: Draft) {
  if (!db) throw Error('Storage unavailable')
  const tx = db.transaction('drafts', 'readwrite')
  tx.objectStore('drafts').put(d, 'current')
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}
export const subjects = (drafts: Question[]) => [
  ...new Set(drafts.map((q) => q.subj.trim() || 'General')),
]
export function issues({ meta, drafts }: Draft, storagePending: boolean) {
  const seen = new Set<string>()
  return drafts.map((d) => {
    const key =
      d.img || JSON.stringify([d.q.trim().toLowerCase(), d.opts.map((x) => x.trim().toLowerCase())])
    const dup = seen.has(key)
    seen.add(key)
    if (!d.q.trim() && !d.img) return 'Missing question'
    if (dup) return 'Duplicate question'
    if (d.opts.some((o, i) => !o.trim() && !d.optImgs[i])) return 'Missing option'
    if (!Number.isInteger(d.ans) || d.ans < 0 || d.ans >= d.opts.length) return 'Choose an answer'
    if (
      !(Number(d.marks ?? meta.marks) > 0) ||
      !(Number(d.negativeMarks ?? meta.neg) >= 0) ||
      meta.neg === ''
    )
      return 'Check marks'
    if (storagePending && [d.img, d.expImg, ...d.optImgs].some(Boolean))
      return 'Connect Drive to publish images'
    return ''
  })
}
export function detailsProblem(meta: Meta) {
  if (!meta.title.trim()) return 'Enter a test title.'
  if (!Number.isInteger(+meta.mins) || +meta.mins < 1 || +meta.mins > 720)
    return 'Use a duration between 1 and 720 whole minutes.'
  if (meta.schedule && !Number.isFinite(Date.parse(meta.schedule))) return 'Check the opening date.'
  return ''
}
export async function publish({ meta, drafts, sectionTimes }: Draft, api: Api) {
  const sections = subjects(drafts)
  const sectionalMinutes = Object.fromEntries(
    sections.filter((s) => sectionTimes[s] > 0).map((s) => [s, sectionTimes[s]]),
  )
  if (
    sections.length > 1 &&
    sections.some((s) => Object.hasOwn(sectionTimes, s)) &&
    sections.some((s) => !Number.isInteger(sectionTimes[s]) || sectionTimes[s] <= 0)
  )
    throw Error('Set whole minutes for every section or leave all blank.')
  const send = async (url?: ImageUrl) => {
    if (!url?.startsWith('data:')) return url || null
    const r = await api<{ url: string }>('upload', 'POST', { dataUrl: url })
    if (!r.url) throw Error('Image upload failed. Draft retained.')
    return r.url
  }
  const uploadedQs = []
  for (const row of drafts) {
    const { _originalimg, _originalexpImg, _dup, ...d } = row
    const img = await send(d.img),
      expImg = await send(d.expImg),
      optImgs = []
    for (const url of d.optImgs) optImgs.push(await send(url))
    const subj = d.subj.trim() || 'General'
    uploadedQs.push({
      ...d,
      subj,
      img,
      expImg,
      optImgs,
      marks: Number(d.marks ?? meta.marks),
      negativeMarks: Number(d.negativeMarks ?? meta.neg),
      text: d.q,
      subject: subj,
      options: d.opts,
      correctIndex: d.ans,
      explanation: d.exp,
      imageUrl: img,
      explanationImageUrl: expImg,
      optionImageUrls: optImgs,
    })
  }
  const item = {
    id: meta.id,
    exam: meta.exam,
    examId: meta.exam,
    subExam: meta.subExam || '',
    tier: meta.tier || '',
    seriesTitle: meta.seriesTitle || '',
    yearTag: meta.yearTag || '',
    shiftTag: meta.shiftTag || '',
    level: meta.level || 'Moderate',
    difficulty: meta.level || 'Moderate',
    isPro: Boolean(meta.isPro),
    unlockAt: meta.schedule ? new Date(meta.schedule).toISOString() : '',
    cat: meta.cat,
    catLabel:
      meta.cat === 'live'
        ? 'LIVE'
        : meta.cat === 'pyq'
          ? 'PYQ'
          : meta.cat === 'sectional'
            ? 'DRILL'
            : 'FULL MOCK',
    title: meta.title || 'Admin Test',
    description: meta.desc.trim(),
    schedule: meta.schedule,
    status: Date.parse(meta.schedule) > Date.now() ? 'Scheduled' : 'Live',
    attempts: 'New',
    mins: Math.max(1, Number(meta.mins) || 15),
    durationMinutes: Math.max(1, Number(meta.mins) || 15),
    marks: uploadedQs.reduce((sum, q) => sum + q.marks, 0),
    totalMarks: uploadedQs.reduce((sum, q) => sum + q.marks, 0),
    syllabusTag: [meta.subExam, meta.tier, `${drafts.length} Qs`].filter(Boolean).join(' · '),
    tag: [meta.subExam, meta.tier, meta.seriesTitle].filter(Boolean).join(' · '),
    isCustom: true,
    sectionalMinutes,
    questions: uploadedQs,
    qs: uploadedQs,
  }
  return api<{ test: Paper }>('tests', 'POST', item)
}
