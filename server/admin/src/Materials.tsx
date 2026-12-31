import { useState, useEffect, useMemo } from 'react'
import {
  Copy,
  CreditCard,
  FileText,
  FolderOpen,
  GitFork,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react'
import { type Batch, type Catalog, type Exam, errorText } from './api'
import { Button, Empty, Spinner, useStudio } from './ui'
import { BatchEditorModal, BatchWorkspace, type BatchTab } from './BatchWorkspace'

const BATCH_COHORT_MAP: Record<string, string> = {
  'jee-core-2027': 'jee',
  'revision-free': 'jee',
  'neet-core-2027': 'neet',
  'ssc-core-2027': 'ssc',
  'upsc-core-2027': 'upsc',
}

export function batchCohort(batchId: string, title = '', taxonomy: Exam[] = [], examId = ''): string {
  if (examId) return examId.toLowerCase()
  if (BATCH_COHORT_MAP[batchId]) return BATCH_COHORT_MAP[batchId]
  const hay = `${batchId} ${title}`.toLowerCase()
  return taxonomy.find((t) => hay.includes(t.id.toLowerCase()) || hay.includes(t.short.toLowerCase()))?.id || ''
}

export function Materials({ cohortLock }: { cohortLock?: string } = {}) {
  const { api, busy, run, notify, confirm, data, activeCohort } = useStudio()
  const scopeCohort = cohortLock ?? activeCohort
  const isSuper = data.role === 'Super Admin'

  const [catalog, setCatalog] = useState<Catalog>()
  const [error, fail] = useState('')
  const [revision, reload] = useState(0)
  const [filterTab, setFilterTab] = useState<'all' | 'regular' | 'crash' | 'free' | 'paid'>('all')
  const [nameQuery, setNameQuery] = useState('')
  const [idQuery, setIdQuery] = useState('')
  const [examFilter, setExamFilter] = useState('all')
  const [modeFilter, setModeFilter] = useState('all')
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [editingBatch, setEditingBatch] = useState<Batch | 'new' | null>(null)
  const [openBatchId, setOpenBatchId] = useState<string | null>(null)
  const [openBatchTab, setOpenBatchTab] = useState<BatchTab>('overview')

  useEffect(() => {
    let active = true
    fail('')
    api<Catalog>('materials')
      .then((d) => {
        if (!active) return
        setCatalog(d)
        // Faculty jumps straight into first batch PDF shelf
        if (!isSuper && d.batches[0]) {
          setOpenBatchId(d.batches[0].id)
          setOpenBatchTab('pdfs')
        }
      })
      .catch((e) => active && fail(errorText(e)))
    return () => {
      active = false
    }
  }, [api, revision, isSuper])

  useEffect(() => {
    if (!openMenuId) return
    const close = () => setOpenMenuId(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [openMenuId])

  const refresh = () => reload((n) => n + 1)

  const filteredBatches = useMemo(() => {
    if (!catalog) return []
    const nq = nameQuery.toLowerCase().trim()
    const iq = idQuery.toLowerCase().trim()
    return catalog.batches.filter((b) => {
      const prog = batchCohort(b.id, b.title, data.taxonomy, b.examId)
      if (scopeCohort && prog !== scopeCohort) return false
      if (!scopeCohort && examFilter !== 'all' && prog !== examFilter) return false
      if (modeFilter !== 'all' && (b.batchMode || 'ONLINE') !== modeFilter) return false
      if (filterTab === 'regular' && (b.batchType || 'REGULAR') !== 'REGULAR') return false
      if (filterTab === 'crash' && !['CRASH_COURSE', 'E_BATCH', 'WEBINAR'].includes(b.batchType || '')) return false
      if (filterTab === 'free' && (b.price ?? 0) > 0) return false
      if (filterTab === 'paid' && (b.price ?? 0) === 0) return false
      if (nq && !`${b.title} ${b.subName || ''} ${b.faculty || ''} ${b.category || ''}`.toLowerCase().includes(nq)) return false
      if (iq && !`${b.id} ${b.batchCode || ''}`.toLowerCase().includes(iq)) return false
      return true
    })
  }, [catalog, scopeCohort, examFilter, modeFilter, filterTab, nameQuery, idQuery, data.taxonomy])

  if (error) {
    return (
      <div className="notice">
        {error} <Button onClick={refresh}>Retry</Button>
      </div>
    )
  }
  if (!catalog) return <Spinner />

  const activeBatch = openBatchId ? catalog.batches.find((b) => b.id === openBatchId) : undefined
  if (activeBatch) {
    return (
      <>
        <BatchWorkspace
          batch={activeBatch}
          allBatches={catalog.batches}
          catalog={catalog}
          initialTab={openBatchTab}
          back={() => setOpenBatchId(null)}
          onEdit={() => setEditingBatch(activeBatch)}
          onUpdated={(updated) =>
            setCatalog((prev) =>
              prev ? { ...prev, batches: prev.batches.map((b) => (b.id === updated.id ? updated : b)) } : prev,
            )
          }
          refreshCatalog={refresh}
        />
        {editingBatch && (
          <BatchEditorModal
            initial={editingBatch === 'new' ? null : editingBatch}
            taxonomy={data.taxonomy}
            defaultExam={scopeCohort || data.taxonomy[0]?.id || 'ssc'}
            close={() => setEditingBatch(null)}
            onSave={async (payload) => {
              const res = await api<{ batch: Batch }>('admin/batches', 'POST', payload)
              notify('Batch updated')
              setEditingBatch(null)
              setCatalog((prev) =>
                prev ? { ...prev, batches: prev.batches.map((b) => (b.id === res.batch.id ? res.batch : b)) } : prev,
              )
            }}
          />
        )}
      </>
    )
  }

  return (
    <div className="stack">
      {/* Pen & Pencil exact pill tabs on canvas */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="pp-pill-bar">
          {(
            [
              ['all', `Batches (${catalog.batches.length})`],
              ['regular', 'Regular'],
              ['crash', 'Crash / E-Batch'],
              ['free', 'Free'],
              ['paid', 'Paid'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="pill-tab"
              aria-pressed={filterTab === id}
              onClick={() => setFilterTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {isSuper && (
          <button
            type="button"
            className="pp-btn-pink !h-9 !px-4 !text-[13px]"
            onClick={() => setEditingBatch('new')}
          >
            <Plus size={15} /> Create Batch
          </button>
        )}
      </div>

      {/* Pen & Pencil exact white filter boxes ON canvas ABOVE table card */}
      <div className="pp-filter-row !mb-0">
        <div className="pp-filter-box flex-1 max-w-[260px]">
          <Search size={15} className="text-muted-foreground shrink-0" />
          <input
            type="search"
            aria-label="Search by Name"
            placeholder="Search by Name"
            value={nameQuery}
            onChange={(e) => setNameQuery(e.target.value)}
          />
        </div>
        <div className="pp-filter-box flex-1 max-w-[230px]">
          <input
            type="search"
            aria-label="Search by Batch ID"
            placeholder="Search by Batch ID / Code"
            value={idQuery}
            onChange={(e) => setIdQuery(e.target.value)}
          />
        </div>
        {!scopeCohort && (
          <div className="pp-filter-box w-auto min-w-[160px]">
            <select aria-label="Filter by Program" value={examFilter} onChange={(e) => setExamFilter(e.target.value)}>
              <option value="all">All Programs</option>
              {data.taxonomy.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.short}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="pp-filter-box w-auto min-w-[140px]">
          <select aria-label="Filter by Mode" value={modeFilter} onChange={(e) => setModeFilter(e.target.value)}>
            <option value="all">All Modes</option>
            <option value="ONLINE">ONLINE</option>
            <option value="OFFLINE">OFFLINE</option>
            <option value="HYBRID">HYBRID</option>
          </select>
        </div>
      </div>

      {/* Pen & Pencil exact flat white Batches Table */}
      <section className="pp-card-flat overflow-visible">
        <div className="pp-table-toolbar">
          <span className="text-xs text-muted-foreground tabular-nums">
            {filteredBatches.length ? `1 – ${filteredBatches.length} of ${filteredBatches.length}` : '0 of 0'}
          </span>
          <button type="button" className="pp-refresh-btn" onClick={refresh} disabled={busy}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {!filteredBatches.length ? (
          <div className="p-6">
            <Empty title="No matching batches found">
              <p className="text-xs max-w-md">
                Create structured batches for Banking, Railway, Teaching, School, JEE, NEET, SSC or UPSC.
              </p>
              {isSuper && (
                <button type="button" className="pp-btn-pink !h-9 !px-4" onClick={() => setEditingBatch('new')}>
                  <Plus size={15} /> Create Batch
                </button>
              )}
            </Empty>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-12">S.No.</th>
                  <th className="min-w-[200px]">Title</th>
                  <th>Sub Name</th>
                  <th>Program</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Type</th>
                  <th>Mode</th>
                  <th>Price</th>
                  <th>Plans</th>
                  <th className="text-right w-14">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBatches.map((b, idx) => {
                  const prog = batchCohort(b.id, b.title, data.taxonomy, b.examId).toUpperCase() || 'GEN'
                  const menuOpen = openMenuId === b.id
                  const flipUp = filteredBatches.length > 3 && idx >= filteredBatches.length - 2
                  return (
                    <tr key={b.id}>
                      <td className="text-muted-foreground tabular-nums">{idx + 1}.</td>
                      <td>
                        <button
                          type="button"
                          className="text-left group"
                          onClick={() => {
                            setOpenBatchId(b.id)
                            setOpenBatchTab('overview')
                          }}
                        >
                          <div className="font-semibold text-foreground group-hover:underline underline-offset-2 flex items-center gap-1.5">
                            {b.title}
                            {b.config?.markNew && (
                              <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-[var(--pp-pink)] text-white font-bold">
                                NEW
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                            {b.batchCode || b.id}
                          </div>
                        </button>
                      </td>
                      <td className="text-xs text-muted-foreground max-w-[160px] truncate">
                        {b.subName || b.category || '—'}
                      </td>
                      <td>
                        <span className="chip uppercase text-[11px]">{prog}</span>
                      </td>
                      <td className="text-xs tabular-nums whitespace-nowrap">{b.startDate || '—'}</td>
                      <td className="text-xs tabular-nums whitespace-nowrap">{b.endDate || '—'}</td>
                      <td className="text-xs font-medium whitespace-nowrap">{b.batchType || 'REGULAR'}</td>
                      <td className="text-xs text-muted-foreground">{b.batchMode || 'ONLINE'}</td>
                      <td className="tabular-nums font-medium">
                        {(b.price ?? 0) > 0 ? `₹${b.price}` : <span className="text-emerald-600">Free</span>}
                      </td>
                      <td className="tabular-nums text-xs">{b.plans?.length || 0}</td>
                      <td className="text-right relative">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Actions for ${b.title}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setOpenMenuId(menuOpen ? null : b.id)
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
                              ['Open Batch', FolderOpen, () => { setOpenBatchId(b.id); setOpenBatchTab('overview') }],
                              ...(isSuper
                                ? [
                                    ['Edit Batch', Pencil, () => setEditingBatch(b)] as const,
                                    ['Open Plans', CreditCard, () => { setOpenBatchId(b.id); setOpenBatchTab('plans') }] as const,
                                  ]
                                : []),
                              ['Manage PDFs', FileText, () => { setOpenBatchId(b.id); setOpenBatchTab('pdfs') }],
                              [
                                'Copy Batch ID',
                                Copy,
                                () => {
                                  navigator.clipboard?.writeText(b.id)
                                  notify('Batch ID copied')
                                },
                              ],
                              [
                                'Copy Batch Code',
                                Copy,
                                () => {
                                  navigator.clipboard?.writeText(b.batchCode || b.id)
                                  notify('Batch Code copied')
                                },
                              ],
                              ...(isSuper
                                ? [
                                    [
                                      'Clone Batch',
                                      GitFork,
                                      () =>
                                        run(async () => {
                                          const cloneId = `${b.id}-copy-${Math.floor(100 + Math.random() * 899)}`
                                          await api('admin/batches', 'POST', {
                                            ...b,
                                            id: cloneId,
                                            batchCode: '',
                                            title: `${b.title} (Copy)`,
                                          })
                                          notify('Batch cloned')
                                          refresh()
                                        }),
                                    ] as const,
                                    [
                                      'Delete Batch',
                                      Trash2,
                                      async () => {
                                        if (
                                          await confirm(
                                            `Delete "${b.title}"?`,
                                            'Only batches without published PDFs or active purchases can be deleted.',
                                            'Delete batch',
                                          )
                                        ) {
                                          run(async () => {
                                            await api('admin/batches/' + encodeURIComponent(b.id), 'DELETE')
                                            notify('Batch deleted')
                                            refresh()
                                          })
                                        }
                                      },
                                      true,
                                    ] as const,
                                  ]
                                : []),
                            ].map(([label, Icon, fn, danger]) => {
                              const Ico = Icon as typeof Copy
                              return (
                                <button
                                  key={label as string}
                                  type="button"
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
                                  <Ico size={15} /> {label as string}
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
        )}
      </section>

      {/* Pen & Pencil signature bottom-right Pink + FAB */}
      {isSuper && (
        <button
          type="button"
          className="fab-btn fixed right-5 bottom-5 z-30"
          title="Create new batch"
          aria-label="Create new batch"
          onClick={() => setEditingBatch('new')}
        >
          <Plus size={24} />
        </button>
      )}

      {editingBatch && (
        <BatchEditorModal
          initial={editingBatch === 'new' ? null : editingBatch}
          taxonomy={data.taxonomy}
          defaultExam={scopeCohort || data.taxonomy[0]?.id || 'ssc'}
          close={() => setEditingBatch(null)}
          onSave={async (payload) => {
            await api('admin/batches', 'POST', payload)
            notify(editingBatch === 'new' ? 'Batch created' : 'Batch updated')
            setEditingBatch(null)
            refresh()
          }}
        />
      )}
    </div>
  )
}
