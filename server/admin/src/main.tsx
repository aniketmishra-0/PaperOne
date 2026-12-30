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
import { Website } from './Website'
import { Builder } from './Builder'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './components/ui/dialog'
const nav = {
  overview: ['Overview', LayoutDashboard],
  cohorts: ['Programs / Cohorts', Layers],
  create: ['Create test', FilePlus2],
  library: ['Test library', BookOpen],
  materials: ['Batch PDFs', FileText],
  layout: ['App builder', PanelsTopLeft],
  website: ['Website editor', Globe],
  exams: ['Exam categories', GraduationCap],
  rules: ['Proctoring', ShieldCheck],
  reports: ['Reports & news', Newspaper],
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
        if (active) setCfg(d || { googleEnabled: false, googleClientId: null, googleOnly: false, pinEnabled: true })
      })
      .catch(() => {
        if (active) setCfg({ googleEnabled: false, googleClientId: null, googleOnly: false, pinEnabled: true })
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

  const pinAllowed = cfg ? cfg.pinEnabled : true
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
            <h1 className="mb-2">{googleOnly ? 'Admin Sign in' : 'Welcome back'}</h1>
            <p>
              {googleOnly
                ? 'Sign in using your authorized Google Gmail account.'
                : 'Sign in with Google Gmail to manage PaperOne.'}
            </p>
          </div>

          {googleEnabled ? (
            <div className="space-y-3">
              <div ref={gsiRef} className="min-h-[44px] flex items-center" />
              {loading && (
                <p className="rowline text-xs">
                  <Spinner /> Verifying Google account…
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
              <strong className="text-foreground block mb-1">Google-only admin login ready</strong>
              Add <code>GOOGLE_AUTH_CLIENT_ID</code> and <code>ADMIN_GOOGLE_EMAILS</code> in Space settings to switch PaperAdmin to Google-only sign-in. Until then, your admin password remains active so you are never locked out.
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          {pinAllowed && googleEnabled && !showPin && (
            <button
              type="button"
              onClick={() => setShowPin(true)}
              className="text-xs text-muted-foreground underline underline-offset-2 text-left"
            >
              Use temporary admin password fallback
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
  const { data, go, activeCohort } = useStudio()
  const cohortInfo = data.taxonomy.find((t) => t.id === activeCohort)
  const scopedTests = activeCohort ? data.tests.filter((t) => t.exam === activeCohort) : data.tests
  const upcoming = scopedTests.filter(scheduled)
  const scopedFlags = activeCohort
    ? data.flags.filter((f) => scopedTests.some((t) => t.title.toLowerCase() === f.test.toLowerCase()))
    : data.flags
  return (
    <div className="stack !gap-6">
      <div className="pair">
        <div className="rowline !gap-3 flex-wrap">
          <h1>{cohortInfo ? `${cohortInfo.short} Overview` : 'Overview'}</h1>
          {cohortInfo && (
            <span className="chip text-xs">{cohortInfo.name}</span>
          )}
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
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {(
          [
            ['Published tests', scopedTests.length - upcoming.length, BookOpen, 'library'],
            ['Scheduled', upcoming.length, CalendarDays, 'library'],
            ['Flagged attempts', scopedFlags.length, TriangleAlert, 'reports'],
          ] as const
        ).map(([title, n, Icon, id]) => (
          <button
            key={title}
            onClick={() => go(id, title === 'Scheduled' ? 2 : 1)}
            className="surface metric rowline !gap-4 !p-5 text-left hover:-translate-y-0.5 transition-transform"
          >
            <span className="well p-3">
              <Icon size={21} />
            </span>
            <span className="flex-1">
              <span className="hidden sm:block text-xs font-medium text-muted-foreground">{title}</span>
              <span className="sm:hidden block text-xs text-muted-foreground">{title.split(' ')[0]}</span>
              <b className="text-[26px] tracking-tight">{n}</b>
            </span>
            <ArrowUpRight size={15} className="text-muted-foreground" />
          </button>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="ink flex flex-col justify-center items-start gap-4 px-6 py-9 sm:p-9">
          <div className="dashboard-art [&_.sheet-art]:w-44">
            <Artwork />
          </div>
          <div className="text-xs font-medium tracking-[.14em] text-white/65">TEST STUDIO</div>
          <h2 className="text-3xl leading-tight">
            {cohortInfo ? `Create a ${cohortInfo.short} test` : 'Create a test'}
          </h2>
          <p className="text-white/75 max-w-[57%] sm:max-w-[55%]">
            Import an Excel sheet and ZIP together or write questions one at a time.
          </p>
          <div className="rowline !gap-2 mt-2 flex-wrap">
            <Button className="bg-white hover:bg-white/90 text-black" onClick={() => go('create')}>
              Open test studio <ArrowRight />
            </Button>
            <Button variant="outline" className="border-white/25 bg-white/10 text-white hover:bg-white/20" onClick={() => go('cohorts')}>
              <Layers size={15} /> {cohortInfo ? 'Open cohort workspace' : 'Browse cohorts'}
            </Button>
          </div>
        </div>
        <section className="surface !p-5">
          <h2 className="mb-2 px-2">Quick actions</h2>
          <LinkRow
            title="Edit student website"
            page="website"
            icon={<Globe size={18} />}
            sub="Homepage, languages and live preview"
          />
          <LinkRow
            title="Customize the app"
            page="layout"
            icon={<PanelsTopLeft size={18} />}
            sub="Edit sections, cards and tabs"
          />
          <LinkRow
            title="Manage study material"
            page="materials"
            icon={<FileText size={18} />}
            sub="PDFs and paid batch access"
          />
          <LinkRow
            title="Send an announcement"
            page="reports"
            icon={<Newspaper size={18} />}
            sub="Update the Home notice"
          />
        </section>
      </div>
      <section className="surface">
        <div className="pair mb-3">
          <h2>Recent tests</h2>
          <Button variant="ghost" size="sm" onClick={() => go('library')}>
            View library <ArrowRight />
          </Button>
        </div>
        {scopedTests.length ? (
          scopedTests.slice(0, 5).map((t) => (
            <button
              onClick={() => go('library', 0, t.title)}
              className="rowline text-left w-full py-4 border-t hover:bg-muted"
              key={t.id}
            >
              <span className="chip uppercase">{t.exam}</span>
              <strong className="flex-1">{t.title}</strong>
              <p className="hidden sm:block">{count(t)} questions</p>
              <span className="text-xs">{scheduled(t) ? 'Scheduled' : 'Published'}</span>
              <ChevronRight size={14} />
            </button>
          ))
        ) : (
          <Empty title="Your library is ready">
            <p>Published and scheduled tests will appear here.</p>
          </Empty>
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
    content: false,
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
  const coreIds: Page[] = (['overview', 'cohorts', 'library', 'create'] as Page[]).filter((id) =>
    rolePages.includes(id),
  )
  const contentIds: Page[] = (['materials', 'layout', 'website'] as Page[]).filter((id) =>
    rolePages.includes(id),
  )
  const settingsIds: Page[] = (['exams', 'rules', 'reports'] as Page[]).filter((id) =>
    rolePages.includes(id),
  )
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
      </button>
    )
  }
  const links = (
    <>
      <div className="px-2 space-y-3">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <Brand />
          <span className="text-[9.5px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-white/80 whitespace-nowrap shrink-0">
            ADMIN
          </span>
        </div>
        <div className="rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2.5 flex items-center gap-2.5">
          <span className="size-8 rounded-lg bg-white text-[#101217] font-bold text-xs grid place-items-center shrink-0">
            {data.role.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[12.5px] font-semibold text-white truncate">{data.adminName || data.role}</div>
            <div className="text-[11px] text-white/60 truncate">{data.adminEmail || 'PaperOne Workspace'}</div>
          </div>
        </div>
        {data.role !== 'Faculty' && (
          <div className="pt-1">
            <div className="text-[10px] font-semibold uppercase tracking-[.15em] text-white/45 px-1 mb-1.5">
              Active Cohort
            </div>
            <select
              aria-label="Active cohort"
              value={activeCohort}
              onChange={(e) => {
                setCohort(e.target.value)
                menu(false)
              }}
              className="!h-9 !rounded-lg !bg-white/[0.08] !border-white/15 !text-white !text-[12.5px] !px-2.5 font-medium [&>option]:text-black"
            >
              <option value="">All cohorts ({data.taxonomy.length})</option>
              {data.taxonomy.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.short} — {ex.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <nav className="mt-5 flex-1 space-y-4">
        <div>
          <div className="eyebrow ml-3 mb-1.5">Workspace</div>
          {coreIds.map(renderNavBtn)}
        </div>

        {contentIds.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => toggleGroup('content')}
              className="w-full flex items-center justify-between px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.15em] text-white/50 hover:text-white/80 transition-colors"
            >
              <span>Content & Studio</span>
              <ChevronDown
                size={13}
                className={
                  'transition-transform ' +
                  (openGroups.content || contentIds.includes(page) ? 'rotate-0' : '-rotate-90')
                }
              />
            </button>
            {(openGroups.content || contentIds.includes(page) || contentIds.length === 1) && (
              <div className="mt-0.5">{contentIds.map(renderNavBtn)}</div>
            )}
          </div>
        )}

        {settingsIds.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => toggleGroup('settings')}
              className="w-full flex items-center justify-between px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.15em] text-white/50 hover:text-white/80 transition-colors"
            >
              <span>Settings & Reports</span>
              <ChevronDown
                size={13}
                className={
                  'transition-transform ' +
                  (openGroups.settings || settingsIds.includes(page) ? 'rotate-0' : '-rotate-90')
                }
              />
            </button>
            {(openGroups.settings || settingsIds.includes(page) || settingsIds.length === 1) && (
              <div className="mt-0.5">{settingsIds.map(renderNavBtn)}</div>
            )}
          </div>
        )}
      </nav>
      <div className="pt-6">
        <a href="/" target="_blank" rel="noreferrer" className="side-link">
          <Compass size={18} />
          Student app <ArrowUpRight size={14} className="ml-auto" />
        </a>
        <button className="side-link" disabled={busy} onClick={logout}>
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </>
  )
  return (
    <Context.Provider value={{ api, data, patch, go, activeCohort, setCohort, notify, confirm, run, busy }}>
      <aside className="sidebar" inert={page==='website'}>{links}</aside>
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
      <div className="lg:ml-[252px]">
        <header className="admin-topbar" inert={page==='website'}>
          <div className="rowline">
            <Button
              className="lg:hidden"
              size="icon"
              variant="outline"
              aria-label="Open navigation"
              onClick={() => menu(true)}
            >
              <Menu />
            </Button>
            <span className="hidden lg:flex rowline text-muted-foreground text-[13px] !gap-1.5">
              <button
                type="button"
                onClick={() => go('overview')}
                className="hover:text-foreground transition-colors"
              >
                PaperOne
              </button>
              <ChevronRight size={14} />
              {activeExam && (
                <>
                  <button
                    type="button"
                    onClick={() => go('cohorts')}
                    className="hover:text-foreground transition-colors font-medium text-foreground/80"
                  >
                    {activeExam.short}
                  </button>
                  <ChevronRight size={14} />
                </>
              )}
              {page === 'create' && (
                <>
                  <button
                    type="button"
                    onClick={() => go('library')}
                    className="hover:text-foreground transition-colors"
                  >
                    Test library
                  </button>
                  <ChevronRight size={14} />
                </>
              )}
            </span>
            <b className="font-semibold text-[13.5px]">
              {page === 'create' && initialQuery
                ? initialQuery.startsWith('clone:')
                  ? 'Clone test'
                  : 'Edit test'
                : nav[page][0]}
            </b>
          </div>
          <div className="rowline !gap-1 sm:!gap-3">
            <Button
              variant="outline"
              data-topbar-btn="true"
              className="hidden md:flex text-muted-foreground font-medium rounded-full"
              aria-label="Find a page or test"
              disabled={busy}
              onClick={() => find(true)}
            >
              <Search />
              Search <kbd className="well px-1.5 text-xs">⌘ K</kbd>
            </Button>
            <Button
              disabled={busy}
              variant="outline"
              data-topbar-btn="true"
              size="sm"
              className="rounded-full"
              title="Refresh overview and catalog"
              aria-label="Refresh catalog"
              onClick={() =>
                run(async () => {
                  setData(await load(api, data.role))
                  notify('Catalog refreshed')
                })
              }
            >
              {busy ? <Spinner /> : <RefreshCw size={15} />}
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            {theme}
          </div>
        </header>
        <main className="max-w-[1480px] mx-auto p-4 md:p-7 xl:p-8 pb-28">
          {page !== 'overview' && (
            <h1 className="mb-5">
              {page === 'create' && initialQuery
                ? initialQuery.startsWith('clone:')
                  ? 'Clone test'
                  : 'Edit test'
                : nav[page][0]}
            </h1>
          )}
          {page === 'overview' ? (
            <Overview />
          ) : page === 'cohorts' ? (
            <Cohorts />
          ) : page === 'create' ? (
            <Create key={initialQuery + ':' + activeCohort} testId={initialQuery} />
          ) : page === 'library' ? (
            <Library
              key={initialFilter + initialQuery + ':' + activeCohort}
              initialFilter={initialFilter}
              initialQuery={initialQuery}
            />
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
