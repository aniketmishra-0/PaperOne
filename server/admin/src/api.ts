export type Exam = {
  id: string
  name: string
  short: string
  subtitle: string
  daysLeft: number
  learners: string
  subExams: string[]
  stages: string[]
  sortOrder: number
}
export type Paper = {
  id: string
  title: string
  description?: string
  desc?: string
  exam: string
  subExam?: string
  tier?: string
  cat: string
  seriesTitle: string
  unlockAt: string
  durationMinutes: number
  mins: number
  questions?: unknown[]
  qs?: unknown[]
  isPro: boolean
  level?: string
  difficulty?: string
  template?: string
  mode?: string
  categorySection?: string
  language?: string
  syllabus?: string
  displayOrder?: number
  clonedFrom?: string
  clonedFromId?: string
  cloneType?: string
  marks?: number
  totalMarks?: number
  optionalSections?: string[]
  createdAt?: string
  updatedAt?: string
}
export type Policy = {
  autoFullscreen: boolean
  blockScreenshots: boolean
  disableCopy: boolean
  watermark: boolean
  shuffleQuestions: boolean
  tabSwitchLimit: number
}
export type Flag = { id?: number; name: string; email: string; test: string; reason: string; time: string }
export type BatchLecture = {
  id: string
  subject: string
  chapter: string
  title: string
  duration: string
  url?: string
  scheduledAt?: string
  isDemo?: boolean
}
export type BatchPlan = {
  id: string
  title: string
  type: 'PAID' | 'FREE'
  price: number
  discountPercent: number
  duration: number
  durationType: 'Day' | 'Month' | 'Year'
  description: string
  maxRewardPoints: number
}
export type BatchHomework = {
  id: string
  subject: string
  topic: string
  type: 'DPP' | 'Assignment' | 'Quiz'
  note: string
  submissionDate: string
  link?: string
}
export type BatchAnnouncement = {
  id: string
  title: string
  body: string
  audience: 'ALL' | 'PAID' | 'FREE'
  notifyStudents: boolean
  createdAt: string
}
export type BatchFaq = { id: string; q: string; a: string }
export type BatchConfig = {
  showNotes: boolean
  showDpp: boolean
  showDppVideos: boolean
  enableDoubt: boolean
  enableAnnouncement: boolean
  enableTests: boolean
  enableExpiry: boolean
  markNew: boolean
  markTrending: boolean
  buyNowCta: boolean
}
export type Batch = {
  id: string
  batchCode?: string
  title: string
  subName?: string
  examId?: string
  category?: string
  batchType?: 'REGULAR' | 'E_BATCH' | 'CRASH_COURSE' | 'WEBINAR' | 'MENTORSHIP' | 'OLYMPIAD_BATCH'
  batchMode?: 'ONLINE' | 'OFFLINE' | 'HYBRID'
  courseType?: string
  subtitle?: string
  faculty?: string
  language?: string
  price?: number
  startDate?: string
  endDate?: string
  classEndDate?: string
  regStartDate?: string
  regEndDate?: string
  thumbnailUrl?: string
  subjects: string[]
  tags?: string[]
  highlights?: string[]
  attachedTestIds?: string[]
  lectures?: BatchLecture[]
  plans?: BatchPlan[]
  homework?: BatchHomework[]
  announcements?: BatchAnnouncement[]
  faqs?: BatchFaq[]
  config?: BatchConfig
  isActive?: boolean
  sortOrder?: number
  updatedAt?: string
}
export type Material = {
  id: string
  title: string
  subject: string
  batchId: string
  pages: number
  bytes: number
  createdAt: string
}
export type Catalog = { batches: Batch[]; materials: Material[] }
export type Bootstrap = { tests: Paper[]; taxonomy: Exam[]; policy: Policy; announcement: string }
export type Role = 'Super Admin' | 'Faculty' | 'Reviewer'
export type AdminAuthConfig = {
  googleEnabled: boolean
  googleClientId: string | null
  googleOnly: boolean
  pinEnabled: boolean
}
export type AdminCredential = string | { token: string; email?: string; name?: string }
export type Data = Bootstrap & { role: Role; flags: Flag[]; storagePending: boolean; adminEmail?: string; adminName?: string }
export type Api = <T = unknown>(path: string, method?: string, payload?: unknown) => Promise<T>
export function client(cred: AdminCredential): Api {
  const isToken = typeof cred === 'object'
  const authHeader: Record<string, string> = isToken
    ? { Authorization: 'Bearer ' + cred.token }
    : { 'x-admin-pin': cred }
  return async <T>(path: string, method = 'GET', payload?: unknown) => {
    const binary = payload instanceof File
    const res = await fetch('/api/' + path, {
      method,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(binary || path === 'admin/scan-text' ? 120000 : 30000),
      headers: {
        ...authHeader,
        'Content-Type': binary
          ? path.startsWith('admin/imports/archive')
            ? payload.type || 'application/octet-stream'
            : 'application/pdf'
          : 'application/json',
      },
      body: binary ? payload : JSON.stringify(payload),
    })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data)
      throw Error(
        res.status === 401
          ? isToken
            ? 'Your admin session expired. Sign in again with Google.'
            : 'Check your admin password.'
          : data?.error || 'Server unavailable. Please retry.',
      )
    return data as T
  }
}
export async function load(api: Api, role: Role, meta?: { adminEmail?: string; adminName?: string }) {
  const [base, { flags }, { storagePending }] = await Promise.all([
    api<Bootstrap>('bootstrap'),
    role === 'Faculty' ? { flags: [] } : api<{ flags: Flag[] }>('flags'),
    api<{ storagePending: boolean }>('health'),
  ])
  return { ...base, flags, storagePending, role, ...meta }
}
export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : 'Something went wrong. Try again.'
export const scheduled = (p: Paper) => Date.parse(p.unlockAt) > Date.now()
export const count = (p: Paper) => (p.questions || p.qs || []).length
