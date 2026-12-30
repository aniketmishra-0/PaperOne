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
  ChevronsLeft,
  ChevronsRight,
  GitFork,
  Check,
  LayoutList,
  Table2,
  Clock3,
  BookOpen,
  RefreshCw,
  Image as ImageIcon,
  X,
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
import { type Paper, type Policy, type Exam, load, scheduled, count } from './api'
import { kinds, normalizeQuestions } from './paper'
import { MathText } from './FormulaEditor'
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

function exportManyPapersCsv(papers: Paper[]) {
  const rows = papers.flatMap((t) =>
    normalizeQuestions(t).map((q) => [
      t.id,
      t.title,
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
  )
  const csv = Papa.unparse(
    {
      fields: [
        'test_id',
        'test_title',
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
      data: rows,
    },
    { escapeFormulae: true },
  )
  download(csv, `paperone-${papers.length}-tests-questions.csv`)
}

function PreviewModal({ test: t, close, edit, clone }: { test: Paper; close: () => void; edit: () => void; clone: () => void }) {
  const qs = useMemo(() => normalizeQuestions(t), [t])
  const hasHindi = useMemo(() => qs.some((q) => q.textHi || q.optionsHi?.some(Boolean)), [qs])
  const [lang, setLang] = useState<'en' | 'hi' | 'bi'>(() => (hasHindi ? 'bi' : 'en'))
  const [showScans, setShowScans] = useState<Record<number, boolean>>({})
  const totalMarks = t.totalMarks ?? t.marks ?? qs.reduce((sum, q) => sum + Number(q.marks ?? 0), 0)
  const duration = t.durationMinutes ?? t.mins ?? 0
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-[min(96vw,920px)] rounded-3xl sm:rounded-3xl max-h-[92dvh] overflow-y-auto p-6">
        <div className="pr-8 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="chip uppercase">{t.exam}</span>
              <span className="chip">{kinds[t.cat] || t.cat}</span>
              {t.template && t.template !== 'Standard' && <span className="chip">{t.template}</span>}
              {t.mode && <span className="chip">{t.mode}</span>}
              <span className="chip">{t.isPro ? 'Pass Pro' : 'Free'}</span>
            </div>
            <DialogTitle className="text-xl leading-snug">{t.title}</DialogTitle>
            <DialogDescription>
              Test ID: <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{t.id}</code>
              {t.clonedFrom ? ` · Cloned from ${t.clonedFrom}` : ''}
            </DialogDescription>
          </div>
          {hasHindi && (
            <select
              aria-label="Preview language"
              className="!w-auto !h-9 text-xs"
              value={lang}
              onChange={(e) => setLang(e.target.value as 'en' | 'hi' | 'bi')}
            >
              <option value="bi">Bilingual (EN + HI)</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
            </select>
          )}
        </div>

        <div className="rounded-2xl border overflow-hidden my-4 bg-border grid grid-cols-2 sm:grid-cols-4 gap-px">
          {[
            ['Exam / Program', t.exam.toUpperCase()],
            ['Category / Section', t.categorySection || t.seriesTitle || 'Other Tests'],
            ['Duration', `${duration} min`],
            ['Total Marks', `${totalMarks} (${qs.length} Qs)`],
            ['Difficulty', t.level || t.difficulty || 'Moderate'],
            ['Language', t.language || 'Bilingual'],
            ['Created', t.createdAt ? new Date(t.createdAt).toLocaleDateString() : '—'],
            ['Updated', t.updatedAt ? new Date(t.updatedAt).toLocaleDateString() : '—'],
          ].map(([k, v]) => (
            <div key={k} className="p-3 bg-[var(--card)]">
              <div className="text-[10.5px] uppercase tracking-wider text-muted-foreground font-medium">{k}</div>
              <div className="font-semibold text-[13px] mt-0.5 truncate" title={v}>{v}</div>
            </div>
          ))}
        </div>

        <div className="space-y-2.5 border-t pt-4">
          <div className="rounded-xl bg-muted/35 border px-4 py-3 text-sm space-y-1">
            <div className="font-semibold text-foreground text-[13px]">General Instructions</div>
            <p className="text-[13px]">
              Test contains <strong>{qs.length}</strong> question{qs.length === 1 ? '' : 's'}. Time given:{' '}
              <strong>{duration} minutes</strong>. Total Marks: <strong>{totalMarks}</strong>.
            </p>
          </div>
          {(t.description || t.desc) && (
            <div>
              <h3 className="text-[13px] font-semibold mb-1">Test Instructions</h3>
              <p className="text-[13px] whitespace-pre-wrap">{t.description ?? t.desc}</p>
            </div>
          )}
          {t.syllabus && (
            <div>
              <h3 className="text-[13px] font-semibold mb-1">Syllabus</h3>
              <p className="text-[13px] whitespace-pre-wrap">{t.syllabus}</p>
            </div>
          )}
        </div>

        <div className="space-y-3 border-t pt-4 mt-2">
          <div className="pair">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <BookOpen size={15} /> Questions ({qs.length})
            </h3>
            <div className="rowline !gap-2 flex-wrap">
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
            <div className="space-y-3.5">
              {qs.map((q, i) => {
                const showEn = lang === 'en' || lang === 'bi' || !q.textHi
                const showHi = (lang === 'hi' || lang === 'bi') && !!q.textHi
                const hasScan = Boolean(q.sourceImage || q.sourceSolution)
                const scanOpen = !!showScans[i]
                return (
                  <article key={i} className="rounded-2xl border p-4 sm:p-5 space-y-3 bg-[var(--card)]">
                    <div className="pair">
                      <div className="rowline !gap-1.5 flex-wrap">
                        <span className="size-7 rounded-lg bg-foreground text-background font-bold text-xs grid place-items-center">
                          {i + 1}
                        </span>
                        <span className="chip">{q.subj || 'General'}</span>
                        {q.difficulty && <span className="chip">{q.difficulty}</span>}
                      </div>
                      <div className="rowline !gap-2">
                        {hasScan && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setShowScans((s) => ({ ...s, [i]: !s[i] }))}
                          >
                            <ImageIcon size={13} /> {scanOpen ? 'Hide scan' : 'Original scan'}
                          </Button>
                        )}
                        <span className="text-xs text-muted-foreground tabular-nums">
                          +{q.marks ?? '—'} / −{q.negativeMarks ?? '—'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-muted/25 border p-3.5 space-y-2">
                      {showEn && q.q && (
                        <div className="text-foreground text-[14px] font-medium whitespace-pre-wrap leading-relaxed">
                          <MathText text={q.q} />
                        </div>
                      )}
                      {showHi && q.textHi && (
                        <div className="text-foreground text-[14px] whitespace-pre-wrap leading-relaxed">
                          <MathText text={q.textHi} />
                        </div>
                      )}
                      {q.img && <img src={q.img} alt={`Question ${i + 1}`} className="max-h-56 rounded-lg border bg-white object-contain" />}
                    </div>

                    {scanOpen && (
                      <div className="grid sm:grid-cols-2 gap-3 rounded-xl border border-dashed p-3 bg-muted/20">
                        {q.sourceImage && (
                          <div>
                            <div className="eyebrow mb-1.5">Original question scan</div>
                            <img src={q.sourceImage} alt={`Original question ${i + 1}`} className="max-h-64 w-full rounded-lg border bg-white object-contain" />
                          </div>
                        )}
                        {q.sourceSolution && (
                          <div>
                            <div className="eyebrow mb-1.5">Original solution scan</div>
                            <img src={q.sourceSolution} alt={`Original solution ${i + 1}`} className="max-h-64 w-full rounded-lg border bg-white object-contain" />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid gap-2">
                      {q.opts.map((opt, oi) => {
                        const correct = oi === q.ans
                        const hiOpt = q.optionsHi?.[oi]
                        return (
                          <div
                            key={oi}
                            className={
                              'rounded-xl border px-3.5 py-2.5 text-[13.5px] flex items-start gap-2.5 transition-colors ' +
                              (correct
                                ? 'border-emerald-500/70 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200 font-medium'
                                : 'bg-background/60')
                            }
                          >
                            <span
                              className={
                                'size-6 rounded-md text-xs font-bold grid place-items-center shrink-0 ' +
                                (correct
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-muted text-foreground')
                              }
                            >
                              {'ABCDEF'[oi]}
                            </span>
                            <span className="flex-1 min-w-0 leading-relaxed">
                              {(showEn || !hiOpt) && opt && <MathText text={opt} />}
                              {!opt && !hiOpt && q.optImgs[oi] ? `Option ${'ABCDEF'[oi]} image` : null}
                              {(lang === 'hi' || lang === 'bi') && hiOpt && (
                                <span className="block text-[13px] opacity-90 mt-0.5">
                                  <MathText text={hiOpt} />
                                </span>
                              )}
                              {q.optImgs[oi] && (
                                <img src={q.optImgs[oi]!} alt={`Option ${'ABCDEF'[oi]}`} className="max-h-24 mt-1.5 rounded border bg-white object-contain" />
                              )}
                            </span>
                            {correct && <Check size={16} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />}
                          </div>
                        )
                      })}
                    </div>

                    {(q.exp || q.expImg) && (
                      <div className="rounded-xl bg-muted/40 border p-3.5 text-[13px] space-y-1.5">
                        <div className="font-semibold text-foreground text-xs uppercase tracking-wider">Solution</div>
                        {q.exp && (
                          <div className="whitespace-pre-wrap leading-relaxed text-foreground/90">
                            <MathText text={q.exp} />
                          </div>
                        )}
                        {q.expImg && <img src={q.expImg} alt={`Solution ${i + 1}`} className="max-h-44 rounded border bg-white object-contain" />}
                      </div>
                    )}
                  </article>
                )
              })}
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

export function Library({
  initialFilter,
  initialQuery,
  cohortLock,
}: {
  initialFilter: number
  initialQuery: string
  cohortLock?: string
}) {
  const {
    data: { tests, taxonomy, role },
    patch,
    api,
    run,
    confirm,
    busy,
    go,
    notify,
    activeCohort,
    setCohort,
  } = useStudio()
  const lockedCohort = cohortLock ?? activeCohort
  const cohortTests = useMemo(
    () => (lockedCohort ? tests.filter((t) => t.exam === lockedCohort) : tests),
    [tests, lockedCohort],
  )
  const cohortExam = useMemo(
    () => taxonomy.find((t) => t.id === lockedCohort),
    [taxonomy, lockedCohort],
  )
  const [typeTab, setTypeTab] = useState(() => (initialFilter === 2 ? 'scheduled' : 'all'))
  const [examFilter, setExamFilter] = useState('all')
  const [subExamFilter, setSubExamFilter] = useState('all')
  const [sectionFilter, setSectionFilter] = useState('all')
  const [q, setQ] = useState(initialQuery)
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table')
  const [pageSize, setPageSize] = useState(20)
  const [pageNum, setPageNum] = useState(0)
  const [item, edit] = useState<Paper | null>(null)
  const [text, write] = useState('')
  const [previewTest, setPreviewTest] = useState<Paper | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    setSubExamFilter('all')
    setSectionFilter('all')
    setPageNum(0)
  }, [lockedCohort])

  useEffect(() => {
    if (!openMenuId) return
    const close = () => setOpenMenuId(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [openMenuId])

  const sectionEntries = useMemo(() => {
    const counts = new Map<string, number>()
    let otherCount = 0
    for (const t of cohortTests) {
      const s = (t.categorySection || t.seriesTitle || '').trim()
      if (s) counts.set(s, (counts.get(s) || 0) + 1)
      else otherCount++
    }
    const list = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))
    if (otherCount && list.length) list.push(['Other Tests', otherCount])
    return list
  }, [cohortTests])

  const filtered = useMemo(() => {
    const query = q.toLowerCase().trim()
    return cohortTests
      .filter((t) => {
        if (typeTab === 'scheduled' && !scheduled(t)) return false
        if (typeTab !== 'all' && typeTab !== 'scheduled' && t.cat !== typeTab) return false
        if (!lockedCohort && examFilter !== 'all' && t.exam !== examFilter) return false
        if (subExamFilter !== 'all' && (t.subExam || '').toLowerCase() !== subExamFilter.toLowerCase()) return false
        if (sectionFilter !== 'all') {
          const sec = (t.categorySection || t.seriesTitle || '').trim() || 'Other Tests'
          if (sec !== sectionFilter) return false
        }
        if (query) {
          const haystack = [t.id, t.title, t.exam, t.subExam, t.description, t.seriesTitle, t.categorySection, t.desc, t.template]
            .join(' ')
            .toLowerCase()
          if (!haystack.includes(query)) return false
        }
        return true
      })
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
  }, [cohortTests, lockedCohort, typeTab, examFilter, subExamFilter, sectionFilter, q])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(pageNum, totalPages - 1)
  const visible = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize)
  const path = (t: Paper) => 'tests/' + encodeURIComponent(t.id)
  const selectedTests = useMemo(() => tests.filter((t) => selectedIds.has(t.id)), [tests, selectedIds])
  const allVisibleSelected = visible.length > 0 && visible.every((t) => selectedIds.has(t.id))
  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const toggleSelectAllVisible = () =>
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allVisibleSelected) visible.forEach((t) => next.delete(t.id))
      else visible.forEach((t) => next.add(t.id))
      return next
    })
  async function deleteSelected() {
    if (!selectedTests.length) return
    if (
      !(await confirm(
        `Delete ${selectedTests.length} selected test${selectedTests.length === 1 ? '' : 's'}?`,
        'These tests will be removed from the published library. This cannot be undone.',
        `Delete ${selectedTests.length}`,
      ))
    )
      return
    run(async () => {
      const removed = new Set<string>()
      for (const t of selectedTests) {
        await api(path(t), 'DELETE')
        removed.add(t.id)
      }
      patch({ tests: tests.filter((x) => !removed.has(x.id)) })
      setSelectedIds(new Set())
      notify(`Deleted ${removed.size} test${removed.size === 1 ? '' : 's'}`)
    })
  }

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
                  ? cohortTests.length
                  : tab.id === 'scheduled'
                    ? cohortTests.filter(scheduled).length
                    : cohortTests.filter((t) => t.cat === tab.id).length}
              </span>
            </button>
          ))}
        </div>
        <div className="rowline !gap-2">
          {lockedCohort && !cohortLock && (
            <Button size="sm" variant="outline" className="rounded-full" onClick={() => setCohort('')}>
              Show all cohorts
            </Button>
          )}
          <Button onClick={() => go('create')} className="rounded-full">
            <Plus size={16} />
            {cohortExam ? `Create ${cohortExam.short} test` : 'Create test'}
          </Button>
        </div>
      </div>

      {/* Sub-exam Filter Strip (when scoped to a single cohort) */}
      {cohortExam && cohortExam.subExams.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="eyebrow mr-1 shrink-0">{cohortExam.short} sub-exam</span>
          <button
            className="section-pill"
            aria-pressed={subExamFilter === 'all'}
            onClick={() => {
              setSubExamFilter('all')
              setPageNum(0)
            }}
          >
            All <span className="text-[11px] opacity-65 tabular-nums">{cohortTests.length}</span>
          </button>
          {cohortExam.subExams.map((sub) => {
            const subCount = cohortTests.filter((t) => (t.subExam || '').toLowerCase() === sub.toLowerCase()).length
            return (
              <button
                key={sub}
                className="section-pill"
                aria-pressed={subExamFilter === sub}
                onClick={() => {
                  setSubExamFilter(sub)
                  setPageNum(0)
                }}
              >
                {sub} {subCount > 0 && <span className="text-[11px] opacity-65 tabular-nums">{subCount}</span>}
              </button>
            )
          })}
        </div>
      )}

      {/* Category Section Pills Strip */}
      {sectionEntries.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            className="section-pill"
            aria-pressed={sectionFilter === 'all'}
            onClick={() => {
              setSectionFilter('all')
              setPageNum(0)
            }}
          >
            All sections <span className="text-[11px] opacity-65 tabular-nums">{cohortTests.length}</span>
          </button>
          {sectionEntries.map(([name, n]) => (
            <button
              key={name}
              className="section-pill"
              aria-pressed={sectionFilter === name}
              onClick={() => {
                setSectionFilter(name)
                setPageNum(0)
              }}
            >
              {name} <span className="text-[11px] opacity-65 tabular-nums">{n}</span>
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
            {!lockedCohort && (
              <select
                aria-label="Filter by exam"
                className="w-auto min-w-[140px] h-10"
                value={examFilter}
                onChange={(e) => {
                  setExamFilter(e.target.value)
                  setPageNum(0)
                }}
              >
                <option value="all">All cohorts</option>
                {taxonomy.map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.short}</option>
                ))}
              </select>
            )}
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
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              className="h-9"
              onClick={() =>
                run(async () => {
                  patch(await load(api, role))
                  notify('Test library refreshed')
                })
              }
            >
              <RefreshCw size={14} /> Refresh
            </Button>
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

        {/* Bulk Actions Bar */}
        {selectedTests.length > 0 && (
          <div className="bulk-bar">
            <span className="font-medium">
              {selectedTests.length} selected
            </span>
            <div className="rowline !gap-2 flex-wrap">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg bg-background/15 hover:bg-background/25 px-3 py-1.5 text-xs font-medium"
                onClick={() => exportManyPapersCsv(selectedTests)}
              >
                <FileDown size={13} /> Export CSV
              </button>
              <button
                type="button"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 px-3 py-1.5 text-xs font-medium"
                onClick={deleteSelected}
              >
                <Trash2 size={13} /> Delete
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-lg hover:bg-background/15 px-2 py-1.5 text-xs"
                onClick={() => setSelectedIds(new Set())}
              >
                <X size={13} /> Clear
              </button>
            </div>
          </div>
        )}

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
                  <th className="w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all tests on this page"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      className="size-4 accent-foreground cursor-pointer rounded"
                    />
                  </th>
                  <th className="w-12">S.No.</th>
                  <th className="min-w-[220px]">Name</th>
                  <th>Type</th>
                  <th>Template</th>
                  <th>Access</th>
                  <th>Qs</th>
                  <th>Marks</th>
                  <th>Order</th>
                  <th>Status</th>
                  <th className="hidden xl:table-cell min-w-[130px]">Cloned from</th>
                  <th className="text-right w-14">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((t, idx) => {
                  const qCount = count(t)
                  const totalMarks = t.totalMarks ?? t.marks ?? '—'
                  const isUpcoming = scheduled(t)
                  const menuOpen = openMenuId === t.id
                  const flipUp = visible.length > 3 && idx >= visible.length - 2
                  const checked = selectedIds.has(t.id)
                  return (
                    <tr key={t.id} className={checked ? 'bg-muted/50' : ''}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Select ${t.title}`}
                          checked={checked}
                          onChange={() => toggleSelect(t.id)}
                          className="size-4 accent-foreground cursor-pointer rounded"
                        />
                      </td>
                      <td className="text-muted-foreground tabular-nums">{safePage * pageSize + idx + 1}.</td>
                      <td>
                        <button
                          className="text-left group"
                          onClick={() => setPreviewTest(t)}
                        >
                          <div className="font-semibold text-foreground group-hover:underline underline-offset-2">
                            {t.title}
                          </div>
                        </button>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                          <span className="uppercase font-semibold text-[10px] px-1.5 py-0.5 rounded bg-muted text-foreground/80">
                            {t.exam}
                          </span>
                          {(t.categorySection || t.seriesTitle) && (
                            <span className="truncate max-w-[170px]">{t.categorySection || t.seriesTitle}</span>
                          )}
                          <span className="inline-flex items-center gap-0.5 tabular-nums">
                            <Clock3 size={11} /> {t.durationMinutes ?? t.mins}m
                          </span>
                          <span className="font-mono text-[10.5px] opacity-70 truncate max-w-[120px]">{t.id}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap">{kinds[t.cat] || t.cat}</td>
                      <td className="whitespace-nowrap text-muted-foreground">{t.template || 'Standard'}</td>
                      <td>
                        <span className={'chip text-[11px] ' + (t.isPro ? 'bg-foreground text-background' : '')}>
                          {t.isPro ? 'Pass Pro' : 'Free'}
                        </span>
                      </td>
                      <td className="tabular-nums font-medium">{qCount}</td>
                      <td className="tabular-nums">{totalMarks}</td>
                      <td className="tabular-nums text-muted-foreground">{t.displayOrder ?? 0}</td>
                      <td>
                        <span
                          className={
                            'chip text-[11px] ' +
                            (isUpcoming
                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300')
                          }
                        >
                          {isUpcoming ? 'Scheduled' : 'Published'}
                        </span>
                      </td>
                      <td className="hidden xl:table-cell text-xs text-muted-foreground max-w-[150px] truncate" title={t.clonedFrom || ''}>
                        {t.clonedFrom || '—'}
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
                            className={
                              'absolute right-4 z-40 w-52 rounded-xl border bg-[var(--card)] shadow-xl py-1.5 text-left ' +
                              (flipUp ? 'bottom-12' : 'top-12')
                            }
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
            <div className="rowline !gap-1">
              <Button
                size="icon"
                variant="outline"
                className="size-8"
                aria-label="First page"
                disabled={safePage === 0}
                onClick={() => setPageNum(0)}
              >
                <ChevronsLeft size={14} />
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="size-8"
                aria-label="Previous page"
                disabled={safePage === 0}
                onClick={() => setPageNum((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft size={14} />
              </Button>
              <span className="px-2.5 tabular-nums font-medium text-foreground">
                {safePage + 1} / {totalPages}
              </span>
              <Button
                size="icon"
                variant="outline"
                className="size-8"
                aria-label="Next page"
                disabled={safePage + 1 >= totalPages}
                onClick={() => setPageNum((p) => Math.min(totalPages - 1, p + 1))}
              >
                <ChevronRight size={14} />
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="size-8"
                aria-label="Last page"
                disabled={safePage + 1 >= totalPages}
                onClick={() => setPageNum(totalPages - 1)}
              >
                <ChevronsRight size={14} />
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
    data: { announcement, flags, role, tests, taxonomy },
    patch,
    run,
    busy,
    api,
    notify,
    confirm,
    activeCohort,
  } = useStudio()
  const [draft, write] = useState<string | null>(null)
  const visibleFlags = useMemo(() => {
    if (!activeCohort) return flags
    const titles = new Set(tests.filter((t) => t.exam === activeCohort).map((t) => t.title.toLowerCase()))
    return flags.filter((f) => titles.has(f.test.toLowerCase()))
  }, [flags, tests, activeCohort])
  const cohortLabel = taxonomy.find((t) => t.id === activeCohort)?.short
  function exportCSV() {
    download(
      Papa.unparse(
        {
          fields: ['Student', 'Email', 'Test', 'Violation', 'Time'],
          data: visibleFlags.map((f) => [f.name, f.email, f.test, f.reason, f.time]),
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
          <h2>Flagged attempts{cohortLabel ? ` · ${cohortLabel}` : ''} · {visibleFlags.length}</h2>
          <Button variant="outline" onClick={exportCSV} disabled={!visibleFlags.length}>
            <Download />
            Export CSV
          </Button>
        </div>
        {visibleFlags.map((f, i) => (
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
        {!visibleFlags.length && <Empty title={cohortLabel ? `No flagged attempts in ${cohortLabel}` : 'No flagged attempts'} />}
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
