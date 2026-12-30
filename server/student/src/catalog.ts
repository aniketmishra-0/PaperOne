export type Exam = {
  id: string
  name: string
  short: string
  subExams?: string[]
  sub?: string
  subtitle?: string
}
type Batch = {
  id: string
  title: string
  sub: string
  exam: string
  tags: string[]
  faculty: string
  price: number
  free: boolean
  language: string
  lectures: { id: string; ch: string; title: string; subject: string; dur: string; desc: string }[]
}
type Topic = { chapter?: string; subject?: string; subj?: string }
type Paper = {
  id: string
  title: string
  exam: string
  examId?: string
  subExam?: string
  mins: number
  durationMinutes?: number
  subjectCounts?: Partial<Record<string, number>>
  marks?: number
  diff?: string
  questionCount?: number
  qs?: Topic[]
  questions?: Topic[]
  topics?: string[]
  description?: string
  tag?: string
  cat: string
  unlockAt?: string | null
  isPro?: boolean
  seriesTitle?: string
  categorySection?: string
  template?: string
  mode?: string
  language?: string
  syllabus?: string
  displayOrder?: number
  optionalSections?: string[]
}
type Card = {
  id: string
  page: string
  title: string
  body: string
  button: string
  action: string
  exam: string
  target: string
}
type Overlay = {
  id: string
  title?: string
  subtitle?: string
  faculty?: string
  hidden?: boolean
  featured?: boolean
  label?: string
}
type Layout = {
  website?: import('../../src/site-copy').SiteCopy
  tabs: Overlay[]
  papers: Overlay[]
  batches: Overlay[]
  sections: Overlay[]
  cards: Card[]
}
type RemoteBatch = {
  id: string
  title: string
  subName?: string
  examId?: string
  subtitle?: string
  faculty?: string
  language?: string
  price?: number
  subjects?: string[]
  tags?: string[]
  isActive?: boolean
  lectures?: { id: string; chapter?: string; title: string; subject: string; duration?: string }[]
}
type Boot = {
  taxonomy: Exam[]
  tests: Paper[]
  batches?: RemoteBatch[]
  announcement: string
  version?: number
  presentation: { layout: Layout; revision: number }
}
import listings from './listings.json'
export const seed = listings as { courses: Batch[]; exams: Exam[]; papers: Paper[] }
export function get(k: string, fallback = '') {
  try {
    return localStorage.getItem(k) ?? fallback
  } catch {
    return fallback
  }
}
export function put(k: string, v: string) {
  try {
    localStorage.setItem(k, v)
  } catch {}
}
export function cached() {
  try {
    return JSON.parse(get('paperone.discover.cache', 'null')) as Boot | null
  } catch {
    return null
  }
}
function paperTopics(paper: Paper) {
  const names = (paper.questions || paper.qs || []).flatMap((q) => [q.subject || q.subj, q.chapter])
  return [...new Set(names.filter((name): name is string => !!name))]
}

export async function sync(signal: AbortSignal) {
  const response = await fetch('/api/bootstrap?view=catalog', { cache: 'no-store', signal })
  if (!response.ok) throw Error()
  const value: Boot = await response.json()
  if (!Array.isArray(value.tests) || !Array.isArray(value.taxonomy) || !value.presentation?.layout)
    throw Error()
  // The public page only stores listing fields. The exam view loads questions separately.
  const data = {
    ...value,
    tests: value.tests.map((t) => ({
      ...t,
      topics: t.topics ?? paperTopics(t),
      questions: undefined,
      questionCount: t.questionCount ?? (t.questions || t.qs || []).length,
      qs: undefined,
    })),
  }
  put('paperone.discover.cache', JSON.stringify(data))
  return data
}
export function catalog(data: Boot | null) {
  const layout = data?.presentation?.layout
  const exams = data?.taxonomy.length ? data.taxonomy : seed.exams
  const order = layout?.batches.map((r) => r.id) || []
  const remoteCourses: Batch[] = (data?.batches || [])
    .filter((b) => b && b.isActive !== false && b.id && b.title)
    .map((b) => ({
      id: b.id,
      title: b.title,
      sub: b.subName || b.subtitle || '',
      exam: b.examId || 'general',
      tags: Array.isArray(b.tags) && b.tags.length ? b.tags : b.subjects || [],
      faculty: b.faculty || 'PaperOne Faculty',
      price: Number(b.price) || 0,
      free: !(Number(b.price) > 0),
      language: b.language || 'Bilingual',
      lectures: (b.lectures || []).map((l) => ({
        id: l.id,
        ch: l.chapter || '',
        title: l.title,
        subject: l.subject || b.subjects?.[0] || 'General',
        dur: l.duration || '',
        desc: '',
      })),
    }))
  const seenBatch = new Set<string>()
  const mergedCourses = [...remoteCourses, ...seed.courses].filter((b) => {
    if (seenBatch.has(b.id)) return false
    seenBatch.add(b.id)
    return true
  })
  const courses = mergedCourses
    .flatMap((b) => {
      const row = layout?.batches.find((r) => r.id === b.id)
      if (row?.hidden) return []
      return [
        {
          ...b,
          title: row?.title || b.title,
          faculty: row?.faculty || b.faculty,
          sub: row?.subtitle || b.sub,
        },
      ]
    })
    .sort((a, b) => {
      const ia = order.indexOf(a.id)
      const ib = order.indexOf(b.id)
      if (ia === -1 && ib === -1) return 0
      if (ia === -1) return 1
      if (ib === -1) return -1
      return ia - ib
    })
  const seen = new Set<string>()
  const papers = [...(data?.tests || []), ...seed.papers]
    .flatMap((t) => {
      const row = layout?.papers.find((r) => r.id === t.id)
      if (seen.has(t.id) || row?.hidden) return []
      seen.add(t.id)
      const count = t.questionCount ?? (t.questions || t.qs || []).length
      if (!count) return []
      return [
        {
          ...t,
          exam: t.exam || t.examId || '',
          mins: t.mins || t.durationMinutes || count * 2,
          title: row?.title || t.title,
          featured: !!row?.featured,
          count,
          topics: t.topics || paperTopics(t),
        },
      ]
    })
    .sort((a, b) => Number(b.featured) - Number(a.featured) || (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
  const notice = layout?.sections.some((s) => s.id === 'notice' && !s.hidden) ? data?.announcement : ''
  return {
    courses,
    papers,
    exams,
    notice,
    cards: layout?.cards.filter((c) => c.page === 'home') || [],
    tabs: layout?.tabs || [],
  }
}
export function subSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
export function study(tab = 'home', exam = '', id = '') {
  const params = new URLSearchParams()
  if (exam) params.set('exam', exam)
  if (id && ['batches', 'tests'].includes(tab)) params.set(tab === 'tests' ? 'test' : 'batch', id)
  return '/study/' + encodeURIComponent(tab) + (params.size ? '?' + params : '')
}
