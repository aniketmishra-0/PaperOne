import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  FileText,
  FolderKanban,
  GraduationCap,
  Layers,
  Plus,
} from 'lucide-react'
import { Button, Empty, useStudio } from './ui'
import { count, scheduled, type Paper } from './api'
import { Library } from './Manage'
import { Materials, batchCohort } from './Materials'

const KNOWN_BATCH_IDS = ['jee-core-2027', 'revision-free', 'neet-core-2027', 'ssc-core-2027', 'upsc-core-2027']

function cohortStats(tests: Paper[], examId: string) {
  const mine = tests.filter((t) => t.exam === examId)
  const upcoming = mine.filter(scheduled)
  const questions = mine.reduce((s, t) => s + count(t), 0)
  const sections = new Set(mine.map((t) => (t.categorySection || t.seriesTitle || '').trim()).filter(Boolean))
  return {
    tests: mine,
    published: mine.length - upcoming.length,
    scheduled: upcoming.length,
    total: mine.length,
    questions,
    sections: sections.size,
  }
}

type CohortTab = 'overview' | 'tests' | 'sections' | 'subexams' | 'materials'

export function Cohorts() {
  const { data, activeCohort, setCohort, go } = useStudio()
  const [tab, setTab] = useState<CohortTab>('overview')
  const [sectionJump, setSectionJump] = useState('')
  const selected = useMemo(
    () => data.taxonomy.find((t) => t.id === activeCohort) || null,
    [data.taxonomy, activeCohort],
  )

  const openCohort = (id: string, nextTab: CohortTab = 'overview') => {
    setCohort(id)
    setTab(nextTab)
    setSectionJump('')
    window.scrollTo(0, 0)
  }

  if (!selected) {
    return (
      <div className="stack !gap-6">
        <div className="pair">
          <div>
            <p className="text-sm">
              Dedicated workspace for every cohort — tests, sections, sub-exams, drafts, batches and PDFs stay isolated.
            </p>
          </div>
          <div className="rowline !gap-2">
            <Button variant="outline" onClick={() => go('exams')}>
              <GraduationCap size={15} /> Manage categories
            </Button>
            <Button onClick={() => go('create')}>
              <Plus size={15} /> Create test
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.taxonomy.map((ex) => {
            const st = cohortStats(data.tests, ex.id)
            const linkedBatches = KNOWN_BATCH_IDS.filter((id) => batchCohort(id, '', data.taxonomy) === ex.id).length
            return (
              <article
                key={ex.id}
                className="surface !p-5 flex flex-col gap-4 hover:border-foreground/30 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-foreground text-background">
                        {ex.short}
                      </span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {ex.daysLeft}d left
                      </span>
                    </div>
                    <h2 className="text-[17px] leading-snug">{ex.name}</h2>
                    <p className="text-xs mt-1 line-clamp-1">{ex.subExams.join(' · ') || ex.subtitle}</p>
                  </div>
                  <span className="well p-2.5 shrink-0">
                    <Layers size={18} />
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-px rounded-xl border bg-border overflow-hidden text-center">
                  {[
                    ['Tests', st.total],
                    ['Live', st.published],
                    ['Qs', st.questions],
                    ['Batches', linkedBatches],
                  ].map(([label, n]) => (
                    <div key={label as string} className="bg-[var(--card)] py-2 px-1">
                      <div className="text-[15px] font-bold tabular-nums">{n}</div>
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 mt-auto">
                  <Button size="sm" variant="outline" onClick={() => openCohort(ex.id, 'tests')}>
                    <BookOpen size={14} /> Tests
                  </Button>
                  <Button size="sm" onClick={() => openCohort(ex.id, 'overview')}>
                    Open workspace <ArrowRight size={14} />
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    )
  }

  const st = cohortStats(data.tests, selected.id)
  const sectionRows = (() => {
    const map = new Map<string, { name: string; tests: number; published: number; scheduled: number; questions: number; marks: number }>()
    for (const t of st.tests) {
      const name = (t.categorySection || t.seriesTitle || '').trim() || 'Other Tests'
      const cur = map.get(name) || { name, tests: 0, published: 0, scheduled: 0, questions: 0, marks: 0 }
      cur.tests++
      if (scheduled(t)) cur.scheduled++
      else cur.published++
      cur.questions += count(t)
      cur.marks += Number(t.totalMarks ?? t.marks ?? 0)
      map.set(name, cur)
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
  })()

  const cohortTabs: Array<{ id: CohortTab; label: string; badge?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'tests', label: 'Tests & Sections', badge: st.total },
    { id: 'sections', label: 'Series / Categories', badge: sectionRows.length },
    { id: 'subexams', label: 'Sub-exams & Stages', badge: selected.subExams.length },
    { id: 'materials', label: 'Batches & PDFs' },
  ]

  return (
    <div className="stack !gap-5">
      {/* Cohort Hero Header */}
      <section className="surface !p-5 sm:!p-6 stack !gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="rowline !gap-2 flex-wrap">
              <Button size="sm" variant="ghost" className="!px-2" onClick={() => openCohort('', 'overview')}>
                <ArrowLeft size={14} /> All cohorts
              </Button>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-foreground text-background">
                {selected.short}
              </span>
              <span className="chip text-[11px]">
                <CalendarDays size={12} /> {selected.daysLeft} days left
              </span>
            </div>
            <h2 className="text-2xl tracking-tight">{selected.name}</h2>
            <p className="text-xs sm:text-sm">{selected.subtitle || selected.subExams.join(' · ')}</p>
          </div>
          <div className="rowline !gap-2 flex-wrap">
            <Button variant="outline" onClick={() => setTab('materials')}>
              <FileText size={15} /> Cohort PDFs
            </Button>
            <Button variant="outline" onClick={() => go('bulk')}>
              <Layers size={15} /> Bulk Upload
            </Button>
            <button type="button" className="pp-btn-pink !h-10 !px-4 !text-[13px]" onClick={() => go('create')}>
              <Plus size={15} /> Create {selected.short} test
            </button>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-t pt-3 -mb-1">
          {cohortTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              className="pill-tab"
              aria-pressed={tab === item.id}
              onClick={() => {
                setTab(item.id)
                setSectionJump('')
              }}
            >
              {item.label}
              {typeof item.badge === 'number' && (
                <span className="text-[11px] opacity-70 tabular-nums">{item.badge}</span>
              )}
            </button>
          ))}
        </div>
      </section>

      {tab === 'overview' && (
        <div className="stack !gap-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['Published tests', st.published],
              ['Scheduled', st.scheduled],
              ['Total questions', st.questions],
              ['Sections / series', st.sections],
            ].map(([label, n]) => (
              <div key={label as string} className="surface !p-4">
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{label}</div>
                <div className="text-[26px] font-bold tabular-nums mt-1">{n}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
            <section className="surface stack !gap-3">
              <div className="pair">
                <h3>Recent {selected.short} tests</h3>
                <Button size="sm" variant="ghost" onClick={() => setTab('tests')}>
                  View all <ArrowRight size={14} />
                </Button>
              </div>
              {st.tests.length ? (
                <div className="divide-y">
                  {st.tests.slice(0, 6).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab('tests')}
                      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-muted/40 rounded-lg px-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[13.5px] truncate">{t.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {t.subExam || selected.short} · {t.categorySection || t.seriesTitle || 'Other Tests'} · {count(t)} Qs
                        </div>
                      </div>
                      <span className="chip text-[11px] shrink-0">
                        {scheduled(t) ? 'Scheduled' : 'Published'}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <Empty title={`No ${selected.short} tests yet`}>
                  <Button size="sm" onClick={() => go('create')}>
                    <Plus size={14} /> Create first {selected.short} test
                  </Button>
                </Empty>
              )}
            </section>

            <section className="surface stack !gap-3">
              <div className="pair">
                <h3>Sub-exams & stages</h3>
                <Button size="sm" variant="ghost" onClick={() => go('exams')}>
                  Edit
                </Button>
              </div>
              <div>
                <div className="eyebrow mb-2">Sub-exams ({selected.subExams.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.subExams.length ? (
                    selected.subExams.map((s) => (
                      <span key={s} className="chip text-xs">{s}</span>
                    ))
                  ) : (
                    <p className="text-xs">No sub-exams added yet.</p>
                  )}
                </div>
              </div>
              <div>
                <div className="eyebrow mb-2">Stages ({selected.stages.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.stages.length ? (
                    selected.stages.map((s) => (
                      <span key={s} className="chip text-xs">{s}</span>
                    ))
                  ) : (
                    <p className="text-xs">No stages added yet.</p>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === 'tests' && (
        <Library
          key={`${selected.id}:${sectionJump}`}
          initialFilter={0}
          initialQuery={sectionJump}
          cohortLock={selected.id}
        />
      )}

      {tab === 'sections' && (
        <section className="surface !p-0 overflow-hidden">
          <div className="p-4 sm:p-5 border-b pair">
            <h3 className="flex items-center gap-2">
              <FolderKanban size={16} /> {selected.short} Test Series & Category Sections ({sectionRows.length})
            </h3>
            <Button size="sm" onClick={() => go('create')}>
              <Plus size={14} /> Add test
            </Button>
          </div>
          {!sectionRows.length ? (
            <div className="p-6">
              <Empty title={`No sections in ${selected.short} yet`}>
                <Button size="sm" onClick={() => go('create')}>
                  <Plus size={14} /> Create first test
                </Button>
              </Empty>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Section / Series</th>
                    <th>Tests</th>
                    <th>Published</th>
                    <th>Scheduled</th>
                    <th>Questions</th>
                    <th>Total Marks</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sectionRows.map((row) => (
                    <tr key={row.name}>
                      <td className="font-semibold">{row.name}</td>
                      <td className="tabular-nums">{row.tests}</td>
                      <td className="tabular-nums">{row.published}</td>
                      <td className="tabular-nums">{row.scheduled}</td>
                      <td className="tabular-nums">{row.questions}</td>
                      <td className="tabular-nums">{row.marks}</td>
                      <td className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSectionJump(row.name === 'Other Tests' ? '' : row.name)
                            setTab('tests')
                          }}
                        >
                          Open tests <ArrowRight size={13} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'subexams' && (
        <section className="surface !p-0 overflow-hidden">
          <div className="p-4 sm:p-5 border-b pair">
            <h3>{selected.short} Sub-exams & Stages</h3>
            <Button size="sm" variant="outline" onClick={() => go('exams')}>
              Manage categories
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Sub-exam</th>
                  <th>Tests</th>
                  <th>Published</th>
                  <th>Questions</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {selected.subExams.map((sub) => {
                  const mine = st.tests.filter((t) => (t.subExam || '').toLowerCase() === sub.toLowerCase())
                  return (
                    <tr key={sub}>
                      <td className="font-semibold">{sub}</td>
                      <td className="tabular-nums">{mine.length}</td>
                      <td className="tabular-nums">{mine.filter((t) => !scheduled(t)).length}</td>
                      <td className="tabular-nums">{mine.reduce((s, t) => s + count(t), 0)}</td>
                      <td className="text-right">
                        <Button size="sm" variant="outline" onClick={() => setTab('tests')}>
                          View tests
                        </Button>
                      </td>
                    </tr>
                  )
                })}
                {!selected.subExams.length && (
                  <tr>
                    <td colSpan={5} className="text-center text-muted-foreground py-8">
                      No sub-exams configured for {selected.name}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'materials' && <Materials cohortLock={selected.id} />}
    </div>
  )
}
