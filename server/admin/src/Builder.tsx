import { useState, useEffect, useRef } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  GripVertical,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  Undo2,
  Smartphone,
  ArrowRight,
} from 'lucide-react'
import { builtins } from './builtins'
import { Button, Pick, TextField, Field, Textarea, Toggle, useStudio, Spinner } from './ui'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { errorText } from './api'
const names: Record<string, string> = {
  home: 'Home',
  batches: 'Batches',
  tests: 'Tests',
  practice: 'Practice',
  profile: 'Profile',
  mocks: 'Mocks',
  dpp: 'DPP',
  library: 'Library',
  doubts: 'Doubts',
  lesson: 'Continue learning',
  shortcuts: 'Shortcuts',
  plan: 'Daily plan',
  spotlight: 'Next mock test',
  notice: 'Announcement',
  upcoming: 'Live classes',
}
const modes = {
  sections: 'Home',
  cards: 'Custom cards',
  tabs: 'Navigation',
  shortcuts: 'Shortcuts',
  batches: 'Batches',
  papers: 'Tests',
}
const hints = {
  sections: 'Drag to reorder or use the arrows. Keep a lesson, shortcuts or the daily plan visible.',
  cards: 'Place messages and buttons on a screen for all students or one exam.',
  tabs: 'Reorder the tabs and change page headings. Empty fields use the app language.',
  shortcuts: 'Choose the order and labels of the Home shortcuts.',
  batches: 'Change listings and order. Enrolled students keep access to hidden batches.',
  papers: 'Rename, hide or prioritize a test in the catalog. Saved attempts remain available.',
}
type Mode = keyof typeof modes
type Row = {
  id: string
  title?: string
  label?: string
  hidden?: boolean
  featured?: boolean
  subtitle?: string
  faculty?: string
  body?: string
  button?: string
  before?: string
  page?: string
  action?: string
  exam?: string
  target?: string
}
type Layout = Record<Mode, Row[]> & { spacing: string }
type State = {
  layout: Layout
  defaults: Layout
  revision: number
  canUndo: boolean
  courses: { id: string; title: string }[]
}
const key = 'paperone.layout.draft.1'
const path = 'admin/layout'
const titleMap = (list: { id: string; title: string }[]) =>
  Object.fromEntries(list.map((r) => [r.id, r.title]))
