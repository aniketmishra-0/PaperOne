import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  MessageSquareText,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Square,
  X,
  Crown,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react'
import { Button, Empty, Input, Modal, Spinner, Textarea, useStudio } from './ui'
import { errorText } from './api'

type ImportJobRow = {
  id: string
  title: string
  mode: string
  status: string
  totalItems: number
  completedItems: number
  matchedItems: number
  reviewItems: number
  failedItems: number
  duplicateItems?: number
  etaSeconds?: number | null
  createdAt: string
  updatedAt?: string
}

const JOB_BADGE: Record<string, string> = {
  completed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  completed_with_errors: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  processing: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
  queued: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  paused: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  cancelled: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
}

export function ImportJobs({ embedded = false }: { embedded?: boolean }) {
  const { api, busy, run, notify } = useStudio()
  const [jobs, setJobs] = useState<ImportJobRow[]>([])
  const [workerOnline, setWorkerOnline] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [q, setQ] = useState('')

  const refresh = async () => {
    setError('')
    try {
      const [statusRes, jobsRes] = await Promise.all([
        api<{ localWorkerOnline: boolean }>('admin/import/status', 'GET'),
        api<{ jobs: ImportJobRow[] }>('admin/import/jobs?limit=50', 'GET'),
      ])
      setWorkerOnline(Boolean(statusRes.localWorkerOnline))
      setJobs(jobsRes.jobs || [])
    } catch (e) {
      setError(errorText(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    const timer = setInterval(() => {
      if (!document.hidden) refresh()
    }, 10000)
    return () => clearInterval(timer)
  }, [api])

  const filtered = useMemo(() => {
    const text = q.toLowerCase().trim()
    return jobs.filter((j) => {
      if (statusFilter !== 'all' && j.status !== statusFilter) return false
      if (text && !`${j.title} ${j.id} ${j.mode}`.toLowerCase().includes(text)) return false
      return true
    })
  }, [jobs, statusFilter, q])

  const act = (id: string, action: 'pause' | 'resume' | 'cancel' | 'retry_failed', label: string) =>
    run(async () => {
      await api(`admin/import/jobs/${encodeURIComponent(id)}/${action}`, 'POST', {})
      notify(label)
      await refresh()
    })

  const activeCount = jobs.filter((j) => j.status === 'processing' || j.status === 'queued').length
  const completedCount = jobs.filter((j) => j.status === 'completed').length
  const failedTotal = jobs.reduce((s, j) => s + (j.failedItems || 0), 0)

  return (
    <div className="stack">
      {!embedded && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              ['Total jobs', jobs.length, Clock],
              ['Active / queued', activeCount, Cpu],
              ['Completed', completedCount, CheckCircle2],
              ['Failed items', failedTotal, RotateCcw],
            ] as const
          ).map(([label, n, Icon]) => {
            return (
              <div key={label} className="surface !p-4 rowline !gap-3.5">
                <span className="size-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 grid place-items-center shrink-0">
                  <Icon size={19} />
                </span>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {label}
                  </div>
                  <div className="text-2xl font-bold tabular-nums">{n}</div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="surface !p-4 pair">
        <div className="rowline !gap-3">
          <span
            className={
              'size-3 rounded-full ' +
              (workerOnline === true
                ? 'bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.18)]'
                : workerOnline === false
                  ? 'bg-slate-400'
                  : 'bg-amber-400 animate-pulse')
            }
          />
          <div>
            <strong className="text-sm">
              Local Mac OCR Worker:{' '}
              {workerOnline === true ? 'Online' : workerOnline === false ? 'Offline' : 'Checking…'}
            </strong>
            <p className="text-xs">
              Server OCR handles queued jobs automatically; connect your Mac worker for local Vision / LaTeX-OCR batches.
            </p>
          </div>
        </div>
        <button type="button" className="pp-refresh-btn" onClick={refresh} disabled={busy}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <section className="surface !p-0 overflow-hidden">
        <div className="pp-table-toolbar">
          <div className="flex items-center gap-2 flex-wrap flex-1 min-w-[220px]">
            <div className="relative flex-1 min-w-[180px] max-w-[320px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Search import jobs"
                placeholder="Search by job title or mode"
                className="pl-9 h-9"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="pp-pill-bar">
              {(['all', 'processing', 'queued', 'completed', 'completed_with_errors', 'paused'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  className="pill-tab !h-7 !px-2.5 !text-[11px]"
                  aria-pressed={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                >
                  {st.replaceAll('_', ' ')}
                </button>
              ))}
            </div>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">{filtered.length} jobs</span>
        </div>

        {error ? (
          <div className="p-6 text-sm text-destructive">{error}</div>
        ) : loading ? (
          <div className="p-10 grid place-items-center">
            <Spinner />
          </div>
        ) : !filtered.length ? (
          <div className="p-6">
            <Empty title="No import jobs found">
              <p className="text-xs max-w-md">
                Queue a Smart Import batch from Bulk Upload (Excel / ZIP) to track OCR progress, retries, and worker status here.
              </p>
            </Empty>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-12">S.No.</th>
                  <th className="min-w-[200px]">Job Title</th>
                  <th>Mode</th>
                  <th className="min-w-[160px]">Progress</th>
                  <th>Matched</th>
                  <th>Review</th>
                  <th>Failed</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((j, idx) => {
                  const pct = j.totalItems ? Math.round((j.completedItems / j.totalItems) * 100) : 0
                  return (
                    <tr key={j.id}>
                      <td className="text-muted-foreground tabular-nums">{idx + 1}.</td>
                      <td>
                        <div className="font-semibold">{j.title}</div>
                        <div className="font-mono text-[10.5px] text-muted-foreground truncate max-w-[180px]">
                          {j.id}
                        </div>
                      </td>
                      <td>
                        <span className="chip text-[11px]">{j.mode}</span>
                      </td>
                      <td>
                        <div className="flex items-center justify-between text-xs mb-1 tabular-nums">
                          <span>
                            {j.completedItems}/{j.totalItems}
                          </span>
                          <span className="text-muted-foreground">
                            {pct}%{j.etaSeconds ? ` · ~${j.etaSeconds}s` : ''}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, background: 'var(--pp-indigo)' }}
                          />
                        </div>
                      </td>
                      <td className="tabular-nums font-medium text-emerald-700 dark:text-emerald-300">
                        {j.matchedItems}
                      </td>
                      <td className="tabular-nums text-amber-700 dark:text-amber-300">{j.reviewItems}</td>
                      <td className="tabular-nums text-rose-600 dark:text-rose-400">{j.failedItems}</td>
                      <td>
                        <span className={'chip text-[11px] capitalize ' + (JOB_BADGE[j.status] || '')}>
                          {j.status.replaceAll('_', ' ')}
                        </span>
                      </td>
                      <td className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(j.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {(j.status === 'processing' || j.status === 'queued') && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-2"
                              title="Pause job"
                              disabled={busy}
                              onClick={() => act(j.id, 'pause', 'Job paused')}
                            >
                              <Pause size={13} />
                            </Button>
                          )}
                          {j.status === 'paused' && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-2"
                              title="Resume job"
                              disabled={busy}
                              onClick={() => act(j.id, 'resume', 'Job resumed')}
                            >
                              <Play size={13} />
                            </Button>
                          )}
                          {j.failedItems > 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-2.5"
                              title="Retry failed items"
                              disabled={busy}
                              onClick={() => act(j.id, 'retry_failed', 'Retrying failed items')}
                            >
                              <RotateCcw size={13} /> Retry
                            </Button>
                          )}
                          {(j.status === 'queued' || j.status === 'processing' || j.status === 'paused') && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 px-2 text-destructive"
                              title="Cancel job"
                              disabled={busy}
                              onClick={() => act(j.id, 'cancel', 'Job cancelled')}
                            >
                              <Square size={13} />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

type PassRequestRow = {
  id: string
  refCode: string
  studentId: string
  email: string
  name: string
  plan: string
  billing: string
  amount: number
  note: string
  status: string
  createdAt: string
  decidedAt?: string | null
}

type EntitlementRow = {
  studentId: string
  email: string
  name: string
  plan: string
  billing: string
  expiresAt: string
  updatedAt: string
}

export function PassRequests() {
  const { api, busy, run, confirm, notify } = useStudio()
  const [tab, setTab] = useState<'requests' | 'active'>('requests')
  const [requests, setRequests] = useState<PassRequestRow[]>([])
  const [entitlements, setEntitlements] = useState<EntitlementRow[]>([])
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')

  const refresh = async () => {
    setError('')
    try {
      const res = await api<{ requests: PassRequestRow[]; entitlements: EntitlementRow[] }>(
        'admin/pass/requests',
        'GET',
      )
      setRequests(res.requests || [])
      setEntitlements(res.entitlements || [])
    } catch (e) {
      setError(errorText(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [api])

  const decide = async (req: PassRequestRow, action: 'approve' | 'reject') => {
    const ok = await confirm(
      action === 'approve' ? `Approve ${req.plan} for ${req.name}?` : `Reject request from ${req.name}?`,
      `${req.email} · ${req.billing} · ₹${req.amount} · Ref: ${req.refCode}`,
      action === 'approve' ? 'Approve pass' : 'Reject request',
    )
    if (!ok) return
    run(async () => {
      await api(`admin/pass/requests/${encodeURIComponent(req.id)}/decision`, 'POST', { action })
      notify(action === 'approve' ? 'Pass activated' : 'Request rejected')
      await refresh()
    })
  }

  const pendingCount = requests.filter((r) => r.status === 'pending').length
  const visibleRequests = useMemo(() => {
    const s = q.toLowerCase().trim()
    return requests.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false
      if (s && !`${r.name} ${r.email} ${r.refCode} ${r.plan}`.toLowerCase().includes(s)) return false
      return true
    })
  }, [requests, filter, q])

  const visibleEntitlements = useMemo(() => {
    const s = q.toLowerCase().trim()
    return entitlements.filter(
      (e) => !s || `${e.name} ${e.email} ${e.plan}`.toLowerCase().includes(s),
    )
  }, [entitlements, q])

  return (
    <div className="stack">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="pp-pill-bar">
          <button
            type="button"
            className="pill-tab"
            aria-pressed={tab === 'requests'}
            onClick={() => setTab('requests')}
          >
            Upgrade Requests <span className="opacity-70">{pendingCount} pending</span>
          </button>
          <button
            type="button"
            className="pill-tab"
            aria-pressed={tab === 'active'}
            onClick={() => setTab('active')}
          >
            Active Passes <span className="opacity-70">{entitlements.length}</span>
          </button>
        </div>
        <button type="button" className="pp-refresh-btn" onClick={refresh} disabled={busy}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <section className="surface !p-0 overflow-hidden">
        <div className="pp-table-toolbar">
          <div className="flex items-center gap-2.5 flex-wrap flex-1 min-w-[220px]">
            <div className="relative flex-1 min-w-[200px] max-w-[340px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Search students"
                placeholder="Search by student name, email or ref code"
                className="pl-9 h-9"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            {tab === 'requests' && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['pending', 'approved', 'rejected', 'all'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className="section-pill capitalize"
                    aria-pressed={filter === st}
                    onClick={() => setFilter(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            {tab === 'requests' ? `${visibleRequests.length} requests` : `${visibleEntitlements.length} active`}
          </span>
        </div>

        {error ? (
          <div className="p-6 text-sm text-destructive">{error}</div>
        ) : loading ? (
          <div className="p-10 grid place-items-center">
            <Spinner />
          </div>
        ) : tab === 'requests' ? (
          !visibleRequests.length ? (
            <div className="p-6">
              <Empty title="No upgrade requests here">
                <p className="text-xs">Student Pass Pro and Pro Max upgrade requests will appear here for approval.</p>
              </Empty>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-12">S.No.</th>
                    <th>Student</th>
                    <th>Plan</th>
                    <th>Billing</th>
                    <th>Amount</th>
                    <th>Ref Code</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRequests.map((r, i) => (
                    <tr key={r.id}>
                      <td className="text-muted-foreground tabular-nums">{i + 1}.</td>
                      <td>
                        <div className="font-semibold">{r.name || 'Student'}</div>
                        <div className="text-xs text-muted-foreground">{r.email}</div>
                        {r.note && <div className="text-[11px] text-muted-foreground mt-0.5 italic">{r.note}</div>}
                      </td>
                      <td>
                        <span className="chip bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 font-semibold">
                          <Crown size={12} /> {r.plan}
                        </span>
                      </td>
                      <td className="capitalize">{r.billing}</td>
                      <td className="tabular-nums font-semibold">₹{r.amount}</td>
                      <td>
                        <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{r.refCode}</code>
                      </td>
                      <td>
                        <span
                          className={
                            'chip capitalize text-[11px] ' +
                            (r.status === 'approved'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : r.status === 'rejected'
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-500/15 text-amber-800 dark:text-amber-300')
                          }
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(r.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        {r.status === 'pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button size="sm" className="h-8" disabled={busy} onClick={() => decide(r, 'approve')}>
                              <Check size={13} /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-destructive"
                              disabled={busy}
                              onClick={() => decide(r, 'reject')}
                            >
                              <X size={13} /> Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Decided</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : !visibleEntitlements.length ? (
          <div className="p-6">
            <Empty title="No active passes yet" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-12">S.No.</th>
                  <th>Student</th>
                  <th>Plan</th>
                  <th>Billing</th>
                  <th>Expires</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {visibleEntitlements.map((e, i) => (
                  <tr key={e.studentId}>
                    <td className="text-muted-foreground tabular-nums">{i + 1}.</td>
                    <td>
                      <div className="font-semibold">{e.name || 'Student'}</div>
                      <div className="text-xs text-muted-foreground">{e.email}</div>
                    </td>
                    <td>
                      <span className="chip bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 font-semibold">
                        <Crown size={12} /> {e.plan}
                      </span>
                    </td>
                    <td className="capitalize">{e.billing}</td>
                    <td className="text-xs tabular-nums">{new Date(e.expiresAt).toLocaleDateString('en-IN')}</td>
                    <td className="text-xs text-muted-foreground tabular-nums">
                      {new Date(e.updatedAt).toLocaleDateString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

type DoubtRow = {
  id: string
  author: string
  subject: string
  question: string
  answer: string
  created_at: string
}

export function Doubts() {
  const { api, busy, run, confirm, notify, data } = useStudio()
  const [rows, setRows] = useState<DoubtRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [subject, setSubject] = useState('All')
  const [q, setQ] = useState('')
  const [replying, setReplying] = useState<DoubtRow | null>(null)
  const [replyText, setReplyText] = useState('')
  const isSuper = data.role === 'Super Admin'

  const refresh = async () => {
    setError('')
    try {
      const res = await api<{ doubts: DoubtRow[] }>('doubts', 'GET')
      setRows(res.doubts || [])
    } catch (e) {
      setError(errorText(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [api])

  const subjects = useMemo(
    () => ['All', ...new Set(rows.map((r) => r.subject || 'General'))],
    [rows],
  )
  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim()
    return rows.filter((r) => {
      if (subject !== 'All' && (r.subject || 'General') !== subject) return false
      if (s && !`${r.author} ${r.subject} ${r.question} ${r.answer}`.toLowerCase().includes(s)) return false
      return true
    })
  }, [rows, subject, q])

  return (
    <div className="stack">
      <div className="pp-filter-row !mb-0">
        <div className="pp-filter-box flex-1 max-w-[360px]">
          <Search size={15} className="text-muted-foreground shrink-0" />
          <input
            type="search"
            aria-label="Search doubts"
            placeholder="Search doubts by keyword or author"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {subjects.map((sub) => (
            <button
              key={sub}
              type="button"
              className="section-pill"
              aria-pressed={subject === sub}
              onClick={() => setSubject(sub)}
            >
              {sub}
            </button>
          ))}
        </div>
      </div>

      <section className="pp-card-flat">
        <div className="pp-table-toolbar">
          <span className="text-xs text-muted-foreground tabular-nums">{filtered.length} doubts</span>
          <button type="button" className="pp-refresh-btn" onClick={refresh} disabled={busy}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {error ? (
          <div className="p-6 text-sm text-destructive">{error}</div>
        ) : loading ? (
          <div className="p-10 grid place-items-center">
            <Spinner />
          </div>
        ) : !filtered.length ? (
          <div className="p-6">
            <Empty title="No student doubts yet">
              <p className="text-xs">Questions posted by students in the Study Library appear here.</p>
            </Empty>
          </div>
        ) : (
          <div className="divide-y">
            {filtered.map((d) => (
              <article key={d.id} className="p-5 flex items-start gap-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                <span className="size-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 grid place-items-center shrink-0 mt-0.5">
                  <MessageSquareText size={17} />
                </span>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="pair">
                    <div className="rowline !gap-2 flex-wrap">
                      <strong className="text-[13.5px]">{d.author || 'Student'}</strong>
                      <span className="chip text-[11px]">{d.subject || 'General'}</span>
                    </div>
                    <div className="rowline !gap-2">
                      <span className="text-xs text-muted-foreground">
                        {new Date(d.created_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {isSuper && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs px-2.5"
                            onClick={() => {
                              setReplying(d)
                              setReplyText(d.answer || '')
                            }}
                          >
                            <Pencil size={12} /> Reply
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-destructive"
                            title="Delete doubt"
                            disabled={busy}
                            onClick={async () => {
                              if (await confirm('Delete this doubt?', d.question.slice(0, 120), 'Delete')) {
                                run(async () => {
                                  await api('doubts/' + encodeURIComponent(d.id), 'DELETE')
                                  setRows((prev) => prev.filter((x) => x.id !== d.id))
                                  notify('Doubt deleted')
                                })
                              }
                            }}
                          >
                            <Trash2 size={13} />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-[14px] text-foreground whitespace-pre-wrap">{d.question}</p>
                  {d.answer && (
                    <div className="rounded-xl bg-muted/50 border px-3.5 py-2 text-xs text-muted-foreground whitespace-pre-wrap">
                      <strong className="text-foreground mr-1">Answer:</strong>
                      {d.answer}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {replying && (
        <Modal
          title="Reply to student doubt"
          description={`${replying.author} · ${replying.subject}`}
          close={() => setReplying(null)}
          footer={
            <button
              type="button"
              className="pp-btn-pink !h-9 !px-4"
              disabled={busy || !replyText.trim()}
              onClick={() =>
                run(async () => {
                  await api('doubts/' + encodeURIComponent(replying.id), 'PATCH', { answer: replyText.trim() })
                  setRows((prev) =>
                    prev.map((x) => (x.id === replying.id ? { ...x, answer: replyText.trim() } : x)),
                  )
                  setReplying(null)
                  notify('Reply saved')
                })
              }
            >
              Save Reply
            </button>
          }
        >
          <p className="text-sm text-foreground bg-muted/50 rounded-xl p-3">{replying.question}</p>
          <Textarea
            rows={4}
            maxLength={2000}
            aria-label="Faculty answer"
            placeholder="Write a clear explanation for the student…"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
          />
        </Modal>
      )}
    </div>
  )
}

type StudentRow = {
  id: string
  email: string
  name: string
  phone?: string | null
  authProvider?: string
  revision?: number
  plan?: string | null
  billing?: string | null
  expiresAt?: string | null
}

export function Students() {
  const { api, busy } = useStudio()
  const [rows, setRows] = useState<StudentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [planFilter, setPlanFilter] = useState('all')

  const refresh = async () => {
    setError('')
    try {
      const res = await api<{ students: StudentRow[] }>('admin/pass/students', 'GET')
      setRows(res.students || [])
    } catch (e) {
      setError(errorText(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [api])

  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim()
    return rows.filter((r) => {
      const plan = (r.plan || 'free').toLowerCase()
      if (planFilter !== 'all' && plan !== planFilter) return false
      if (s && !`${r.name} ${r.email} ${r.phone || ''} ${r.authProvider || ''}`.toLowerCase().includes(s)) return false
      return true
    })
  }, [rows, q, planFilter])

  return (
    <div className="stack">
      <div className="pp-filter-row !mb-0">
        <div className="pp-filter-box flex-1 max-w-[340px]">
          <Search size={15} className="text-muted-foreground shrink-0" />
          <input
            type="search"
            aria-label="Search students"
            placeholder="Search by Name, Email or Phone"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="pp-filter-box w-auto min-w-[170px]">
          <select aria-label="Filter by pass plan" value={planFilter} onChange={(e) => setPlanFilter(e.target.value)}>
            <option value="all">All Plans</option>
            <option value="free">Free</option>
            <option value="pro">Pass Pro</option>
            <option value="max">Pass Pro Max</option>
          </select>
        </div>
      </div>

      <section className="pp-card-flat">
        <div className="pp-table-toolbar">
          <div className="rowline !gap-2 text-xs text-muted-foreground tabular-nums">
            <Users size={15} />
            <span>
              {filtered.length ? `1 – ${filtered.length} of ${filtered.length} students` : '0 students'}
            </span>
          </div>
          <button type="button" className="pp-refresh-btn" onClick={refresh} disabled={busy}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
        {error ? (
          <div className="p-6 text-sm text-destructive">{error}</div>
        ) : loading ? (
          <div className="p-10 grid place-items-center">
            <Spinner />
          </div>
        ) : !filtered.length ? (
          <div className="p-6">
            <Empty title="No registered students found" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-12">S.No.</th>
                  <th className="min-w-[170px]">Name</th>
                  <th>Contact</th>
                  <th className="min-w-[180px]">Email</th>
                  <th>Auth</th>
                  <th>Pass Plan</th>
                  <th>Expires</th>
                  <th>Sync Rev</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, i) => {
                  const plan = (s.plan || 'free').toLowerCase()
                  return (
                    <tr key={s.id}>
                      <td className="text-muted-foreground tabular-nums">{i + 1}.</td>
                      <td className="font-semibold text-foreground">{s.name || 'Student'}</td>
                      <td className="tabular-nums text-xs">{s.phone || '—'}</td>
                      <td className="text-xs">{s.email}</td>
                      <td>
                        <span className="chip text-[11px] capitalize">{s.authProvider || 'password'}</span>
                      </td>
                      <td>
                        <span
                          className={
                            'chip text-[11px] uppercase ' +
                            (plan === 'free'
                              ? ''
                              : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold')
                          }
                        >
                          {plan}
                        </span>
                      </td>
                      <td className="text-xs tabular-nums">
                        {s.expiresAt ? new Date(s.expiresAt).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td className="tabular-nums text-xs text-muted-foreground">{s.revision ?? 0}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
