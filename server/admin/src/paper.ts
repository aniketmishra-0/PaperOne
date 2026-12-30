import { type Api, type Paper } from './api'
import type {
  ContentBlock,
  DetectedRegion,
  OptionBlock,
  QuestionKind,
  VerificationMeta,
  VerificationStatus,
} from '../../src/contentBlocks'
export type ImageUrl = string | null
export type Reading = { question: string; options: string[]; solution: string }
export type ScanCheck = {
  fallback?: boolean
  models: string[]
  reasons: string[]
  readings?: Reading[]
  edited?: boolean
  smart?: {
    verificationStatus: VerificationStatus
    verificationMeta: VerificationMeta
    detectedRegions?: DetectedRegion[]
    solutionRegions?: DetectedRegion[]
    optionCropUrls?: Array<string | null>
    readings?: {
      question: Record<string, string>
      options: Record<string, string[]>
      solution: Record<string, string>
    }
    diagramUrl?: string | null
    diagramCrop?: [number, number, number, number, number, number] | null
    solutionDiagramUrl?: string | null
  }
}
export type Question = {
  _scan?: ScanCheck
  _approval?: { receipt: string; snapshot: string }
  subj: string
  q: string
  opts: string[]
  ans: number
  exp: string
  img: ImageUrl
  optImgs: ImageUrl[]
  expImg?: ImageUrl
  sourceImage?: string
  sourceSolution?: string
  originalImage?: string | null
  originalSolutionImage?: string | null
  questionType?: QuestionKind
  type?: QuestionKind
  correctIndices?: number[]
  numericAnswer?: number
  numericTolerance?: number
  passageId?: string
  passageText?: string
  passageImage?: string | null
  language?: string
  contentBlocks?: ContentBlock[]
  optionBlocks?: OptionBlock[]
  solutionBlocks?: ContentBlock[]
  verificationStatus?: VerificationStatus
  verificationMeta?: VerificationMeta
  figure?: [number, number, number, number, number, number]
  figureAlt?: string
  _visualQuestion?: boolean
  _visualSolution?: boolean
  _originalimg?: string
  _originalexpImg?: string
  chapter?: string
  difficulty?: string
  textHi?: string
  optionsHi?: string[]
  marks?: number
  negativeMarks?: number
  partialMarks?: number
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
  template: string
  mode: string
  categorySection: string
  language: string
  syllabus: string
  displayOrder: number | string
  clonedFrom: string
  clonedFromId: string
  cloneType: string
}
export type Draft = {
  version?: string
  meta: Meta
  drafts: Question[]
  sectionTimes: Record<string, number>
  optionalSections: string[]
}
export const kinds: Record<string, string> = {
  full: 'Full mock',
  sectional: 'Sectional test',
  live: 'Live test',
  pyq: 'Previous year paper',
}
export const templates: Record<string, string> = {
  Standard: 'Standard',
  NTA: 'NTA',
  SSC: 'SSC',
  'GATE/BANKING': 'GATE / Banking',
}
export const modes: Record<string, string> = {
  ONLINE: 'Online',
  OFFLINE: 'Offline',
  HYBRID: 'Hybrid',
}
export const languages: Record<string, string> = {
  English: 'English',
  Hindi: 'Hindi',
  Bilingual: 'Bilingual (EN + HI)',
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
    template: 'Standard',
    mode: 'ONLINE',
    categorySection: '',
    language: 'Bilingual',
    syllabus: '',
    displayOrder: 0,
    clonedFrom: '',
    clonedFromId: '',
    cloneType: '',
  },
  drafts: [],
  sectionTimes: {},
  optionalSections: [],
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
export async function readDraft(key = 'current'): Promise<Draft | undefined> {
  if (typeof indexedDB === 'undefined') return undefined
  if (!db)
    db = await new Promise<IDBDatabase>((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Draft storage timed out')), 1200)
      const req = indexedDB.open('paperadmin-workspace', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('drafts')
      req.onsuccess = () => {
        clearTimeout(timer)
        resolve(req.result)
      }
      req.onerror = () => {
        clearTimeout(timer)
        reject(req.error)
      }
      req.onblocked = () => {
        clearTimeout(timer)
        reject(Error('Draft storage blocked'))
      }
    })
  const req = db.transaction('drafts').objectStore('drafts').get(key)
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
export async function saveDraft(d: Draft, key = 'current') {
  if (!db) throw Error('Storage unavailable')
  const tx = db.transaction('drafts', 'readwrite')
  tx.objectStore('drafts').put(d, key)
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}
export const subjects = (drafts: Question[]) => [...new Set(drafts.map((q) => q.subj.trim() || 'General'))]
// Compare only explicit measurements in the same unit. Never infer an answer from OCR.
export function measurementConflict(text: string) {
  if (!/\btriangle\b/i.test(text)) return false
  const perimeter = text.match(/(?:^|\n)\s*perimeter(?: of (?:the )?triangle)?\s*=\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|km)\b/i)
  if (!perimeter) return false
  const sides = ['a','b','c'].map(label => text.match(new RegExp(
    '\\b'+label+'\\s*=\\s*(\\d+(?:\\.\\d+)?)\\s*'+perimeter[2]+'\\b', 'i'
  )))
  return sides.every(Boolean) && Math.abs(sides.reduce((sum,m)=>sum+Number(m![1]),0)-Number(perimeter[1]))>1e-7
}

export function issues({ meta, drafts }: Draft, storagePending: boolean) {
  const seen = new Set<string>()
  return drafts.map((d) => {
    const key =
      d.img || JSON.stringify([d.q.trim().toLowerCase(), d.opts.map((x) => x.trim().toLowerCase())])
    const dup = seen.has(key)
    seen.add(key)
    if (!d.q.trim() && !d.img) return 'Missing question'
    if (dup) return 'Duplicate question'
    if (d.sourceSolution && measurementConflict(d.exp)) return 'Check the solution. Side lengths do not add up to the stated perimeter.'
    if (d.opts.some((o, i) => !o.trim() && !d.optImgs[i])) return 'Missing option'
    const choices = d.opts.map((o,i)=>JSON.stringify([o.trim().normalize('NFC').replace(/\s+/g,' '),d.optImgs[i] || null]))
    if (new Set(choices).size !== choices.length) return 'Duplicate option'
    if (!Number.isInteger(d.ans) || d.ans < 0 || d.ans >= d.opts.length) return 'Choose an answer'
    if (
      !(Number(d.marks ?? meta.marks) > 0) ||
      !(Number(d.negativeMarks ?? meta.neg) >= 0) ||
      meta.neg === ''
    )
      return 'Check marks'
    if (storagePending && [d.img, d.expImg, d.sourceImage, d.sourceSolution, ...d.optImgs].some(Boolean))
      return 'Connect Drive to publish images'
    if (!approved(d,meta)) return 'Needs approval'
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
function publicQuestion(row: Question, meta: Meta) {
  const { _scan, _approval, _originalimg, _originalexpImg, _visualQuestion, _visualSolution, _dup, ...d } = row
  const subj = d.subj.trim() || 'General'
  const out: Record<string, unknown> = {
    // Draft restoration also merges these defaults. Keep key order stable across reloads.
    ...question(), ...d, subj, expImg: d.expImg || null,
    marks: Number(d.marks ?? meta.marks),
    negativeMarks: Number(d.negativeMarks ?? meta.neg),
    text: d.q, subject: subj, options: d.opts, correctIndex: d.ans,
    explanation: d.exp, imageUrl: d.img, explanationImageUrl: d.expImg || null,
    optionImageUrls: d.optImgs,
  }
  if (d.questionType && d.questionType !== 'mcq') out.type = d.questionType
  return out
}

export function approved(q: Question, meta: Meta) {
  return !!q._approval?.receipt && q._approval.snapshot === JSON.stringify(publicQuestion(q,meta))
}

export async function approve(q: Question, meta: Meta, api: Api): Promise<Question> {
  const uploaded = new Map<string,string>()
  const send = async (url?: ImageUrl) => {
    if (!url?.startsWith('data:')) return url || null
    if (uploaded.has(url)) return uploaded.get(url)!
    const r = await api<{ url: string }>('upload', 'POST', { dataUrl: url })
    if (!r.url) throw Error('Image upload failed. Draft retained.')
    uploaded.set(url,r.url)
    return r.url
  }
  const row = { ...q, img: await send(q.img), expImg: await send(q.expImg), optImgs: [...q.optImgs] }
  for (const [i,url] of q.optImgs.entries()) row.optImgs[i] = await send(url)
  if (q.sourceImage || (q.img && q._originalimg)) row.sourceImage = (await send(q.sourceImage || q._originalimg))!
  if (q.sourceSolution || (q.expImg && q._originalexpImg)) row.sourceSolution = (await send(q.sourceSolution || q._originalexpImg))!
  delete row._originalimg
  delete row._originalexpImg
  const question = publicQuestion(row,meta)
  const {receipt} = await api<{receipt:string}>('admin/approve-question','POST',{question,confirmed:true})
  if (!receipt) throw Error('Approval failed. Please review again.')
  return {...row,_approval:{receipt,snapshot:JSON.stringify(question)}}
}

export async function publish(
  { meta, drafts, sectionTimes, optionalSections, version }: Draft,
  api: Api,
  original?: Paper,
) {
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
  if (!drafts.length || drafts.some(q=>!approved(q,meta)))
    throw Error('Review and approve every question before publishing.')
  const uploadedQs = drafts.map(q=>publicQuestion(q,meta))
  if (original && (!version || original.id !== meta.id))
    throw Error('Reopen this paper from the test library.')
  const item = {
    ...original,
    ...(original
      ? { _editVersion: version, ...(original.seriesTitle !== meta.seriesTitle ? { seriesId: '' } : {}) }
      : {}),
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
    template: meta.template || 'Standard',
    mode: meta.mode || 'ONLINE',
    categorySection: (meta.categorySection || '').trim().slice(0, 80),
    language: meta.language || 'Bilingual',
    syllabus: (meta.syllabus || '').trim().slice(0, 1000),
    displayOrder: Number.isFinite(Number(meta.displayOrder)) ? Number(meta.displayOrder) : 0,
    clonedFrom: (meta.clonedFrom || '').trim().slice(0, 200),
    clonedFromId: (meta.clonedFromId || '').trim().slice(0, 100),
    cloneType: meta.cloneType || '',
    optionalSections: (optionalSections || []).filter((s) => sections.includes(s)),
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
    ...(!original ? { attempts: 'New' } : {}),
    mins: Math.max(1, Number(meta.mins) || 15),
    durationMinutes: Math.max(1, Number(meta.mins) || 15),
    marks: uploadedQs.reduce((sum, q) => sum + Number(q.marks), 0),
    totalMarks: uploadedQs.reduce((sum, q) => sum + Number(q.marks), 0),
    updatedAt: new Date().toISOString(),
    ...(original?.createdAt ? { createdAt: original.createdAt } : { createdAt: new Date().toISOString() }),
    syllabusTag: [meta.subExam, meta.tier, `${drafts.length} Qs`].filter(Boolean).join(' · '),
    tag: [meta.subExam, meta.tier, meta.seriesTitle].filter(Boolean).join(' · '),
    isCustom: true,
    sectionalMinutes,
    questions: uploadedQs,
    qs: uploadedQs,
    _approvals: drafts.map(q=>q._approval!.receipt),
  }
  return api<{ test: Paper }>('tests', 'POST', item)
}

// The same editor accepts the short web keys and the mobile API names.
export function fromPublished(p: Paper): Draft {
  const source = p as Paper & Partial<Meta> & { sectionalMinutes?: Record<string, number> }
  const drafts = (p.questions || p.qs || []).map((value) => {
    const q = value as Partial<Question> & {
      text?: string
      subject?: string
      options?: string[]
      correctIndex?: number
      explanation?: string
      imageUrl?: string
      explanationImageUrl?: string
      optionImageUrls?: ImageUrl[]
    }
    const opts = q.opts || q.options || []
    const ans = q.ans ?? q.correctIndex
    if (
      !Array.isArray(opts) ||
      opts.length < 2 ||
      opts.length > 6 ||
      opts.some((x) => typeof x !== 'string') ||
      !Number.isInteger(ans)
    )
      throw Error(
        'This paper contains a question format outside the single-choice editor. You can still edit the description.',
      )
    return {
      ...question(),
      ...q,
      q: q.q ?? q.text ?? '',
      subj: q.subj ?? q.subject ?? '',
      opts,
      ans: ans!,
      exp: q.exp ?? q.explanation ?? '',
      img: q.img ?? q.imageUrl ?? null,
      expImg: q.expImg ?? q.explanationImageUrl ?? null,
      optImgs: opts.map((_, i) => q.optImgs?.[i] ?? q.optionImageUrls?.[i] ?? null),
    }
  })
  const date = new Date(p.unlockAt || source.schedule || '')
  const schedule = Number.isFinite(date.getTime())
    ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    : ''
  const meta = blank(p.exam).meta
  return {
    meta: {
      ...meta,
      id: p.id,
      title: p.title,
      desc: p.description ?? p.desc ?? '',
      subExam: source.subExam || '',
      tier: source.tier || '',
      seriesTitle: p.seriesTitle || '',
      yearTag: source.yearTag || '',
      shiftTag: source.shiftTag || '',
      cat: p.cat || 'full',
      level: source.level || 'Moderate',
      mins: p.mins || p.durationMinutes || 30,
      marks: drafts[0]?.marks ?? 4,
      neg: drafts[0]?.negativeMarks ?? 1,
      schedule,
      isPro: !!p.isPro,
      template: p.template || 'Standard',
      mode: p.mode || 'ONLINE',
      categorySection: p.categorySection || '',
      language: p.language || 'Bilingual',
      syllabus: p.syllabus || '',
      displayOrder: p.displayOrder ?? 0,
      clonedFrom: p.clonedFrom || '',
      clonedFromId: p.clonedFromId || '',
      cloneType: p.cloneType || '',
    },
    drafts,
    sectionTimes: source.sectionalMinutes || {},
    optionalSections: p.optionalSections || [],
  }
}
export function cloneDraft(p: Paper): Draft {
  const base = fromPublished(p)
  const copyTitle = `${p.title} (Copy)`.slice(0, 200)
  return {
    ...base,
    version: undefined,
    meta: {
      ...base.meta,
      id: undefined,
      title: copyTitle,
      schedule: '',
      clonedFrom: p.title,
      clonedFromId: p.id,
      cloneType: 'Separate_Analysis',
    },
  }
}
export function normalizeQuestions(p: Paper): Question[] {
  return (p.questions || p.qs || []).map((value) => {
    const q = value as Partial<Question> & {
      text?: string
      subject?: string
      options?: string[]
      correctIndex?: number
      explanation?: string
      imageUrl?: string
      explanationImageUrl?: string
      optionImageUrls?: ImageUrl[]
    }
    const opts = Array.isArray(q.opts || q.options) ? (q.opts || q.options)! : []
    return {
      ...question(),
      ...q,
      q: q.q ?? q.text ?? '',
      subj: q.subj ?? q.subject ?? 'General',
      opts,
      ans: Number.isInteger(q.ans ?? q.correctIndex) ? (q.ans ?? q.correctIndex)! : -1,
      exp: q.exp ?? q.explanation ?? '',
      img: q.img ?? q.imageUrl ?? null,
      expImg: q.expImg ?? q.explanationImageUrl ?? null,
      optImgs: opts.map((_, i) => q.optImgs?.[i] ?? q.optionImageUrls?.[i] ?? null),
    }
  })
}
export async function paperVersion(p: Paper) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(p)))
  return Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('')
}
