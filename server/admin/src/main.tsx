import { createRoot } from 'react-dom/client'
import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Search,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Monitor,
  Newspaper,
  PanelsTopLeft,
  Globe,
  RefreshCw,
  ShieldCheck,
  Sun,
  TriangleAlert,
  X,
  ArrowRight,
  CalendarDays,
  UploadCloud,
  Activity,
  Crown,
  MessageSquareText,
  HelpCircle,
  Users,
} from 'lucide-react'
import {
  Context,
  Modal,
  Brand,
  Artwork,
  Button,
  Field,
  Input,
  LinkRow,
  Empty,
  Spinner,
  type Page,
  useStudio,
} from './ui'
import { client, errorText, load, scheduled, count, type AdminAuthConfig, type Data, type Api } from './api'
import { Library, Rules, Reports, Exams } from './Manage'
import { Cohorts } from './Cohorts'
import { Materials } from './Materials'
import { Create } from './Create'
import { BulkUpload } from './BulkUpload'
import { ImportJobs, PassRequests, Doubts, Students } from './Operations'
import { Website } from './Website'
import { Builder } from './Builder'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './components/ui/dialog'
const nav = {
  overview: ['Overview', LayoutDashboard],
  cohorts: ['Programs & Cohorts', Layers],
  exams: ['Exam Categories', GraduationCap],
  library: ['Test Library', BookOpen],
  create: ['Create Test', FilePlus2],
  bulk: ['Bulk Upload', UploadCloud],
  jobs: ['Import Jobs', Activity],
  materials: ['Batches & PDFs', FileText],
  students: ['Students', Users],
  layout: ['App Builder', PanelsTopLeft],
  website: ['Website Editor', Globe],
  passes: ['Pass Requests', Crown],
  doubts: ['Student Doubts', MessageSquareText],
  rules: ['Proctoring', ShieldCheck],
  reports: ['Reports & News', Newspaper],
} as const
function pagesFor(role: Data['role']): Page[] {
  if (role === 'Faculty') return ['materials']
  if (role === 'Reviewer') return ['reports']
  return Object.keys(nav) as Page[]
}
function useTheme() {
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem('softprep_admin_theme') || 'system'
    } catch {
      return 'system'
    }
  })
  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)')
    const apply = () =>
      document.documentElement.classList.toggle(
        'dark',
        mode === 'dark' || (mode === 'system' && query.matches),
      )
    apply()
    try {
      localStorage.setItem('softprep_admin_theme', mode)
    } catch {}
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [mode])
  return (
    <div className="well flex items-center p-1">
      {[Monitor, Sun, Moon].map((Icon, i) => {
        const name = ['system', 'light', 'dark'][i]
        return (
          <button
            key={name}
            title={name + ' theme'}
            aria-label={name + ' theme'}
            aria-pressed={mode === name}
            onClick={() => setMode(name)}
            className="h-8 w-10 grid place-items-center text-muted-foreground rounded-lg aria-pressed:bg-background aria-pressed:shadow aria-pressed:text-foreground"
          >
            <Icon size={16} />
          </button>
        )
      })}
    </div>
  )
}
declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize(opts: { client_id: string; callback: (resp: { credential?: string }) => void }): void
          renderButton(el: HTMLElement, opts: Record<string, unknown>): void
        }
      }
    }
  }
}
function loadGoogleGsi(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(Error('Google Sign-In failed to load.')), { once: true })
      return
    }
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.defer = true
    s.onload = () => resolve()
    s.onerror = () => reject(Error('Google Sign-In failed to load.'))
    document.head.appendChild(s)
  })
}
type Session = { api: Api; initial: Data; token?: string }
function Login({ start }: { start: (s: Session) => void }) {
  const [show, setShow] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(''),
    [cfg, setCfg] = useState<AdminAuthConfig | null>(null),
    [showPin, setShowPin] = useState(false)
  const gsiRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    fetch('/api/admin/auth-config', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: AdminAuthConfig | null) => {
        if (typeof d?.pinEnabled !== 'boolean') throw Error('Unavailable')
        if (active) setCfg(d)
      })
      .catch(() => {
        if (active) setError('Could not load sign-in options. Check your connection and reload.')
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!cfg?.googleEnabled || !cfg.googleClientId || !gsiRef.current) return
    let active = true
    loadGoogleGsi()
      .then(() => {
        if (!active || !window.google?.accounts?.id || !gsiRef.current) return
        window.google.accounts.id.initialize({
          client_id: cfg.googleClientId!,
          callback: async (resp) => {
            if (!resp?.credential) return
            setLoading(true)
            setError('')
            try {
              const res = await fetch('/api/admin/google-login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ idToken: resp.credential }),
              })
              const body = await res.json().catch(() => null)
              if (!res.ok || !body?.token) throw Error(body?.error || 'Google login failed.')
              const api = client({ token: body.token, email: body.email, name: body.name })
              const initial = await load(api, body.role, { adminEmail: body.email, adminName: body.name })
              start({ api, initial, token: body.token })
            } catch (e) {
              setError(errorText(e))
              setLoading(false)
            }
          },
        })
        gsiRef.current.innerHTML = ''
        window.google.accounts.id.renderButton(gsiRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'signin_with',
          width: 320,
        })
      })
      .catch((e) => {
        if (active) setError(errorText(e))
      })
    return () => { active = false }
  }, [cfg, start])

  const pinAllowed = cfg?.pinEnabled === true
  const googleOnly = Boolean(cfg?.googleOnly)
  const googleEnabled = Boolean(cfg?.googleEnabled)

  return (
    <main className="min-h-dvh p-5 grid place-items-center">
      <section className="surface w-full max-w-[946px] grid md:grid-cols-[1.1fr_1fr] !rounded-[32px] !p-3">
        <div className="ink min-h-[532px] hidden md:flex flex-col justify-between p-9">
          <div className="rowline text-lg font-semibold">
            <img className="invert rounded-xl" width="34" src="/paperone.png" alt="" />
            PaperOne
          </div>
          <div className="absolute inset-x-0 -top-2 bottom-0 scale-90 [&_.sheet-art]:right-[25%]">
            <Artwork />
          </div>
          <div className="relative">
            <div className="text-xs font-semibold tracking-widest text-white/70 mb-3">ADMIN WORKSPACE</div>
            <div className="tracking-tight text-3xl font-semibold">
              Set the paper.
              <br />
              Shape the student app.
            </div>
          </div>
        </div>
        <div className="stack !gap-6 px-3 py-9 sm:px-10 self-center">
          <Brand />
          <div>
            <h1 className="mb-2">Sign in to PaperAdmin</h1>
            <p>
              {!cfg ? (error ? '' : 'Checking sign-in options…') : googleOnly
                ? 'Use your authorized Google account.'
                : googleEnabled ? 'Use your Google account or admin password.'
                : 'Use your admin password to manage PaperOne.'}
            </p>
          </div>
          {googleEnabled && (
            <div className="space-y-3">
              <div ref={gsiRef} className="min-h-[44px] flex items-center" />
              {loading && !showPin && <p className="rowline text-xs"><Spinner /> Verifying Google account…</p>}
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          {!cfg && error && <Button variant="outline" onClick={() => location.reload()}>Retry</Button>}
          {pinAllowed && googleEnabled && !showPin && (
            <button
              type="button"
              onClick={() => setShowPin(true)}
              className="text-xs text-muted-foreground underline underline-offset-2 text-left"
            >
              Use admin password
            </button>
          )}

          {pinAllowed && (!googleEnabled || showPin) && (
            <form
              className="stack !gap-4"
              onSubmit={async (e) => {
                e.preventDefault()
                if (loading) return
                const api = client(String(new FormData(e.currentTarget).get('password')).trim())
                setLoading(true)
                setError('')
                try {
                  const { role } = await api<{ role: Data['role'] }>('admin/check', 'POST', {})
                  start({ api, initial: await load(api, role) })
                } catch (e) {
                  setError(errorText(e))
                  setLoading(false)
                }
              }}
            >
              <Field label="Admin password">
                <span className="relative block">
                  <Input
                    id="adm-pin"
                    name="password"
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    className="pr-12"
                    placeholder="Enter your password"
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    type="button"
                    className="absolute top-0.5 right-1"
                    aria-label={show ? 'Hide password' : 'Show password'}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff /> : <Eye />}
                  </Button>
                </span>
              </Field>
              <Button id="unlock" disabled={loading}>
                {loading ? (
                  <Spinner />
                ) : (
                  <>
                    Sign in <ArrowRight />
                  </>
                )}
              </Button>
            </form>
          )}

          <a className="rowline justify-center text-xs text-muted-foreground" href="/">
            Open student app <ArrowUpRight size={14} />
          </a>
        </div>
      </section>
    </main>
  )
}
function Overview() {
  const { data, go, api, activeCohort } = useStudio()
  const [pendingPasses, setPendingPasses] = useState<number | null>(null)
  const [activeJobs, setActiveJobs] = useState<number | null>(null)
  useEffect(() => {
    if (data.role !== 'Super Admin') return
    api<{ requests: Array<{ status: string }> }>('admin/pass/requests', 'GET')
      .then((r) => setPendingPasses((r.requests || []).filter((x) => x.status === 'pending').length))
      .catch(() => setPendingPasses(null))
    api<{ jobs: Array<{ status: string }> }>('admin/import/jobs?limit=30', 'GET')
      .then((r) =>
        setActiveJobs((r.jobs || []).filter((x) => x.status === 'processing' || x.status === 'queued').length),
      )
      .catch(() => setActiveJobs(null))
  }, [api, data.role])

  const cohortInfo = data.taxonomy.find((t) => t.id === activeCohort)
  const scopedTests = activeCohort ? data.tests.filter((t) => t.exam === activeCohort) : data.tests
  const upcoming = scopedTests.filter(scheduled)
  const published = scopedTests.length - upcoming.length
  const totalQs = scopedTests.reduce((sum, t) => sum + count(t), 0)
  const proTests = scopedTests.filter((t) => t.isPro).length
  const scopedFlags = activeCohort
    ? data.flags.filter((f) => scopedTests.some((t) => t.title.toLowerCase() === f.test.toLowerCase()))
    : data.flags

  const cohortBreakdown = data.taxonomy
    .map((ex) => ({
      id: ex.id,
      short: ex.short,
      tests: data.tests.filter((t) => t.exam === ex.id).length,
      qs: data.tests.filter((t) => t.exam === ex.id).reduce((s, t) => s + count(t), 0),
    }))
    .sort((a, b) => b.tests - a.tests)
  const maxCohortTests = Math.max(1, ...cohortBreakdown.map((c) => c.tests))

  const typeCounts = (['full', 'sectional', 'live', 'pyq'] as const).map((cat) => ({
    cat,
    label: cat === 'full' ? 'Full mocks' : cat === 'sectional' ? 'Sectional' : cat === 'live' ? 'Live' : 'PYQs',
    n: scopedTests.filter((t) => t.cat === cat).length,
  }))

  return (
    <div className="stack !gap-6">
      <div className="pair">
        <div className="rowline !gap-3 flex-wrap">
          <h1>{cohortInfo ? `${cohortInfo.short} Dashboard` : 'Dashboard Overview'}</h1>
          {cohortInfo && <span className="chip text-xs bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">{cohortInfo.name}</span>}
        </div>
        <p className="rowline text-xs">
          <CalendarDays size={15} />
          {new Intl.DateTimeFormat('en-IN', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }).format(new Date())}
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {(
          [
            ['Published tests', published, BookOpen, 'library', 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300', 1],
            ['Total questions', totalQs, HelpCircle, 'library', 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300', 0],
            ['Scheduled tests', upcoming.length, CalendarDays, 'library', 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300', 2],
            ['Flagged attempts', scopedFlags.length, TriangleAlert, 'reports', 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300', 0],
          ] as const
        ).map(([title, n, Icon, id, tint, filt]) => (
          <button
            key={title}
            onClick={() => go(id, filt)}
            className="surface metric rowline !gap-3.5 !p-4 sm:!p-5 text-left hover:-translate-y-0.5 hover:border-indigo-300 transition-all"
          >
            <span className={'size-11 rounded-xl grid place-items-center shrink-0 ' + tint}>
              <Icon size={20} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
                {title}
              </span>
              <b className="text-[26px] tracking-tight tabular-nums">{n}</b>
            </span>
            <ArrowUpRight size={15} className="text-muted-foreground shrink-0" />
          </button>
        ))}
      </div>

      {/* Live Alerts Row (Pending Pass Requests / Active OCR Jobs / Storage Status) */}
      {(pendingPasses || activeJobs || data.storagePending) ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {pendingPasses !== null && pendingPasses > 0 && (
            <button
              onClick={() => go('passes')}
              className="surface !p-3.5 rowline justify-between border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 text-left"
            >
              <span className="rowline !gap-2.5 text-sm font-medium text-amber-900 dark:text-amber-200">
                <Crown size={16} /> {pendingPasses} pending Pass upgrade request{pendingPasses === 1 ? '' : 's'}
              </span>
              <ChevronRight size={15} />
            </button>
          )}
          {activeJobs !== null && activeJobs > 0 && (
            <button
              onClick={() => go('jobs')}
              className="surface !p-3.5 rowline justify-between border-indigo-300 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/25 text-left"
            >
              <span className="rowline !gap-2.5 text-sm font-medium text-indigo-900 dark:text-indigo-200">
                <Activity size={16} /> {activeJobs} active OCR import job{activeJobs === 1 ? '' : 's'}
              </span>
              <ChevronRight size={15} />
            </button>
          )}
          {data.storagePending && (
            <div className="surface !p-3.5 text-xs font-medium text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/25">
              Google Drive authorization pending — image uploads paused.
            </div>
          )}
        </div>
      ) : null}

      {/* Hero + Quick Actions */}
      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <div className="ink flex flex-col justify-center items-start gap-4 px-6 py-9 sm:p-9">
          <div className="dashboard-art [&_.sheet-art]:w-44">
            <Artwork />
          </div>
          <div className="text-[11px] font-semibold tracking-[.16em] text-indigo-200">TEST ENGINE</div>
          <h2 className="text-3xl leading-tight">
            {cohortInfo ? `Launch a ${cohortInfo.short} test` : 'Create & Bulk Upload Tests'}
          </h2>
          <p className="text-indigo-100/80 max-w-[58%] sm:max-w-[55%]">
            Use the dedicated Excel + ZIP uploader with live image matching, or craft papers step-by-step in Test Studio.
          </p>
          <div className="rowline !gap-2.5 mt-2 flex-wrap">
            <button type="button" className="pp-btn-pink" onClick={() => go('bulk')}>
              <UploadCloud size={16} /> Bulk Upload (Excel / ZIP)
            </button>
            <Button
              variant="outline"
              className="rounded-full border-white/25 bg-white/10 text-white hover:bg-white/20"
              onClick={() => go('create')}
            >
              <FilePlus2 size={15} /> Open Test Studio
            </Button>
          </div>
        </div>
        <section className="surface !p-4 sm:!p-5">
          <h2 className="mb-2 px-2">Quick actions</h2>
          <LinkRow
            title="Bulk Upload Excel & ZIP"
            page="bulk"
            icon={<UploadCloud size={18} className="text-[var(--pp-pink)]" />}
            sub="Templates, image matcher & Smart OCR"
          />
          <LinkRow
            title="Pass Requests"
            page="passes"
            icon={<Crown size={18} className="text-amber-500" />}
            sub="Approve student Pass Pro upgrades"
          />
          <LinkRow
            title="Batches & PDFs"
            page="materials"
            icon={<FileText size={18} className="text-indigo-500" />}
            sub="Notes & paid batch access"
          />
          <LinkRow
            title="Edit student website"
            page="website"
            icon={<Globe size={18} className="text-emerald-600" />}
            sub="Homepage, languages & live preview"
          />
          <LinkRow
            title="Customize the app"
            page="layout"
            icon={<PanelsTopLeft size={18} className="text-slate-600 dark:text-slate-300" />}
            sub="Edit sections, cards & tabs"
          />
        </section>
      </div>

      {/* Analytics Row */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface stack !gap-4">
          <div className="pair">
            <h2>Tests by program / cohort</h2>
            <Button variant="ghost" size="sm" onClick={() => go('cohorts')}>
              All cohorts <ArrowRight size={14} />
            </Button>
          </div>
          <div className="space-y-3">
            {cohortBreakdown.slice(0, 6).map((c) => (
              <div key={c.id} className="space-y-1">
                <div className="pair text-xs">
                  <span className="font-semibold">{c.short}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {c.tests} tests · {c.qs} Qs
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.max(c.tests ? 6 : 0, Math.round((c.tests / maxCohortTests) * 100))}%`,
                      background: 'var(--pp-indigo)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="surface stack !gap-4">
          <div className="pair">
            <h2>Catalog mix</h2>
            <span className="chip text-[11px] tabular-nums">{scopedTests.length} total tests</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {typeCounts.map((tc) => (
              <div key={tc.cat} className="rounded-xl border bg-slate-50/70 dark:bg-slate-900/40 p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {tc.label}
                </div>
                <div className="text-2xl font-bold tabular-nums mt-0.5">{tc.n}</div>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t flex items-center justify-between text-xs">
            <span>
              Free tests: <strong className="tabular-nums">{scopedTests.length - proTests}</strong>
            </span>
            <span>
              Pass Pro tests: <strong className="tabular-nums text-[var(--pp-pink)]">{proTests}</strong>
            </span>
          </div>
        </section>
      </div>

      {/* Recent Tests Table (Pen & Pencil Style) */}
      <section className="surface !p-0 overflow-hidden">
        <div className="pp-table-toolbar">
          <h2 className="px-1">Recent tests</h2>
          <Button variant="ghost" size="sm" onClick={() => go('library')}>
            View full library <ArrowRight size={14} />
          </Button>
        </div>
        {scopedTests.length ? (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-12">S.No.</th>
                  <th>Name</th>
                  <th>Program</th>
                  <th>Qs</th>
                  <th>Status</th>
                  <th className="text-right w-14">Open</th>
                </tr>
              </thead>
              <tbody>
                {scopedTests.slice(0, 6).map((t, i) => (
                  <tr
                    key={t.id}
                    className="cursor-pointer"
                    onClick={() => go('library', 0, t.title)}
                  >
                    <td className="text-muted-foreground tabular-nums">{i + 1}.</td>
                    <td>
                      <div className="font-semibold">{t.title}</div>
                      {t.categorySection && <div className="text-xs text-muted-foreground">{t.categorySection}</div>}
                    </td>
                    <td>
                      <span className="chip uppercase text-[11px]">{t.exam}</span>
                    </td>
                    <td className="tabular-nums">{count(t)}</td>
                    <td>
                      <span
                        className={
                          'chip text-[11px] ' +
                          (scheduled(t)
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300')
                        }
                      >
                        {scheduled(t) ? 'Scheduled' : 'Published'}
                      </span>
                    </td>
                    <td className="text-right">
                      <ChevronRight size={15} className="inline text-muted-foreground" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6">
            <Empty title="Your library is ready">
              <p className="text-xs">Published and scheduled tests will appear here.</p>
            </Empty>
          </div>
        )}
      </section>
    </div>
  )
}
function QuickSearch({ close }: { close: () => void }) {
  const { data, go } = useStudio()
  const [q, type] = useState('')
  const text = q.toLowerCase().trim()
  const links = pagesFor(data.role).filter((id) => nav[id][0].toLowerCase().includes(text))
  const matches =
    data.role !== 'Super Admin'
      ? []
      : data.tests
          .filter((p) => [p.title, p.exam, p.seriesTitle].join(' ').toLowerCase().includes(text))
          .slice(0, 8)
  return (
    <Modal title="Find a page or test" description="Search by exam, title or workspace." close={close}>
      <Input
        type="search"
        aria-label="Search PaperAdmin"
        autoFocus
        value={q}
        onChange={(e) => type(e.target.value)}
        placeholder="Search PaperAdmin"
      />
      <div className="max-h-[44vh] overflow-y-auto">
        {links.map((id) => {
          const [name, Icon] = nav[id]
          return (
            <button
              className="side-link"
              key={id}
              onClick={() => {
                close()
                go(id)
              }}
            >
              <Icon size={17} />
              {name}
            </button>
          )
        })}
        {!!matches.length && <div className="eyebrow px-3 mt-3">Tests</div>}
        {matches.map((t) => (
          <button
            key={t.id}
            className="side-link text-left"
            onClick={() => {
              close()
              go('library', 0, t.title)
            }}
          >
            <span className="chip uppercase">{t.exam}</span>
            <span>{t.title}</span>
          </button>
        ))}
        {!matches.length && !links.length && <p className="text-center p-4">No matches found</p>}
      </div>
    </Modal>
  )
}
type Confirmation = { title: string; detail: string; action: string; resolve: (answer: boolean) => void }
function Workspace({ session: { api, initial }, logout }: { session: Session; logout: () => void }) {
  const theme = useTheme()
  const [data, setData] = useState(initial),
    [page, setPage] = useState<Page>(initial.role==='Super Admin'&&new URLSearchParams(location.search).has('edit')?'website':pagesFor(initial.role)[0]),
    [activeCohort, setActiveCohort] = useState(() => {
      try {
        const saved = localStorage.getItem('paperadmin.activeCohort') || ''
        return initial.taxonomy.some((t) => t.id === saved) ? saved : ''
      } catch {
        return ''
      }
    }),
    [mobile, menu] = useState(false),
    [desktopSidebar, setDesktopSidebar] = useState(true),
    [message, notify] = useState(''),
    [busy, setBusy] = useState(false),
    [question, ask] = useState<Confirmation | null>(null)
  const setCohort = (id: string) => {
    const valid = id && data.taxonomy.some((t) => t.id === id) ? id : ''
    setActiveCohort(valid)
    try {
      if (valid) localStorage.setItem('paperadmin.activeCohort', valid)
      else localStorage.removeItem('paperadmin.activeCohort')
    } catch {}
  }
  const activeExam = data.taxonomy.find((t) => t.id === activeCohort)
  const [initialFilter, setFilter] = useState(0),
    [initialQuery, setQuery] = useState('')
  const [finder, find] = useState(false)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    application: true,
    tests: true,
    content: false,
    users: true,
    settings: false,
  })
  const toggleGroup = (k: string) => setOpenGroups((g) => ({ ...g, [k]: !g[k] }))
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'k' &&
        (e.metaKey || e.ctrlKey) &&
        !document.querySelector('[role=dialog]') &&
        !locked.current
      ) {
        e.preventDefault()
        find(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const locked = useRef(false)
  const run = useCallback(async (fn: () => Promise<void>) => {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      notify(errorText(e))
    } finally {
      locked.current = false
      setBusy(false)
    }
  }, [])
  const confirm = (title: string, detail: string, action: string) =>
    new Promise<boolean>((resolve) => ask({ title, detail, action, resolve }))
  function answer(value: boolean) {
    question?.resolve(value)
    ask(null)
  }
  const patch = (fields: Partial<Data>) => setData((old) => ({ ...old, ...fields }))
  const go = (id: Page, filter = 0, query = '') => {
    if (!pagesFor(data.role).includes(id)) return
    if (busy) return
    setFilter(filter)
    setQuery(query)
    menu(false)
    if(page==='website'&&id!=='website')history.replaceState(null,'','/admin')
    setPage(id)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => notify(''), 5200)
      return () => clearTimeout(t)
    }
  }, [message])
  const rolePages = pagesFor(data.role)
  const appIds: Page[] = (['overview', 'cohorts', 'exams', 'materials'] as Page[]).filter((id) => rolePages.includes(id))
  const testIds: Page[] = (['library', 'create', 'bulk', 'jobs'] as Page[]).filter((id) => rolePages.includes(id))
  const userIds: Page[] = (['students', 'passes'] as Page[]).filter((id) => rolePages.includes(id))
  const contentIds: Page[] = (['doubts', 'layout', 'website'] as Page[]).filter((id) =>
    rolePages.includes(id),
  )
  const settingsIds: Page[] = (['rules', 'reports'] as Page[]).filter((id) => rolePages.includes(id))
  const renderNavBtn = (id: Page) => {
    const [name, Icon] = nav[id]
    return (
      <button
        key={id}
        className="side-link my-0.5"
        aria-current={page === id ? 'page' : undefined}
        onClick={() => go(id)}
      >
        <Icon size={17} />
        <span className="truncate">{name}</span>
        {id === 'bulk' && (
          <span className="ml-auto text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded bg-[var(--pp-pink)] text-white">
            ZIP
          </span>
        )}
      </button>
    )
  }
  const renderGroup = (key: string, label: string, ids: Page[], forceOpen = false) => {
    if (!ids.length) return null
    const expanded = forceOpen || openGroups[key] || ids.includes(page) || ids.length === 1
    return (
      <div>
        <button
          type="button"
          onClick={() => toggleGroup(key)}
          className="w-full flex items-center justify-between px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[.12em] text-slate-400 hover:text-white transition-colors"
        >
          <span>{label}</span>
          <ChevronDown
            size={13}
            className={'transition-transform ' + (expanded ? 'rotate-0' : '-rotate-90')}
          />
        </button>
        {expanded && <div className="mt-0.5 space-y-0.5">{ids.map(renderNavBtn)}</div>}
      </div>
    )
  }
  const links = (
    <>
      <div className="px-2">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <Brand />
          <button
            type="button"
            title="Sign out"
            aria-label="Sign out"
            disabled={busy}
            onClick={logout}
            className="size-8 rounded-lg hover:bg-white/10 grid place-items-center text-slate-400 hover:text-white transition-colors"
          >
            <LogOut size={16} />
          </button>
        </div>
        {/* Exact Pen & Pencil centered circular avatar profile */}
        <div className="pp-sidebar-profile">
          <span className="pp-avatar-lg">
            {(data.adminName || data.role).split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
          </span>
          <div className="text-[14.5px] font-semibold text-white truncate max-w-full">
            {data.adminName || data.role}
          </div>
          <div className="text-[12px] text-slate-400 truncate max-w-full mt-0.5">
            {data.adminEmail || `${data.role} · PaperOne`}
          </div>
        </div>
        {data.role !== 'Faculty' && (
          <div className="pb-2">
            <select
              aria-label="Active cohort"
              value={activeCohort}
              onChange={(e) => {
                setCohort(e.target.value)
                menu(false)
              }}
              className="!h-9 !rounded-lg !bg-slate-800/80 !border-slate-700 !text-white !text-[12.5px] !px-2.5 font-medium [&>option]:text-black"
            >
              <option value="">All Programs ({data.taxonomy.length})</option>
              {data.taxonomy.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.short} — {ex.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <nav className="mt-3 flex-1 space-y-3">
        {renderGroup('application', 'Application', appIds, true)}
        {renderGroup('users', 'Users', userIds)}
        {renderGroup('tests', 'Test Engine', testIds, true)}
        {renderGroup('content', 'Engagement & Studio', contentIds)}
        {renderGroup('settings', 'Configuration', settingsIds)}
      </nav>
      <div className="pt-5 border-t border-white/10 mt-4">
        <a href="/" target="_blank" rel="noreferrer" className="side-link">
          <Compass size={17} />
          Student app <ArrowUpRight size={14} className="ml-auto" />
        </a>
        <button className="side-link" disabled={busy} onClick={logout}>
          <LogOut size={17} />
          Sign out
        </button>
      </div>
    </>
  )
  const pageTitle =
    page === 'create' && initialQuery
      ? initialQuery.startsWith('clone:')
        ? 'Clone Test'
        : initialQuery.startsWith('qs:')
          ? 'Manage Questions'
          : 'Edit Test'
      : page === 'bulk'
        ? 'Bulk Upload (Excel & ZIP)'
        : nav[page][0]
  return (
    <Context.Provider value={{ api, data, patch, go, activeCohort, setCohort, notify, confirm, run, busy }}>
      <aside className="sidebar" data-collapsed={!desktopSidebar ? 'true' : undefined} inert={page==='website'}>{links}</aside>
      <Dialog open={mobile} onOpenChange={menu}>
        <DialogContent
          className="inset-y-0 left-0 translate-x-0 translate-y-0 flex flex-col max-w-[290px] rounded-none overflow-auto p-4 pt-7 border-0"
          style={{ background: 'var(--sidebar-bg)', color: 'var(--sidebar-fg)' }}
        >
          <DialogTitle className="sr-only">Navigation</DialogTitle>
          <DialogDescription className="sr-only">Choose a workspace</DialogDescription>
          <div className="sidebar !flex !static !w-auto !h-auto !p-0 !shadow-none !bg-transparent">{links}</div>
        </DialogContent>
      </Dialog>
      <div className="admin-shell" data-sidebar-open={desktopSidebar ? 'true' : 'false'}>
        <header className="admin-topbar" inert={page==='website'}>
          <div className="rowline">
            <Button
              className="lg:hidden"
              size="icon"
              variant="ghost"
              aria-label="Open navigation"
              onClick={() => menu(true)}
            >
              <Menu />
            </Button>
            <Button
              className="hidden lg:inline-flex"
              size="icon"
              variant="ghost"
              aria-label="Toggle sidebar"
              onClick={() => setDesktopSidebar((v) => !v)}
            >
              <Menu />
            </Button>
            <b className="font-bold text-[18px] tracking-tight truncate">{pageTitle}</b>
          </div>
          <div className="rowline !gap-1.5 sm:!gap-2.5">
            <Button
              variant="outline"
              data-topbar-btn="true"
              className="hidden md:flex text-muted-foreground font-medium rounded-full h-9"
              aria-label="Find a page or test"
              disabled={busy}
              onClick={() => find(true)}
            >
              <Search size={15} />
              Search <kbd className="well px-1.5 text-[11px]">⌘K</kbd>
            </Button>
            <button
              type="button"
              disabled={busy}
              className="pp-refresh-btn"
              title="Refresh overview and catalog"
              aria-label="Refresh catalog"
              onClick={() =>
                run(async () => {
                  setData(await load(api, data.role))
                  notify('Catalog refreshed')
                })
              }
            >
              {busy ? <Spinner /> : <RefreshCw size={14} />}
              <span className="hidden sm:inline">Refresh</span>
            </button>
            {theme}
          </div>
        </header>
        <main className="max-w-[1480px] mx-auto p-4 md:p-6 xl:p-7 pb-28">
          {/* Pen & Pencil style Breadcrumb Bar */}
          {page !== 'overview' && page !== 'website' && (
            <nav className="breadcrumb-bar" aria-label="Breadcrumb">
              <button type="button" onClick={() => go('overview')}>
                Dashboard
              </button>
              <ChevronRight size={13} />
              {activeExam && (
                <>
                  <button type="button" onClick={() => go('cohorts')}>
                    {activeExam.short}
                  </button>
                  <ChevronRight size={13} />
                </>
              )}
              {(page === 'create' || page === 'bulk') && (
                <>
                  <button type="button" onClick={() => go('library')}>
                    Test Library
                  </button>
                  <ChevronRight size={13} />
                </>
              )}
              <span className="crumb-active">{pageTitle}</span>
            </nav>
          )}
          {page === 'overview' ? (
            <Overview />
          ) : page === 'cohorts' ? (
            <Cohorts />
          ) : page === 'create' ? (
            <Create key={initialQuery + ':' + activeCohort} testId={initialQuery} />
          ) : page === 'bulk' ? (
            <BulkUpload key={initialQuery + ':' + activeCohort} targetTestId={initialQuery} />
          ) : page === 'jobs' ? (
            <ImportJobs />
          ) : page === 'library' ? (
            <Library
              key={initialFilter + initialQuery + ':' + activeCohort}
              initialFilter={initialFilter}
              initialQuery={initialQuery}
            />
          ) : page === 'students' ? (
            <Students />
          ) : page === 'passes' ? (
            <PassRequests />
          ) : page === 'doubts' ? (
            <Doubts />
          ) : page === 'website' ? (
            <Website />
          ) : page === 'layout' ? (
            <Builder />
          ) : page === 'materials' ? (
            <Materials />
          ) : page === 'rules' ? (
            <Rules />
          ) : page === 'reports' ? (
            <Reports />
          ) : (
            <Exams />
          )}
        </main>
      </div>
      {finder && <QuickSearch close={() => find(false)} />}
      {question && (
        <Modal
          title={question.title}
          description={question.detail}
          close={() => answer(false)}
          footer={
            <>
              <Button variant="outline" onClick={() => answer(false)}>
                Cancel
              </Button>
              <Button onClick={() => answer(true)}>{question.action}</Button>
            </>
          }
        />
      )}
      {message && (
        <div
          role="status"
          className="fixed max-w-[92vw] z-[80] bottom-6 left-1/2 -translate-x-1/2 bg-foreground text-background p-3 pl-5 shadow-xl rounded-2xl rowline"
        >
          <span>{message}</span>
          <button aria-label="Dismiss" onClick={() => notify('')}>
            <X size={16} />
          </button>
        </div>
      )}
    </Context.Provider>
  )
}
function App() {
  const [session, start] = useState<Session | null>(null)
  const signOut = () => {
    if (session?.token) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + session.token },
      }).catch(() => {})
    }
    start(null)
  }
  return session ? <Workspace session={session} logout={signOut} /> : <Login start={start} />
}
createRoot(document.getElementById('root')!).render(<App />)