export function Builder() {
  const { api } = useStudio()
  const [value, set] = useState<State>(),
    [error, fail] = useState(''),
    [reload, retry] = useState(0)
  useEffect(() => {
    let live = true
    fail('')
    set(undefined)
    api<State>(path)
      .then((d) => live && set(d))
      .catch((e) => live && fail(errorText(e)))
    return () => {
      live = false
    }
  }, [reload, api])
  return error ? (
    <div className="notice">
      {error} <Button onClick={() => retry(reload + 1)}>Retry</Button>
    </div>
  ) : value ? (
    <Editor initial={value} reload={() => retry(reload + 1)} />
  ) : (
    <Spinner />
  )
}
function Editor({ initial, reload }: { initial: State; reload: () => void }) {
  const { api, data, notify, confirm, busy, run } = useStudio()
  const [live, version] = useState(initial)
  const [layout, set] = useState<Layout>(() => {
    try {
      const d = JSON.parse(localStorage.getItem(key) || 'null')
      if (
        d?.revision === initial.revision &&
        Object.keys(modes).every((k) => Array.isArray(d?.layout?.[k]))
      )
        return d.layout
    } catch {}
    return initial.layout
  })
  const [mode, select] = useState<Mode>('sections'),
    [opened, open] = useState(''),
    [page, view] = useState('home'),
    [exam, filter] = useState(''),
    [warning, warn] = useState(''),
    [query, search] = useState('')
  const drag = useRef<number | null>(null)
  const courses = titleMap(live.courses),
    papers = { ...Object.fromEntries(builtins), ...titleMap(data.tests) }
  const pages = Object.fromEntries(live.defaults.tabs.map((t) => [t.id, names[t.id]]))
  const exams = Object.fromEntries(data.taxonomy.map((t) => [t.id, t.short]))
  const dirty = layout !== live.layout
  const edits = new Map(layout.papers.map((p) => [p.id, p]))
  const paperRows = Object.keys(papers).map(
    (id) => edits.get(id) || { id, title: '', hidden: false, featured: false },
  )
  const rows: Row[] = mode === 'papers' ? paperRows : layout[mode]
  function save(next: Layout) {
    set(next)
    warn('')
    try {
      localStorage.setItem(key, JSON.stringify({ revision: live.revision, layout: next }))
    } catch {
      warn('Draft only in memory. Keep this tab open.')
    }
  }
  function update(r: Row, delta: Partial<Row>) {
    const next = { ...r, ...delta }
    if (mode === 'papers') {
      const others = layout.papers.filter((p) => p.id !== r.id)
      if (next.title || next.featured || next.hidden) others.push(next)
      save({ ...layout, papers: others })
    } else save({ ...layout, [mode]: rows.map((item) => (item.id === r.id ? next : item)) })
    if (mode === 'tabs') view(r.id)
    if (mode === 'cards' && next.page) view(next.page)
  }
  function move(from: number, to: number) {
    if (mode === 'papers' || from === to || to < 0 || to >= rows.length) return
    const result = rows.slice()
    result.splice(to, 0, ...result.splice(from, 1))
    save({ ...layout, [mode]: result })
  }
  async function publish(undo = false) {
    if (
      !(await confirm(
        undo ? 'Restore the previous version?' : 'Publish layout?',
        undo
          ? 'This replaces the live layout and clears your local draft.'
          : 'Students will see these changes on their next sync.',
        undo ? 'Restore previous' : 'Publish layout',
      ))
    )
      return
    run(async () => {
      const next = await api<State>(path, 'PUT', {
        revision: live.revision,
        ...(undo ? { undo } : { layout }),
      })
      version(next)
      set(next.layout)
      open('')
      warn('')
      try {
        localStorage.removeItem(key)
      } catch {}
      notify('Layout v' + next.revision + ' is live')
    })
  }
  function addCard() {
    const id = crypto.randomUUID()
    save({
      ...layout,
      cards: [
        ...layout.cards,
        {
          id,
          page,
          before: page === 'home' ? layout.sections[0].id : 'top',
          title: '',
          body: '',
          button: '',
          action: '',
          exam: '',
          target: '',
        },
      ],
    })
    open(id)
    requestAnimationFrame(() =>
      document.getElementById('card-' + id)?.scrollIntoView({ block: 'center' }),
    )
  }
  function fields(r: Row, label: string) {
    const text = (
      k: 'label' | 'title' | 'faculty' | 'subtitle' | 'button',
      name: string,
      max: number,
      placeholder = '',
    ) => (
      <TextField
        data-prop={k}
        label={name}
        maxLength={max}
        value={r[k] ?? ''}
        placeholder={placeholder}
        change={(v) => update(r, { [k]: v })}
      />
    )
    if (mode === 'cards') {
      const positions =
        r.page === 'home'
          ? Object.fromEntries(layout.sections.map((t) => [t.id, 'Before ' + names[t.id]]))
          : { top: 'Top' }
      const targets = r.action === 'batches' ? courses : r.action === 'tests' ? papers : null
      return (
        <>
          <div className="duo">
            <Pick
              label="Screen"
              value={r.page!}
              options={pages}
              change={(page) =>
                update(r, { page, before: page === 'home' ? layout.sections[0].id : 'top' })
              }
            />
            <Pick
              label="Placement"
              value={r.before!}
              options={{ ...positions, end: 'Bottom' }}
              change={(before) => update(r, { before })}
            />
          </div>
          <Pick
            label="Audience"
            options={{ '': 'All exams', ...exams }}
            value={r.exam || ''}
            change={(exam) => {
              update(r, { exam })
              filter(exam)
            }}
          />
          {text('title', 'Heading', 80, 'Weekly mock test')}
          <Field label="Message">
            <Textarea
              value={r.body}
              maxLength={600}
              onChange={(e) => update(r, { body: e.target.value })}
            />
          </Field>
          <div className="duo">
            <Pick
              label="Tap opens"
              options={{ '': 'No action', ...pages, library: 'Library', doubts: 'Doubts' }}
              value={r.action || ''}
              change={(action) => update(r, { action, target: '' })}
            />
            {text('button', 'Button label', 28, 'Open')}
          </div>
          {targets && (
            <Pick
              label="Open a specific item"
              options={{ '': 'Open the list', ...targets }}
              value={r.target || ''}
              change={(target) => update(r, { target })}
            />
          )}
          <Button
            variant="outline"
            onClick={() => {
              save({ ...layout, cards: rows.filter((c) => c.id !== r.id) })
              open('')
            }}
          >
            <Trash2 />
            Remove card
          </Button>
        </>
      )
    }
    if (mode === 'shortcuts' || mode === 'tabs')
      return (
        <>
          {text('label', 'Button label', 12, label)}
          {mode === 'tabs' && text('title', 'Screen heading', 40, 'Automatic')}
        </>
      )
    if (mode === 'sections' && r.id === 'shortcuts')
      return <p>Open Shortcuts to edit individual buttons.</p>
    return (
      <>
        {text('title', 'Heading', mode === 'papers' ? 120 : mode === 'batches' ? 90 : 60, label)}
        {mode === 'batches' && (
          <>
            {text('subtitle', 'Description', 200)}
            {text('faculty', 'Faculty', 80)}
          </>
        )}
        {mode === 'papers' && (
          <Toggle
            label="Show first"
            checked={!!r.featured}
            change={(featured) => update(r, { featured })}
          />
        )}
      </>
    )
  }
  const cards = (pos: string) =>
    layout.cards
      .filter((c) => c.page === page && c.before === pos && (!c.exam || !exam || c.exam === exam))
      .map((c) => (
        <div className="surface !rounded-2xl !p-4" key={c.id}>
          <b>{c.title || 'New card'}</b>
          <p className="whitespace-pre-wrap text-xs mt-2">{c.body}</p>
          {c.action && (
            <span className="rowline text-xs mt-2">
              {c.button || 'Open'}
              <ArrowRight size={14} />
            </span>
          )}
        </div>
      ))
  const demo: Record<string, string> = {
    lesson: 'Your next lesson',
    plan: 'Revise notes · Take a quiz',
    notice: data.announcement,
    upcoming: 'Upcoming lecture',
    spotlight: 'Your next paper',
    batches: 'Courses for your exam',
  }
  return (
    <div className="stack">
      <div className="pair">
        <div role="status" className="text-muted-foreground text-xs">
          Live v{live.revision} · {warning || (dirty ? 'Draft on this device' : 'Up to date')}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            disabled={busy}
            onClick={async () => {
              if (
                !dirty ||
                (await confirm(
                  'Discard this draft?',
                  'Reload the latest published version.',
                  'Discard draft',
                ))
              ) {
                try {
                  localStorage.removeItem(key)
                } catch {}
                reload()
              }
            }}
          >
            {dirty ? 'Discard draft' : 'Reload live'}
          </Button>
          <Button variant="outline" disabled={busy || !live.canUndo} onClick={() => publish(true)}>
            <Undo2 />
            Restore previous
          </Button>
          <Button disabled={busy || !dirty} onClick={() => publish()}>
            <Send />
            Publish layout
          </Button>
        </div>
      </div>
      <div className="twopane">
        <fieldset disabled={busy} className="surface stack min-w-0">
          <Tabs
            value={mode}
            onValueChange={(id) => {
              select(id as Mode)
              open('')
              search('')
              view(id === 'papers' ? 'tests' : id === 'batches' ? 'batches' : 'home')
            }}
          >
            <TabsList className="w-full h-auto flex-wrap justify-start p-1.5 rounded-xl">
              {Object.entries(modes).map(([id, title]) => (
                <TabsTrigger className="rounded-lg py-2 text-[13px]" key={id} value={id}>
                  {title}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div>
            <div className="pair mb-1">
              <h2>{modes[mode]}</h2>
              {mode === 'cards' && (
                <Button disabled={rows.length >= 20} onClick={addCard}>
                  <Plus />
                  Add card
                </Button>
              )}
            </div>
            <p>{hints[mode]}</p>
          </div>
          {mode === 'sections' && (
            <Pick
              label="Home spacing"
              options={{ regular: 'Regular', compact: 'Compact', airy: 'Spacious' }}
              value={layout.spacing}
              change={(spacing) => save({ ...layout, spacing })}
            />
          )}
          {mode === 'papers' && <TextField label="Find a test" value={query} change={search} />}
          <div>
            {rows.map((r, i) => {
              const label =
                mode === 'papers'
                  ? papers[r.id]
                  : mode === 'cards'
                    ? r.title || 'New card'
                    : mode === 'batches'
                      ? courses[r.id]
                      : names[r.id]
              if (query && !(label + ' ' + r.title).toLowerCase().includes(query.trim().toLowerCase()))
                return null
              return (
                <article
                  key={r.id}
                  id={'card-' + r.id}
                  className="border-t py-3"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    if (drag.current !== null) move(drag.current, i)
                    drag.current = null
                  }}
                >
                  <div className="flex items-center gap-1 sm:gap-2">
                    {mode !== 'papers' && (
                      <>
                        <span
                          draggable
                          onDragStart={(e) => {
                            drag.current = i
                            e.dataTransfer.setData('text/plain', r.id)
                          }}
                          onDragEnd={() => (drag.current = null)}
                          className="cursor-grab hidden sm:block"
                        >
                          <GripVertical size={16} />
                        </span>
                        {[ArrowUp, ArrowDown].map((Icon, j) => (
                          <Button
                            key={j}
                            className="size-8 shrink-0"
                            size="icon"
                            variant="secondary"
                            disabled={j ? i === rows.length - 1 : !i}
                            aria-label={'Move ' + label + (j ? ' down' : ' up')}
                            onClick={() => move(i, i + (j ? 1 : -1))}
                          >
                            <Icon />
                          </Button>
                        ))}
                      </>
                    )}
                    <button
                      className="rowline text-left py-2 font-medium flex-1 min-w-0 px-1"
                      aria-expanded={opened === r.id}
                      onClick={() => {
                        open(opened === r.id ? '' : r.id)
                        if (r.page) view(r.page)
                        if (mode === 'tabs') view(r.id)
                      }}
                    >
                      <span>{label}</span>
                      <ChevronDown size={14} />
                    </button>
                    {'hidden' in r && (
                      <Toggle
                        label="Show"
                        checked={!r.hidden}
                        change={(v) => update(r, { hidden: !v })}
                      />
                    )}
                  </div>
                  {opened === r.id && <div className="stack py-3">{fields(r, label)}</div>}
                </article>
              )
            })}
          </div>
          <Button
            variant="outline"
            onClick={async () => {
              if (
                await confirm(
                  'Use the default design?',
                  'Replace your draft. Publish when you are ready to make it live.',
                  'Use defaults',
                )
              )
                save(live.defaults)
            }}
          >
            <RotateCcw />
            Use default layout
          </Button>
        </fieldset>
        <aside className="surface stack xl:sticky xl:top-6">
          <h2 className="rowline">
            <Smartphone size={17} />
            Student preview
          </h2>
          <div className="duo">
            <Pick label="Screen" options={pages} value={page} change={view} />
            <Pick
              label="Card audience"
              options={{ '': 'All exams', ...exams }}
              value={exam}
              change={filter}
            />
          </div>
          <div className="well !rounded-3xl p-3">
            <div
              className="stack max-h-[48vh] overflow-y-auto p-2"
              style={{ gap: layout.spacing === 'compact' ? 10 : layout.spacing === 'airy' ? 24 : 16 }}
            >
              <h2>
                {layout.tabs.find((t) => t.id === page)?.title ||
                  (page === 'home' ? 'Hello, Student' : names[page])}
              </h2>
              {page === 'home' ? (
                layout.sections.map((r) => (
                  <div key={r.id} className="contents">
                    {cards(r.id)}
                    {!r.hidden &&
                      (r.id === 'shortcuts' ? (
                        <div className="flex text-center gap-1 text-[11px] font-semibold">
                          {layout.shortcuts.map((s) => (
                            <span className="flex-1" key={s.id}>
                              {s.label || names[s.id]}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="surface !p-4 !rounded-2xl">
                          <b>{r.title || names[r.id]}</b>
                          <p className="text-xs mt-1">{demo[r.id]}</p>
                        </div>
                      ))}
                  </div>
                ))
              ) : (
                <>
                  {cards('top')}
                  {page === 'batches' ? (
                    layout.batches
                      .filter((b) => !b.hidden)
                      .map((b) => (
                        <div className="surface !p-3" key={b.id}>
                          <b>{b.title || courses[b.id]}</b>
                          <p>
                            {b.subtitle} {b.faculty}
                          </p>
                        </div>
                      ))
                  ) : page === 'tests' ? (
                    paperRows
                      .filter((p) => !p.hidden)
                      .sort((a, b) => Number(b.featured) - Number(a.featured))
                      .map((p) => (
                        <div className="surface !p-3" key={p.id}>
                          {p.title || papers[p.id]}
                        </div>
                      ))
                  ) : (
                    <p>{page === 'practice' ? 'Flashcards and doubts' : 'Your progress'}</p>
                  )}
                </>
              )}
              {cards('end')}
            </div>
            <div className="flex text-center text-[10px] pt-3">
              {layout.tabs.map((t) => (
                <button
                  key={t.id}
                  className="flex-1 py-2 rounded-xl min-w-0 break-words aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  aria-pressed={page === t.id}
                  onClick={() => view(t.id)}
                >
                  {t.label || names[t.id]}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs">
            Sample view. Lessons and papers depend on the student’s exam and progress.
          </p>
        </aside>
      </div>
    </div>
  )
}
