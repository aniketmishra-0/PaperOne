import { useState, useMemo, useEffect } from 'react'
import {
  Download,
  Search,
  Pencil,
  Trash2,
  Plus,
  ShieldCheck,
  Send,
  Copy,
  Eye,
  FileDown,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  GitFork,
  Check,
  LayoutList,
  Table2,
  Clock3,
  BookOpen,
} from 'lucide-react'
import Papa from 'papaparse'
import {
  Button,
  Input,
  Textarea,
  TextField,
  Pick,
  Toggle,
  Modal,
  Empty,
  useStudio,
} from './ui'
import { type Paper, type Policy, type Exam, scheduled, count } from './api'
import { kinds, normalizeQuestions } from './paper'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './components/ui/dialog'
export function download(content: string, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function exportPaperCsv(t: Paper) {
  const qs = normalizeQuestions(t)
  const csv = Papa.unparse(
    {
      fields: [
        'question',
        'option_a',
        'option_b',
        'option_c',
        'option_d',
        'answer',
        'subject',
        'explanation',
        'chapter',
        'difficulty',
        'marks',
        'negative_marks',
        'question_hi',
        'a_hi',
        'b_hi',
        'c_hi',
        'd_hi',
      ],
      data: qs.map((q) => [
        q.q,
        q.opts[0] || '',
        q.opts[1] || '',
        q.opts[2] || '',
        q.opts[3] || '',
        q.ans >= 0 ? 'ABCDEF'[q.ans] : '',
        q.subj || 'General',
        q.exp || '',
        q.chapter || '',
        q.difficulty || t.level || '',
        q.marks ?? '',
        q.negativeMarks ?? '',
        q.textHi || '',
        q.optionsHi?.[0] || '',
        q.optionsHi?.[1] || '',
        q.optionsHi?.[2] || '',
        q.optionsHi?.[3] || '',
      ]),
    },
    { escapeFormulae: true },
  )
  const safeName = t.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'test'
  download(csv, `${safeName}-questions.csv`)
}

function PreviewModal({ test: t, close, edit, clone }: { test: Paper; close: () => void; edit: () => void; clone: () => void }) {
  const qs = useMemo(() => normalizeQuestions(t), [t])
  const totalMarks = t.totalMarks ?? t.marks ?? qs.reduce((sum, q) => sum + Number(q.marks ?? 0), 0)
  const duration = t.durationMinutes ?? t.mins ?? 0
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-[min(96vw,880px)] rounded-3xl sm:rounded-3xl max-h-[90dvh] overflow-y-auto p-6">
        <div className="pr-8 space-y-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="chip uppercase">{t.exam}</span>
            <span className="chip">{kinds[t.cat] || t.cat}</span>
            {t.template && t.template !== 'Standard' && <span className="chip">{t.template}</span>}
            {t.mode && <span className="chip">{t.mode}</span>}
            <span className="chip">{t.isPro ? 'Pass Pro' : 'Free'}</span>
          </div>
          <DialogTitle className="text-xl">{t.title}</DialogTitle>
          <DialogDescription>
            Test ID: <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{t.id}</code>
            {t.clonedFrom ? ` · Cloned from ${t.clonedFrom}` : ''}
          </DialogDescription>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
          {[
            ['Questions', String(qs.length)],
            ['Duration', `${duration} min`],
            ['Total Marks', String(totalMarks)],
            ['Difficulty', t.level || t.difficulty || 'Moderate'],
            ['Language', t.language || 'Bilingual'],
            ['Section', t.categorySection || t.seriesTitle || 'Other Tests'],
            ['Created', t.createdAt ? new Date(t.createdAt).toLocaleDateString() : '—'],
            ['Updated', t.updatedAt ? new Date(t.updatedAt).toLocaleDateString() : '—'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border bg-muted/30 p-3">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{k}</div>
              <div className="font-semibold text-sm mt-0.5 truncate" title={v}>{v}</div>
            </div>
          ))}
        </div>

        <div className="space-y-3 border-t pt-4">
          <div>
            <h3 className="text-sm font-semibold mb-1">General Instructions</h3>
            <p className="text-sm">
              Test contains {qs.length} question{qs.length === 1 ? '' : 's'}. Time given: {duration} minutes. Total Marks: {totalMarks}.
            </p>
          </div>
          {(t.description || t.desc) && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Test Instructions / Description</h3>
              <p className="text-sm whitespace-pre-wrap">{t.description ?? t.desc}</p>
            </div>
          )}
          {t.syllabus && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Syllabus</h3>
              <p className="text-sm whitespace-pre-wrap">{t.syllabus}</p>
            </div>
          )}
        </div>

        <div className="space-y-3 border-t pt-4 mt-2">
          <div className="pair">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <BookOpen size={15} /> Questions ({qs.length})
            </h3>
            <div className="rowline !gap-2">
              <Button size="sm" variant="outline" onClick={() => exportPaperCsv(t)}>
                <FileDown size={14} /> Download CSV
              </Button>
              <Button size="sm" variant="outline" onClick={clone}>
                <GitFork size={14} /> Clone
              </Button>
              <Button size="sm" onClick={edit}>
                <Pencil size={14} /> Edit test
              </Button>
            </div>
          </div>

          {!qs.length ? (
            <Empty title="No questions added yet" />
          ) : (
            <div className="space-y-3">
              {qs.map((q, i) => (
                <article key={i} className="rounded-xl border p-4 space-y-2.5 bg-[var(--card)]">
                  <div className="pair">
                    <div className="rowline !gap-2 flex-wrap">
                      <span className="chip font-semibold">Q{i + 1}</span>
                      <span className="chip">{q.subj || 'General'}</span>
                      {q.difficulty && <span className="chip">{q.difficulty}</span>}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      +{q.marks ?? '—'} / −{q.negativeMarks ?? '—'} marks
                    </div>
                  </div>
                  {q.q && <p className="text-foreground text-sm font-medium whitespace-pre-wrap">{q.q}</p>}
                  {q.textHi && <p className="text-sm whitespace-pre-wrap">{q.textHi}</p>}
                  {q.img && <img src={q.img} alt={`Question ${i + 1}`} className="max-h-52 rounded-lg border object-contain" />}
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.opts.map((opt, oi) => {
                      const correct = oi === q.ans
                      return (
                        <div
                          key={oi}
                          className={
                            'rounded-lg border px-3 py-2 text-sm flex items-start gap-2 ' +
                            (correct ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium' : 'bg-muted/20')
                          }
                        >
                          <span className="font-semibold shrink-0">{'ABCDEF'[oi]}.</span>
                          <span className="flex-1 min-w-0">
                            {opt || (q.optImgs[oi] ? `Option ${'ABCDEF'[oi]} image` : '—')}
                            {q.optionsHi?.[oi] && <span className="block text-xs opacity-80">{q.optionsHi[oi]}</span>}
                            {q.optImgs[oi] && <img src={q.optImgs[oi]!} alt={`Option ${'ABCDEF'[oi]}`} className="max-h-24 mt-1 rounded border object-contain" />}
                          </span>
                          {correct && <Check size={15} className="shrink-0 mt-0.5" />}
                        </div>
                      )
                    })}
                  </div>
                  {(q.exp || q.expImg) && (
                    <div className="rounded-lg bg-muted/40 p-3 text-xs space-y-1.5">
                      <div className="font-semibold text-foreground">Solution</div>
                      {q.exp && <p className="whitespace-pre-wrap">{q.exp}</p>}
                      {q.expImg && <img src={q.expImg} alt={`Solution ${i + 1}`} className="max-h-40 rounded border object-contain" />}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

const typeTabs = [
  { id: 'all', label: 'All tests' },
  { id: 'full', label: 'Full mock' },
  { id: 'sectional', label: 'Sectional' },
  { id: 'live', label: 'Live' },
  { id: 'pyq', label: 'PYQ' },
  { id: 'scheduled', label: 'Scheduled' },
]

export function Library({ initialFilter, initialQuery }: { initialFilter: number; initialQuery: string }) {
  const {
    data: { tests, taxonomy },
    patch,
    api,
    run,
    confirm,
    busy,
    go,
    notify,
  } = useStudio()
  const [typeTab, setTypeTab] = useState(() => (initialFilter === 2 ? 'scheduled' : 'all'))
  const [examFilter, setExamFilter] = useState('all')
  const [sectionFilter, setSectionFilter] = useState('all')
  const [q, setQ] = useState(initialQuery)
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table')
  const [pageSize, setPageSize] = useState(20)
  const [pageNum, setPageNum] = useState(0)
  const [item, edit] = useState<Paper | null>(null)
  const [text, write] = useState('')
  const [previewTest, setPreviewTest] = useState<Paper | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  useEffect(() => {
    if (!openMenuId) return
    const close = () => setOpenMenuId(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [openMenuId])

  const sectionNames = useMemo(() => {
    const set = new Set<string>()
    let hasOther = false
    for (const t of tests) {
      const s = (t.categorySection || t.seriesTitle || '').trim()
      if (s) set.add(s)
      else hasOther = true
    }
    const list = [...set].sort()
    if (hasOther && list.length) list.push('Other Tests')
    return list
  }, [tests])

  const filtered = useMemo(() => {
    const query = q.toLowerCase().trim()
    return tests
      .filter((t) => {
        if (typeTab === 'scheduled' && !scheduled(t)) return false
        if (typeTab !== 'all' && typeTab !== 'scheduled' && t.cat !== typeTab) return false
        if (examFilter !== 'all' && t.exam !== examFilter) return false
        if (sectionFilter !== 'all') {
          const sec = (t.categorySection || t.seriesTitle || '').trim() || 'Other Tests'
          if (sec !== sectionFilter) return false
        }
        if (query) {
          const haystack = [t.id, t.title, t.exam, t.description, t.seriesTitle, t.categorySection, t.desc, t.template]
            .join(' ')
            .toLowerCase()
          if (!haystack.includes(query)) return false
        }
        return true
      })
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
  }, [tests, typeTab, examFilter, sectionFilter, q])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(pageNum, totalPages - 1)
  const visible = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize)
  const path = (t: Paper) => 'tests/' + encodeURIComponent(t.id)

  async function copyId(id: string) {
    try {
      await navigator.clipboard.writeText(id)
      notify('Test ID copied')
    } catch {
      notify(id)
    }
  }

  async function removeTest(t: Paper) {
    if (
      await confirm(
        'Delete this test?',
        t.title + ' will be removed from the published library. This cannot be undone.',
        'Delete test',
      )
    )
      run(async () => {
        await api(path(t), 'DELETE')
        patch({ tests: tests.filter((x) => x.id !== t.id) })
        notify('Test deleted')
      })
  }

  return (
    <div className="stack">
      {/* Mode / Type Pill Tabs (PenPencil test-categories-v3 style) */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {typeTabs.map((tab) => (
            <button
              key={tab.id}
              className="pill-tab"
              aria-pressed={typeTab === tab.id}
              onClick={() => {
                setTypeTab(tab.id)
                setPageNum(0)
              }}
            >
              {tab.label}
              <span className="text-[11px] opacity-70">
                {tab.id === 'all'
                  ? tests.length
                  : tab.id === 'scheduled'
                    ? tests.filter(scheduled).length
                    : tests.filter((t) => t.cat === tab.id).length}
              </span>
            </button>
          ))}
        </div>
        <Button onClick={() => go('create')} className="rounded-full">
          <Plus size={16} />
          Create test
        </Button>
      </div>

      {/* Category Section Pills Strip */}
      {sectionNames.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            className="section-pill"
            aria-pressed={sectionFilter === 'all'}
            onClick={() => {
              setSectionFilter('all')
              setPageNum(0)
            }}
          >
            All sections
          </button>
          {sectionNames.map((name) => (
            <button
              key={name}
              className="section-pill"
              aria-pressed={sectionFilter === name}
              onClick={() => {
                setSectionFilter(name)
                setPageNum(0)
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      <section className="surface !p-0 overflow-visible">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 flex-1 min-w-[240px] flex-wrap sm:flex-nowrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                type="search"
                aria-label="Search tests"
                placeholder="Search by name, Test ID, series or exam"
                value={q}
                className="pl-9 h-10"
                onChange={(e) => {
                  setQ(e.target.value)
                  setPageNum(0)
                }}
              />
            </div>
            <select
              aria-label="Filter by exam"
              className="w-auto min-w-[140px] h-10"
              value={examFilter}
              onChange={(e) => {
                setExamFilter(e.target.value)
                setPageNum(0)
              }}
            >
              <option value="all">All exams</option>
              {taxonomy.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.short}</option>
              ))}
            </select>
          </div>
          <div className="rowline !gap-2 flex-wrap">
            <select
              aria-label="Items per page"
              className="w-auto h-9 text-xs"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setPageNum(0)
              }}
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>{n} / page</option>
              ))}
            </select>
            <div className="flex rounded-lg border p-0.5 bg-muted/40">
              <button
                aria-label="Table view"
                aria-pressed={viewMode === 'table'}
                onClick={() => setViewMode('table')}
                className={'p-1.5 rounded-md ' + (viewMode === 'table' ? 'bg-[var(--card)] shadow text-foreground' : 'text-muted-foreground')}
              >
                <Table2 size={15} />
              </button>
              <button
                aria-label="Card view"
                aria-pressed={viewMode === 'cards'}
                onClick={() => setViewMode('cards')}
                className={'p-1.5 rounded-md ' + (viewMode === 'cards' ? 'bg-[var(--card)] shadow text-foreground' : 'text-muted-foreground')}
              >
                <LayoutList size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Table View (Default, PenPencil style) */}
        {visible.length === 0 ? (
          <div className="p-6">
            <Empty title={tests.length ? 'No matching tests' : 'No tests published yet'}>
              {!!tests.length && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setQ('')
                    setTypeTab('all')
                    setExamFilter('all')
                    setSectionFilter('all')
                  }}
                >
                  Clear filters
                </Button>
              )}
            </Empty>
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-14">S.No.</th>
                  <th className="min-w-[260px]">Name</th>
                  <th>Type</th>
                  <th>Template</th>
                  <th>Mode</th>
                  <th>Access</th>
                  <th>Qs</th>
                  <th>Marks</th>
                  <th>Status</th>
                  <th className="text-right w-20">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((t, idx) => {
                  const qCount = count(t)
                  const totalMarks = t.totalMarks ?? t.marks ?? '—'
                  const isUpcoming = scheduled(t)
                  const menuOpen = openMenuId === t.id
                  return (
                    <tr key={t.id}>
                      <td className="text-muted-foreground tabular-nums">{safePage * pageSize + idx + 1}.</td>
                      <td>
                        <button
                          className="text-left group"
                          onClick={() => setPreviewTest(t)}
                        >
                          <div className="font-semibold text-foreground group-hover:text-primary transition-colors">
                            {t.title}
                          </div>
                        </button>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                          <span className="uppercase font-medium text-[10px] px-1.5 py-0.5 rounded bg-muted">
                            {t.exam}
                          </span>
                          {(t.categorySection || t.seriesTitle) && (
                            <span className="truncate max-w-[180px]">{t.categorySection || t.seriesTitle}</span>
                          )}
                          <span className="inline-flex items-center gap-0.5">
                            <Clock3 size={11} /> {t.durationMinutes ?? t.mins}m
                          </span>
                          {t.clonedFrom && (
                            <span className="text-[11px] italic">Cloned from: {t.clonedFrom}</span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">{kinds[t.cat] || t.cat}</td>
                      <td className="whitespace-nowrap">{t.template || 'Standard'}</td>
                      <td className="whitespace-nowrap text-xs">{t.mode || 'ONLINE'}</td>
                      <td>
                        <span className={'chip text-[11px] ' + (t.isPro ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : '')}>
                          {t.isPro ? 'Pass Pro' : 'Free'}
                        </span>
                      </td>
                      <td className="tabular-nums font-medium">{qCount}</td>
                      <td className="tabular-nums">{totalMarks}</td>
                      <td>
                        <span
                          className={
                            'chip text-[11px] ' +
                            (isUpcoming
                              ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300')
                          }
                        >
                          {isUpcoming ? 'Scheduled' : 'Published'}
                        </span>
                      </td>
                      <td className="text-right relative">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Actions for ${t.title}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setOpenMenuId(menuOpen ? null : t.id)
                          }}
                        >
                          <MoreVertical size={17} />
                        </Button>
                        {menuOpen && (
                          <div
                            className="absolute right-4 top-12 z-40 w-52 rounded-xl border bg-[var(--card)] shadow-xl py-1.5 text-left"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {[
                              ['Copy Test ID', Copy, () => copyId(t.id)],
                              ['Preview & Questions', Eye, () => setPreviewTest(t)],
                              ['Download CSV', FileDown, () => exportPaperCsv(t)],
                              ['Edit Test', Pencil, () => go('create', 0, t.id)],
                              ['Clone Test', GitFork, () => go('create', 0, 'clone:' + t.id)],
                              [
                                'Edit Description',
                                Pencil,
                                () => {
                                  edit(t)
                                  write(t.description ?? t.desc ?? '')
                                },
                              ],
                              ['Delete Test', Trash2, () => removeTest(t), true],
                            ].map(([label, Icon, fn, danger]) => {
                              const Ico = Icon as typeof Copy
                              return (
                                <button
                                  key={label as string}
                                  disabled={busy}
                                  className={
                                    'w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] hover:bg-muted text-left ' +
                                    (danger ? 'text-destructive' : '')
                                  }
                                  onClick={() => {
                                    setOpenMenuId(null)
                                    ;(fn as () => void)()
                                  }}
                                >
                                  <Ico size={15} />
                                  {label as string}
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="divide-y">
            {visible.map((t) => (
              <article key={t.id} className="p-5 stack !gap-3">
                <div className="pair">
                  <div className="eyebrow">
                    {t.exam} · {kinds[t.cat] || t.cat} · {count(t)} questions · {t.durationMinutes ?? t.mins} min
                  </div>
                  <span className="chip">
                    {scheduled(t) ? 'Opens ' + new Date(t.unlockAt).toLocaleString() : 'Published'}
                    {t.isPro ? ' · Pass Pro' : ''}
                  </span>
                </div>
                <div>
                  <h2>{t.title}</h2>
                  <p className="whitespace-pre-wrap mt-1 text-sm">{t.description ?? t.desc}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={busy} onClick={() => go('create', 0, t.id)}>
                    <Pencil size={14} /> Edit test
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setPreviewTest(t)}>
                    <Eye size={14} /> Preview
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => go('create', 0, 'clone:' + t.id)}>
                    <GitFork size={14} /> Clone
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => exportPaperCsv(t)}>
                    <FileDown size={14} /> CSV
                  </Button>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => removeTest(t)}>
                    <Trash2 size={14} /> Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Paginator Footer */}
        {filtered.length > 0 && (
          <div className="p-4 border-t flex items-center justify-between gap-3 text-xs text-muted-foreground flex-wrap">
            <span>
              {safePage * pageSize + 1} – {Math.min(filtered.length, (safePage + 1) * pageSize)} of {filtered.length} tests
            </span>
            <div className="rowline !gap-1.5">
              <Button
                size="sm"
                variant="outline"
                disabled={safePage === 0}
                onClick={() => setPageNum((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft size={14} /> Prev
              </Button>
              <span className="px-2 tabular-nums">
                {safePage + 1} / {totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={safePage + 1 >= totalPages}
                onClick={() => setPageNum((p) => Math.min(totalPages - 1, p + 1))}
              >
                Next <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* PenPencil-style Floating Create FAB */}
      <button
        className="fab-btn"
        title="Create new test"
        aria-label="Create new test"
        onClick={() => go('create')}
      >
        <Plus size={24} />
      </button>

      {previewTest && (
        <PreviewModal
          test={previewTest}
          close={() => setPreviewTest(null)}
          edit={() => {
            const id = previewTest.id
            setPreviewTest(null)
            go('create', 0, id)
          }}
          clone={() => {
            const id = previewTest.id
            setPreviewTest(null)
            go('create', 0, 'clone:' + id)
          }}
        />
      )}

      {item && (
        <Modal
          title="Edit description"
          description={item.title}
          close={() => edit(null)}
          footer={
            <Button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const { test } = await api<{ test: Paper }>(path(item) + '/description', 'PATCH', {
                    original: item.description ?? item.desc ?? '',
                    description: text,
                  })
                  patch({ tests: tests.map((t) => (t.id === test.id ? test : t)) })
                  edit(null)
                  notify('Description updated')
                })
              }
            >
              Save changes
            </Button>
          }
        >
          <Textarea
            value={text}
            aria-label="Description"
            maxLength={2000}
            rows={5}
            onChange={(e) => write(e.target.value)}
          />
          <div className="eyebrow">Student preview · {text.length} / 2000</div>
          <p className="whitespace-pre-wrap">{text || 'No description'}</p>
        </Modal>
      )}
    </div>
  )
}
const rules: [Exclude<keyof Policy, 'tabSwitchLimit'>, string, string][] = [
  ['autoFullscreen', 'Full screen', 'Request full screen when the exam starts.'],
  ['blockScreenshots', 'Screen capture protection', 'Use capture controls where the device supports them.'],
  ['disableCopy', 'Restrict copying', 'Disable copying and the context menu during web tests.'],
  ['watermark', 'Student watermark', 'Overlay the student email on the paper.'],
  ['shuffleQuestions', 'Shuffle questions', 'Vary question order across attempts.'],
]
export function Rules() {
  const {
    data: { policy },
    api,
    run,
    patch,
    notify,
    busy,
  } = useStudio()
  function save(values: Partial<Policy>) {
    run(async () => {
      patch({ policy: { ...policy, ...values } })
      try {
        patch(await api<{ policy: Policy }>('policy', 'PUT', values))
      } catch (error) {
        patch({ policy })
        throw error
      }
      notify('Exam rules updated')
    })
  }
  return (
    <div className="twopane">
      <section className="surface stack">
        <h2>Exam rules</h2>
        {rules.map(([k, name, hint]) => (
          <fieldset key={k} className="border-t pt-5" disabled={busy}>
            <Toggle label={name} sub={hint} checked={policy[k]} change={(b) => save({ [k]: b })} />
          </fieldset>
        ))}
        <Pick
          label="Auto-submit after this many tab switches"
          options={Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, String(i + 1)]))}
          value={String(policy.tabSwitchLimit)}
          change={(v) => save({ tabSwitchLimit: +v })}
          disabled={busy}
        />
      </section>
      <aside className="surface stack">
        <ShieldCheck />
        <h2>Device support</h2>
        <p>Changes save immediately. Students receive the rules when the app syncs.</p>
        <p>
          Android can restrict screen capture. iOS can detect recording. Browser controls depend on browser
          permissions.
        </p>
      </aside>
    </div>
  )
}
export function Reports() {
  const {
    data: { announcement, flags, role },
    patch,
    run,
    busy,
    api,
    notify,
    confirm,
  } = useStudio()
  const [draft, write] = useState<string | null>(null)
  function exportCSV() {
    download(
      Papa.unparse(
        {
          fields: ['Student', 'Email', 'Test', 'Violation', 'Time'],
          data: flags.map((f) => [f.name, f.email, f.test, f.reason, f.time]),
        },
        { escapeFormulae: true },
      ),
      'flagged-attempts.csv',
    )
  }
  return (
    <div className="stack">
      {role === 'Super Admin' && (
        <section className="surface stack">
          <h2>Student announcement</h2>
          <Textarea
            aria-label="Announcement"
            rows={3}
            maxLength={500}
            value={draft ?? announcement}
            onChange={(e) => write(e.target.value)}
          />
          <div className="pair">
            <p>{(draft ?? announcement).length} / 500</p>
            <Button
              disabled={busy || !draft?.trim() || draft === announcement}
              onClick={async () => {
                if (await confirm('Publish announcement?', draft!, 'Publish'))
                  run(async () => {
                    patch(
                      await api<{ announcement: string }>('announcement', 'PUT', { announcement: draft }),
                    )
                    write(null)
                    notify('Announcement published')
                  })
              }}
            >
              <Send />
              Publish announcement
            </Button>
          </div>
        </section>
      )}
      <section className="surface stack">
        <div className="pair">
          <h2>Flagged attempts · {flags.length}</h2>
          <Button variant="outline" onClick={exportCSV} disabled={!flags.length}>
            <Download />
            Export CSV
          </Button>
        </div>
        {flags.map((f, i) => (
          <div key={i} className="grid sm:grid-cols-3 items-center border-t pt-4 gap-2">
            <div>
              <b>{f.name}</b>
              <p>{f.email}</p>
            </div>
            <div>
              {f.test}
              <p>{f.reason}</p>
            </div>
            <p>{f.time}</p>
          </div>
        ))}
        {!flags.length && <Empty title="No flagged attempts" />}
      </section>
    </div>
  )
}
export function Exams() {
  const {
    data: { taxonomy },
    api,
    patch,
    notify,
    run,
    busy,
  } = useStudio()
  const [name, setName] = useState(''),
    [short, setShort] = useState(''),
    [subs, setSubs] = useState(''),
    [stages, setStages] = useState('')
  const split = (s: string) =>
    s
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
  return (
    <div className="twopane">
      <section className="surface stack">
        <h2>{taxonomy.length} exam categories</h2>
        {taxonomy.map((t) => (
          <div key={t.id} className="pt-4 border-t">
            <div className="pair">
              <h3>{t.name}</h3>
              <span className="chip">{t.short}</span>
            </div>
            <p className="my-2">{t.subExams.join(' · ') || t.subtitle}</p>
            <div className="flex gap-1 flex-wrap">
              {t.stages.map((s, i) => (
                <span key={i} className="chip">
                  {s}
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>
      <form
        className="surface stack row-start-1 xl:row-auto"
        onSubmit={(e) => {
          e.preventDefault()
          const id = short
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
          if (!id || taxonomy.some((t) => t.id === id))
            return notify('Choose a unique short name using letters A–Z or numbers.')
          run(async () => {
            patch(
              await api<{ taxonomy: Exam[] }>('taxonomy', 'POST', {
                id,
                short: short.trim(),
                name: name.trim(),
                subExams: split(subs),
                stages: split(stages),
                subtitle: split(subs).join(' · '),
              }),
            )
            setName('')
            setShort('')
            setSubs('')
            setStages('')
            notify('Exam category added')
          })
        }}
      >
        <h2>Add a category</h2>
        <TextField label="Name" value={name} change={setName} maxLength={60} required />
        <TextField label="Short name" value={short} change={setShort} maxLength={16} required />
        <TextField label="Sub-exams" placeholder="CGL, CHSL" value={subs} change={setSubs} />
        <TextField label="Stages" placeholder="Tier 1, Tier 2" value={stages} change={setStages} />
        <Button disabled={busy || !name.trim()}>
          <Plus />
          Add category
        </Button>
      </form>
    </div>
  )
}
