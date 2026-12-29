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
export type Flag = { name: string; email: string; test: string; reason: string; time: string }
export type Batch = { id: string; title: string; subjects: string[] }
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
export type Data = Bootstrap & { role: Role; flags: Flag[]; storagePending: boolean }
export type Api = <T = unknown>(path: string, method?: string, payload?: unknown) => Promise<T>
export function client(pin: string): Api {
  return async <T>(path: string, method = 'GET', payload?: unknown) => {
    const binary = payload instanceof File
    const res = await fetch('/api/' + path, {
      method,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(binary || path === 'admin/scan-text' ? 120000 : 30000),
      headers: { 'x-admin-pin': pin, 'Content-Type': binary ? 'application/pdf' : 'application/json' },
      body: binary ? payload : JSON.stringify(payload),
    })
    const data = await res.json().catch(() => null)
    if (path==='admin/scan-text' && res.status===429 && Number.isInteger(data?.retrySeconds)) {
      throw Object.assign(Error(data.error), {retrySeconds:data.retrySeconds})
    }
    if (!res.ok || !data)
      throw Error(
        res.status === 401
          ? 'Check your admin password.'
          : data?.error || 'Server unavailable. Please retry.',
      )
    return data as T
  }
}
export async function load(api: Api, role: Role) {
  const [base, { flags }, { storagePending }] = await Promise.all([
    api<Bootstrap>('bootstrap'),
    role === 'Faculty' ? { flags: [] } : api<{ flags: Flag[] }>('flags'),
    api<{ storagePending: boolean }>('health'),
  ])
  return { ...base, flags, storagePending, role }
}
export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : 'Something went wrong. Try again.'
export const scheduled = (p: Paper) => Date.parse(p.unlockAt) > Date.now()
export const count = (p: Paper) => (p.questions || p.qs || []).length
