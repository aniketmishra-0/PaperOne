import { canRead, readPaperSmart, type OcrMode } from './readScans'
import { Review } from './Review'
import { FormulaEditorModal, MathText } from './FormulaEditor'
import { useEffect, useState, useRef } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  UploadCloud,
  Plus,
  Trash2,
  Check,
  Download,
  ImagePlus,
  Clock3,
  FileCheck2,
  Copy,
  ArrowUp,
  ArrowDown,
  Pencil,
  Table2,
  LayoutList,
  GitFork,
  Pause,
  Play,
  RotateCcw,
  Sigma,
  History,
  Square,
} from 'lucide-react'
import { useStudio, Button, Pick, TextField, Field, Textarea, Toggle, Spinner, Stepper } from './ui'
import {
  detailsProblem,
  fromPublished,
  cloneDraft,
  paperVersion,
  issues,
  kinds,
  templates,
  modes,
  languages,
  question,
  blank,
  publish,
  readDraft,
  saveDraft,
  subjects,
  type Draft,
  type Meta,
  type Question,
  type ImageUrl,
} from './paper'
import { download } from './Manage'
import { imageData, importFiles, template, milestoneTemplate } from './import'

const stages = ['Basic details', 'Timing & language', 'Questions & upload', 'Review & publish']
const levels = { Easy: 'Easy', Moderate: 'Moderate', Hard: 'Hard' }
const questionTypes: Record<string, string> = {
  mcq: 'Single Choice (MCQ)',
  multiCorrect: 'Multiple Correct',
  numeric: 'Numeric / Integer',
  assertionReason: 'Assertion & Reason',
  matchFollowing: 'Match the Following',
  passage: 'Comprehension / Passage',
}
export function Create({ testId }: { testId: string }) {
  const {
    data: { taxonomy, tests, storagePending },
    go,
    patch,
    notify,
    run,
    busy,
    confirm,
    api,
    activeCohort,
  } = useStudio()
  const [autoRead, setAutoRead] = useState(() => localStorage.getItem('paperadmin.readScans') !== '0')
  const [ocrMode, setOcrMode] = useState<OcrMode>(() => {
    const saved = localStorage.getItem('paperadmin.ocrMode')
    return saved === 'server_ocr' || saved === 'local_mac' ? saved : 'auto'
  })
  const [mathOcr, setMathOcr] = useState(() => localStorage.getItem('paperadmin.mathOcr') !== '0')
  const [localWorkerOnline, setLocalWorkerOnline] = useState<boolean | null>(null)
  const [jobHistory, setJobHistory] = useState<
    Array<{
      id: string
      title: string
      mode: string
      status: string
      totalItems: number
      completedItems: number
      matchedItems: number
      reviewItems: number
      failedItems: number
      createdAt: string
    }>
  >([])
  const [showHistory, setShowHistory] = useState(false)
  const [scanProgress, setScanProgress] = useState<{
    done: number
    total: number
    matched: number
    needsReview: number
    failed: number
    etaSeconds: number | null
    paused: boolean
    jobId?: string
  } | null>(null)
  const pauseRef = useRef(false)
  const isClone = testId.startsWith('clone:')
  const openQuestions = testId.startsWith('qs:')
  const sourceId = isClone ? testId.slice(6) : openQuestions ? testId.slice(3) : testId
  const exam =
    (activeCohort && taxonomy.find((t) => t.id === activeCohort)?.id) ||
    taxonomy.find((t) => t.id === 'ssc')?.id ||
    taxonomy[0]?.id
  const [original] = useState(() => (!isClone && sourceId ? tests.find((t) => t.id === sourceId) : undefined))
  const [cloneSource] = useState(() => (isClone ? tests.find((t) => t.id === sourceId) : undefined))
  const key = isClone
    ? 'clone:' + sourceId
    : testId
      ? 'edit:' + testId
      : activeCohort
        ? 'current:' + activeCohort
        : 'current'
  const [problem, showProblem] = useState('')
  const [draft, set] = useState<Draft>(),
    [saved, status] = useState(''),
    [step, move] = useState(openQuestions ? 2 : 0),
    [index, pick] = useState(0),
    [qView, setQView] = useState<'form' | 'table'>('form'),
    [qFilter, setQFilter] = useState<'all' | 'issues' | 'ready'>('all'),
    [info, inform] = useState('')
  const current = useRef<Draft | undefined>(undefined)
  const dirty = useRef(false)
  const reading = useRef(false)
  const stopAfterCurrent = useRef(false)
  const [scanning, setScanning] = useState(false)
  function persist() {
    const snapshot = current.current
    if (!snapshot || !dirty.current) return
    dirty.current = false
    saveDraft(snapshot, key)
      .then(() => {
        if (current.current === snapshot) status('Saved on this device')
      })
      .catch(() => {
        dirty.current = true
        status('Draft not saved. Check device storage.')
      })
  }
  useEffect(() => {
    let active = true
    async function restore() {
      if (isClone && !cloneSource) throw Error('Source test to clone was not found.')
      if (!isClone && testId && !original) throw Error('This test is no longer published.')
      const version = original ? await paperVersion(original) : undefined
      const published = cloneSource
        ? cloneDraft(cloneSource)
        : original
          ? { ...fromPublished(original), version }
          : blank(exam)
      let message = cloneSource
        ? 'Cloned draft — update title & publish'
        : original
          ? 'Editing a published test'
          : 'Local draft'
      const saved = await readDraft(key).catch(() => {
        message = 'Local storage unavailable'
        return undefined
      })
      if (!active) return
      if (saved && saved.version === version && (!original || saved.meta.id === original.id)) {
        set({
          ...saved,
          meta: { ...blank(exam).meta, ...saved.meta },
          drafts: (saved.drafts || []).map((q) => ({ ...question(), ...q })),
          sectionTimes: saved.sectionTimes || {},
          optionalSections: saved.optionalSections || [],
        })
        status('Saved on this device')
      } else {
        set(published)
        status(saved?.version ? 'Newer published version loaded' : message)
      }
    }
    restore().catch((e) => {
      if (active) showProblem(e.message)
    })
    const hide = () => {
      if (document.hidden) persist()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', persist)
    return () => {
      active = false
      reading.current = false
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', persist)
      persist()
    }
  }, [])
  useEffect(() => {
    const id = setTimeout(persist, 360)
    return () => clearTimeout(id)
  }, [draft])
  const loadStatus = () => {
    api<{ localWorkerOnline: boolean }>('admin/import/status', 'GET')
      .then((res) => setLocalWorkerOnline(Boolean(res.localWorkerOnline)))
      .catch(() => setLocalWorkerOnline(false))
  }
  const loadHistory = () => {
    api<{ jobs: typeof jobHistory }>('admin/import/jobs?limit=15', 'GET')
      .then((res) => setJobHistory(res.jobs || []))
      .catch(() => {})
  }
  useEffect(() => {
    loadStatus()
  }, [])
  if (problem)
    return (
      <section className="surface stack">
        <p role="alert">{problem}</p>
        <Button onClick={() => go('library')}>Back to test library</Button>
      </section>
    )
  if (!draft) return <Spinner />
  const { meta: m, drafts: qs, sectionTimes, optionalSections = [] } = draft
  const existingSections = [
    ...new Set(tests.map((t) => (t.categorySection || t.seriesTitle || '').trim()).filter(Boolean)),
  ].sort()
  const update = (delta: Partial<Draft>) => {
    const d = { ...draft, ...delta }
    set(d)
    current.current = d
    dirty.current = true
    status('Saving…')
  }
  const meta = (fields: Partial<Meta>) => update({ meta: { ...m, ...fields } })
  const edit = (delta: Partial<Question>) =>
    update({ drafts: qs.map((q, i) => (index === i ? {
      ...q, ...delta, _approval: undefined,
      _scan: q._scan && {...q._scan,edited:true},
      ...(q.img && 'img' in delta && !q.sourceImage ? {sourceImage:q._originalimg || q.img}:{}),
      ...(q.expImg && 'expImg' in delta && !q.sourceSolution ? {sourceSolution:q._originalexpImg || q.expImg}:{}),
    } : q)) })
  const moveQ = (from: number, to: number) => {
    if (to < 0 || to >= qs.length) return
    const nextList = [...qs]
    const [item] = nextList.splice(from, 1)
    nextList.splice(to, 0, item)
    update({ drafts: nextList })
    pick(to)
  }
  const duplicateQ = (i: number) => {
    const copy = { ...qs[i], _approval: undefined, opts: [...qs[i].opts], optImgs: [...qs[i].optImgs] }
    const nextList = [...qs]
    nextList.splice(i + 1, 0, copy)
    update({ drafts: nextList })
    pick(i + 1)
  }
  const family = taxonomy.find((t) => t.id === m.exam),
    sections = subjects(qs)
  const next = (i: number) => {
    const issue = detailsProblem(m)
    if (i && issue) {
      notify(issue)
      return
    }
    if (i && !family) {
      notify('Choose a valid exam.')
      return
    }
    move(i)
    window.scrollTo(0, 0)
  }
  const errors = issues(draft, storagePending),
    invalid = errors.filter(Boolean).length
  const total = +qs.reduce((sum, q) => sum + Number(q.marks ?? m.marks), 0).toFixed(2)
  function add() {
    update({ drafts: [...qs, question(qs.at(-1)?.subj)] })
    pick(qs.length)
  }

  const read = (rows: Question[], save: (snapshot: Question[]) => void, title?: string) => {
    reading.current = true
    stopAfterCurrent.current = false
    pauseRef.current = false
    setScanning(true)
    return readPaperSmart(rows, api, {
      mode: ocrMode,
      mathOcr,
      language: m.language || 'auto',
      title: title || m.title || 'Smart Import',
      shouldPause: () => pauseRef.current,
      shouldStop: () => stopAfterCurrent.current || !reading.current,
      progress: ({ done, total, matched, needsReview, failed, etaSeconds, snapshot, notice, jobId }) => {
        if (!reading.current) return false
        setScanProgress({ done, total, matched, needsReview, failed, etaSeconds, paused: pauseRef.current, jobId })
        const eta = etaSeconds != null ? ` · ~${etaSeconds}s left` : ''
        inform(`${notice || 'OneAI Smart Import'} · ${done}/${total}${eta} · ${matched} matched · ${needsReview} review${failed ? ` · ${failed} failed` : ''}`)
        if (done && (done % 5 === 0 || done === total)) save([...snapshot])
        if (stopAfterCurrent.current) return false
      },
    }).finally(() => {
      setScanning(false)
      pauseRef.current = false
      loadHistory()
    })
  }
  function loadFiles(list: FileList | null) {
    const files = Array.from(list || [])
    if (!files.length || busy) return
    run(async () => {
      const { rows: imported, title, skipped } = await importFiles(files)
      const save = (rows: Question[]) => update({
        drafts: [...qs, ...rows],
        meta: {
          ...m,
          title: m.title || title,
          marks: rows[0].marks ?? m.marks,
          neg: rows[0].negativeMarks ?? m.neg,
        },
      })
      save(imported)
      pick(qs.length)
      let message = ''
      if (autoRead && imported.some((q) => canRead(q, true))) {
        persist()
        const result = await read(imported, save, title || m.title)
        if (!reading.current) return
        save(result.rows)
        message = result.message
      }
      inform(
        'Imported ' +
          imported.length +
          ' questions' +
          (skipped ? ' · Skipped ' + skipped + ' invalid rows' : '') + message,
      )
    })
  }
  const text = (key: Exclude<keyof Meta, 'id' | 'isPro'>, label: string, options = {}) => (
    <TextField
      label={label}
      value={m[key]}
      change={(s) => meta({ [key]: s })}
      data-key={key}
      {...options}
    />
  )
  const submit = async () => {
    if (
      !(await confirm(
        original ? 'Update this published test?' : 'Publish this test?',
        m.title +
          ' · ' +
          qs.length +
          ' questions · ' +
          (m.schedule ? new Date(m.schedule).toLocaleString() : 'Available immediately'),
        original ? 'Update test' : 'Publish test',
      ))
    )
      return
    run(async () => {
      const ready = { ...draft, meta: { ...m, id: m.id || 'adm-' + crypto.randomUUID() } } as Draft
      update(ready)
      persist()
      const { test } = await publish(ready, api, original)
      patch({ tests: [test, ...tests.filter((t) => t.id !== test.id)] })
      const cleared = blank(exam)
      current.current = cleared
      dirty.current = false
      set(cleared)
      inform('')
      pick(0)
      move(0)
      try {
        await saveDraft(cleared, key)
        notify(original ? 'Test updated' : 'Test published')
      } catch {
        notify('Test published. Local draft could not be cleared.')
      }
      go('library')
    })
  }
  return (
    <div className="stack">
      <section className="surface !p-4 sm:!px-6 sm:!py-4 stack !gap-3">
        <div className="pair">
          <div className="flex-1 min-w-[260px]">
            <Stepper items={stages} active={step} select={(i) => !busy && next(i)} />
          </div>
          <div className="rowline shrink-0">
            <p className="text-xs" role="status">
              {saved}
            </p>
            {scanning && <Button variant="outline" size="sm" onClick={()=>{
              stopAfterCurrent.current=true
              inform('Finishing current check. Remaining scans will stay as images.')
            }}>Stop after current</Button>}
            <Button
              size="sm"
              disabled={busy}
              variant="ghost"
              onClick={async () => {
                if (
                  await confirm(
                    'Reset this draft?',
                    'This clears the questions and details saved in this browser. Published tests stay available.',
                    'Reset draft',
                  )
                ) {
                  update(original ? { ...fromPublished(original), version: draft.version } : blank(exam))
                  move(0)
                  pick(0)
                  inform('')
                }
              }}
            >
              Reset draft
            </Button>
          </div>
        </div>
      </section>
      <div className="twopane">
        <fieldset disabled={busy} className="stack min-w-0">
          {step === 0 ? (
            <div className="stack">
              <section className="stack surface">
                <div className="pair border-b pb-3">
                  <div>
                    <h2>Test identity</h2>
                    <p className="text-xs mt-0.5">Name, exam target, and student instructions.</p>
                  </div>
                  {!original && !isClone && activeCohort && (
                    <span className="chip text-xs font-semibold">
                      Cohort: {taxonomy.find((t) => t.id === activeCohort)?.short || activeCohort.toUpperCase()}
                    </span>
                  )}
                  {m.clonedFrom && (
                    <span className="chip text-xs">
                      <GitFork size={12} /> Cloned from: {m.clonedFrom}
                    </span>
                  )}
                </div>
                {text('title', 'Test title *', {
                  placeholder: 'e.g. Milestone Test - 03 · Triangles & Heron’s Formula',
                  maxLength: 200,
                })}
                <div className="duo">
                  <Pick
                    label="Exam *"
                    value={m.exam}
                    options={Object.fromEntries(taxonomy.map((t) => [t.id, t.short]))}
                    change={(exam) => meta({ exam, subExam: '', tier: '' })}
                  />
                  <Pick label="Test type *" value={m.cat} options={kinds} change={(cat) => meta({ cat })} />
                  <Pick
                    label="Difficulty level *"
                    value={m.level}
                    options={levels}
                    change={(level) => meta({ level })}
                  />
                  {text('categorySection', 'Category section', {
                    list: 'cat-sections',
                    placeholder: 'e.g. Milestone Test Series, Daily Quiz',
                    maxLength: 80,
                  })}
                  <datalist id="cat-sections">
                    {existingSections.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
                <Field label="Student instructions / description">
                  <Textarea
                    value={m.desc}
                    rows={3}
                    maxLength={2000}
                    data-key="desc"
                    onChange={(e) => meta({ desc: e.target.value })}
                    placeholder="Topics, marking instructions and tips in English or Hindi"
                  />
                </Field>
                <p className="-mt-3 text-xs text-right">{m.desc.length} / 2000</p>
              </section>

              <section className="stack surface">
                <div className="border-b pb-3">
                  <h2>Series metadata, tags &amp; syllabus (optional)</h2>
                  <p className="text-xs mt-0.5">Optional exam sub-tags, shift info, display order, and student syllabus.</p>
                </div>
                <div className="duo">
                  {text('seriesTitle', 'Series name', { maxLength: 120 })}
                  {text('subExam', 'Sub-exam', { list: 'sub-exams', maxLength: 40 })}
                  {text('tier', 'Stage', { list: 'tiers', maxLength: 40 })}
                  {text('yearTag', 'Year', { maxLength: 20 })}
                  {text('shiftTag', 'Shift', { maxLength: 60 })}
                  {text('displayOrder', 'Display order', { type: 'number', min: 0, step: 1 })}
                </div>
                <datalist id="sub-exams">
                  {family?.subExams.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </datalist>
                <datalist id="tiers">
                  {family?.stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </datalist>
                <Field label="Syllabus">
                  <Textarea
                    value={m.syllabus || ''}
                    rows={3}
                    maxLength={1000}
                    onChange={(e) => meta({ syllabus: e.target.value })}
                    placeholder="Chapters or topics covered in this test"
                  />
                </Field>
              </section>

              <div className="surface !py-4 pair">
                <Button variant="outline" onClick={() => go('library')}>
                  <ArrowLeft size={15} /> Back to library
                </Button>
                <div className="rowline !gap-4">
                  <span className="hidden sm:inline text-xs text-muted-foreground tabular-nums">
                    {qs.length} questions · {m.mins || '—'} min · +{m.marks} / −{m.neg}
                  </span>
                  <button type="button" className="pp-btn-pink" onClick={() => next(1)}>
                    Save &amp; Next <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            </div>
          ) : step === 1 ? (
            <div className="stack">
              <section className="stack surface">
                <div className="border-b pb-3">
                  <h2>Timing, language &amp; scoring scheme</h2>
                  <p className="text-xs mt-0.5">
                    Configure exam template, delivery mode, language, total duration, marking defaults, and publish schedule.
                  </p>
                </div>
                <div className="duo">
                  <Pick
                    label="Template / Pattern"
                    value={m.template || 'Standard'}
                    options={templates}
                    change={(template) => meta({ template })}
                  />
                  <Pick
                    label="Mode"
                    value={m.mode || 'ONLINE'}
                    options={modes}
                    change={(mode) => meta({ mode })}
                  />
                  <Pick
                    label="Language *"
                    value={m.language || 'Bilingual'}
                    options={languages}
                    change={(language) => meta({ language })}
                  />
                  {text('mins', 'Duration (minutes) *', { type: 'number', min: 1, max: 720 })}
                  {text('marks', 'Default positive marks (+)', { type: 'number', min: 0.01, step: 0.25 })}
                  {text('neg', 'Default negative marks (−)', { type: 'number', min: 0, step: 0.25 })}
                  {text('schedule', 'Opens at (local time)', { type: 'datetime-local' })}
                </div>
                <div className="rounded-xl border bg-muted/30 p-4">
                  <Toggle
                    label="Pass Pro only"
                    sub="Restrict this test to paid Pass Pro students."
                    checked={m.isPro}
                    change={(isPro) => meta({ isPro })}
                  />
                </div>
              </section>

              <section className="stack surface">
                <div className="border-b pb-3">
                  <h2>Sections &amp; sectional timers</h2>
                  <p className="text-xs mt-0.5">
                    Sections are grouped automatically from question subjects. Add optional timers or mark optional sections.
                  </p>
                </div>
                {sections.length > 0 ? (
                  <div className="space-y-3">
                    {sections.map((name) => {
                      const secCount = qs.filter((q) => (q.subj.trim() || 'General') === name).length
                      const isOpt = optionalSections.includes(name)
                      return (
                        <div
                          key={name}
                          className="grid sm:grid-cols-[1fr_150px_auto] gap-3 items-center rounded-xl border p-3.5 bg-slate-50/70 dark:bg-slate-900/40"
                        >
                          <div>
                            <div className="font-semibold text-sm">{name}</div>
                            <div className="text-xs text-muted-foreground">
                              {secCount} question{secCount === 1 ? '' : 's'}
                            </div>
                          </div>
                          {sections.length > 1 ? (
                            <TextField
                              label=""
                              aria-label={`${name} timer minutes`}
                              type="number"
                              min={1}
                              placeholder="Timer (min)"
                              value={Object.hasOwn(sectionTimes, name) ? sectionTimes[name] : ''}
                              change={(v) => {
                                const values = { ...sectionTimes }
                                if (!v) delete values[name]
                                else values[name] = +v
                                update({ sectionTimes: values })
                              }}
                            />
                          ) : (
                            <span className="text-xs text-muted-foreground">Single section</span>
                          )}
                          <label className="rowline !gap-2 text-xs cursor-pointer whitespace-nowrap font-medium">
                            <input
                              type="checkbox"
                              className="size-4 accent-indigo-600"
                              checked={isOpt}
                              onChange={(e) => {
                                const nextOpt = e.target.checked
                                  ? [...new Set([...optionalSections, name])]
                                  : optionalSections.filter((s) => s !== name)
                                update({ optionalSections: nextOpt })
                              }}
                            />
                            Optional section
                          </label>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-xs">
                    Add or bulk-upload questions in the next step to configure per-section timers and optional sections.
                  </p>
                )}
              </section>

              <div className="surface !py-4 pair">
                <Button variant="outline" onClick={() => next(0)}>
                  <ArrowLeft size={15} /> Basic details
                </Button>
                <button type="button" className="pp-btn-pink" onClick={() => next(2)}>
                  Save &amp; Add Questions <ArrowRight size={15} />
                </button>
              </div>
            </div>
          ) : step === 2 ? (
            <>
              <section className="surface stack">
                <div className="pair">
                  <h2>Questions &amp; quick upload</h2>
                  <div className="rowline !gap-2 flex-wrap">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full border-indigo-300 text-indigo-700 dark:border-indigo-800 dark:text-indigo-300"
                      onClick={() => go('bulk', 0, original?.id || '')}
                    >
                      <UploadCloud size={14} /> Open Bulk Upload
                    </Button>
                    <div className="flex rounded-lg border p-0.5 bg-muted/40">
                      <button
                        type="button"
                        aria-label="Editor view"
                        aria-pressed={qView === 'form'}
                        onClick={() => setQView('form')}
                        className={'px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 ' + (qView === 'form' ? 'bg-[var(--card)] shadow text-foreground' : 'text-muted-foreground')}
                      >
                        <LayoutList size={14} /> Editor
                      </button>
                      <button
                        type="button"
                        aria-label="Table view"
                        aria-pressed={qView === 'table'}
                        onClick={() => setQView('table')}
                        className={'px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 ' + (qView === 'table' ? 'bg-[var(--card)] shadow text-foreground' : 'text-muted-foreground')}
                      >
                        <Table2 size={14} /> Table
                      </button>
                    </div>
                    <Button variant="outline" onClick={add}>
                      <Plus size={15} />
                      Add manually
                    </Button>
                  </div>
                </div>
                <div className="well stack p-4 !gap-3.5 border border-zinc-300/70 dark:border-zinc-700/70">
                  <div className="pair">
                    <div>
                      <strong className="text-sm">OneAI Smart Import</strong>
                      <p className="text-xs text-muted-foreground">
                        Automatic layout detection, diagram cropping, math formula LaTeX-OCR & independent verification.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const nextOpen = !showHistory
                        setShowHistory(nextOpen)
                        if (nextOpen) loadHistory()
                      }}
                    >
                      <History size={13} /> History
                    </Button>
                  </div>
                  <Toggle
                    label="Convert scanned questions automatically on import"
                    checked={autoRead}
                    change={(on) => {
                      setAutoRead(on)
                      localStorage.setItem('paperadmin.readScans', on ? '1' : '0')
                    }}
                  />
                  {autoRead && (
                    <>
                      <div className="grid sm:grid-cols-3 gap-2">
                        {(
                          [
                            ['auto', 'Auto mode', 'OneAI + CPU OCR fallback'],
                            ['server_ocr', 'Server OCR only', 'Stays on PaperOne server'],
                            [
                              'local_mac',
                              'Local Mac worker',
                              localWorkerOnline ? 'Worker online' : 'Queue for Mac worker',
                            ],
                          ] as const
                        ).map(([id, label, desc]) => (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={ocrMode === id}
                            onClick={() => {
                              setOcrMode(id)
                              localStorage.setItem('paperadmin.ocrMode', id)
                              if (id === 'local_mac') loadStatus()
                            }}
                            className={
                              'text-left p-2.5 rounded-xl border transition-all ' +
                              (ocrMode === id
                                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
                                : 'bg-background hover:bg-muted border-border')
                            }
                          >
                            <div className="text-xs font-semibold flex items-center gap-1.5">
                              {label}
                              {id === 'local_mac' && (
                                <span
                                  className={
                                    'inline-block size-2 rounded-full ' +
                                    (localWorkerOnline ? 'bg-emerald-500' : 'bg-zinc-400')
                                  }
                                />
                              )}
                            </div>
                            <div
                              className={
                                'text-[11px] mt-0.5 ' +
                                (ocrMode === id ? 'opacity-80' : 'text-muted-foreground')
                              }
                            >
                              {desc}
                            </div>
                          </button>
                        ))}
                      </div>
                      <Toggle
                        label="Mathematical OCR (Pix2Tex / LaTeX-OCR per formula region)"
                        checked={mathOcr}
                        change={(on) => {
                          setMathOcr(on)
                          localStorage.setItem('paperadmin.mathOcr', on ? '1' : '0')
                        }}
                      />
                    </>
                  )}
                  {scanProgress && scanProgress.total > 0 && (
                    <div className="space-y-2 pt-2 border-t">
                      <div className="pair text-xs">
                        <span className="tabular-nums font-medium">
                          {scanProgress.paused ? 'Paused · ' : ''}
                          {scanProgress.done} / {scanProgress.total} processed
                          {scanProgress.etaSeconds != null && !scanProgress.paused
                            ? ` · ~${scanProgress.etaSeconds}s remaining`
                            : ''}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {scanProgress.matched} matched · {scanProgress.needsReview} review
                          {scanProgress.failed ? ` · ${scanProgress.failed} failed` : ''}
                        </span>
                      </div>
                      <progress
                        className="w-full h-2 accent-zinc-900 dark:accent-zinc-100"
                        max={scanProgress.total}
                        value={scanProgress.done}
                      />
                      {scanning && (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              pauseRef.current = !pauseRef.current
                              setScanProgress((prev) => (prev ? { ...prev, paused: pauseRef.current } : prev))
                            }}
                          >
                            {scanProgress.paused ? <Play size={12} /> : <Pause size={12} />}
                            {scanProgress.paused ? 'Resume' : 'Pause'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              stopAfterCurrent.current = true
                              inform('Stopping after current question. Converted results are kept.')
                            }}
                          >
                            <Square size={12} /> Stop
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                  {autoRead && !scanning && qs.some((q) => canRead(q, true)) && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          run(async () => {
                            const result = await read(qs, (drafts) => update({ drafts }))
                            if (!reading.current) return
                            update({ drafts: result.rows })
                            inform('Smart Import' + result.message)
                          })
                        }
                      >
                        Convert remaining scans
                      </Button>
                      {qs.some((q) => q.verificationStatus === 'processing_failed') && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            run(async () => {
                              const target = qs.map((q) =>
                                q.verificationStatus === 'processing_failed'
                                  ? { ...q, verificationStatus: undefined }
                                  : q,
                              )
                              const result = await read(target, (drafts) => update({ drafts }))
                              if (!reading.current) return
                              update({ drafts: result.rows })
                              inform('Retried failed' + result.message)
                            })
                          }
                        >
                          <RotateCcw size={13} /> Retry failed
                        </Button>
                      )}
                    </div>
                  )}
                  {showHistory && (
                    <div className="border-t pt-3 space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Recent import jobs
                      </h3>
                      {!jobHistory.length ? (
                        <p className="text-xs text-muted-foreground">No queued background jobs yet.</p>
                      ) : (
                        <div className="space-y-1.5 max-h-40 overflow-auto">
                          {jobHistory.map((j) => (
                            <div key={j.id} className="flex items-center justify-between gap-2 text-xs p-2 rounded-lg border bg-background">
                              <div className="min-w-0">
                                <div className="font-medium truncate">{j.title}</div>
                                <div className="text-muted-foreground">
                                  {j.mode} · {j.completedItems}/{j.totalItems} · {j.status}
                                </div>
                              </div>
                              {j.failedItems > 0 && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    run(async () => {
                                      await api(`admin/import/jobs/${j.id}/retry_failed`, 'POST', {})
                                      loadHistory()
                                    })
                                  }
                                >
                                  Retry failed
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    Excel answer keys, marks, negative marking, and option order stay locked. Diagrams are preserved as image crops while text and math stay editable.
                  </p>
                </div>
                <label
                  className="well flex flex-col gap-2 items-center p-6 text-center cursor-pointer focus-within:ring-1 border-2 border-dashed border-border hover:border-primary/50 transition-colors"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    loadFiles(e.dataTransfer.files)
                  }}
                >
                  <input
                    aria-label="Import questions"
                    className="sr-only"
                    type="file"
                    accept=".xlsx,.csv,.tsv,.zip,.txt,image/*"
                    multiple
                    onChange={(e) => {
                      loadFiles(e.target.files)
                      e.target.value = ''
                    }}
                  />
                  {busy ? <Spinner /> : <UploadCloud />}
                  <strong>{busy ? 'Working…' : 'Drop Excel (.xlsx) + Images (.zip) together'}</strong>
                  <span className="text-muted-foreground text-xs">
                    Supports PenPencil / Milestone Excel + ZIP, Standard CSV/TSV, or numbered images (q1.png, q1_sol.png)
                  </span>
                </label>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => download(template, 'paperone_standard_template.csv')}
                    >
                      <Download size={14} />
                      Standard CSV format
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => download(milestoneTemplate, 'paperone_milestone_format.csv')}
                    >
                      <Download size={14} />
                      Milestone Excel format
                    </Button>
                  </div>
                  <details>
                    <summary className="text-xs">Upload rules</summary>
                    <p className="mt-2 text-xs max-w-md">
                      Select the Excel sheet and images ZIP together. For numbered files, use q1.png, q1_a.png and q1_sol.png with answers.csv. Milestone format matches images by filename inside the sheet.
                    </p>
                  </details>
                </div>
                {storagePending && (
                  <p className="notice text-xs">
                    Text tests can go live. Publishing images requires a Google Drive connection.
                  </p>
                )}
                {info && <p role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{info}</p>}
                {!!qs.length && (
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                    <div className="flex gap-1.5 flex-wrap">
                      {(
                        [
                          ['all', `All (${qs.length})`],
                          ['issues', `Needs review (${invalid})`],
                          ['ready', `Ready (${qs.length - invalid})`],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          className="pill-tab"
                          aria-pressed={qFilter === id}
                          onClick={() => setQFilter(id)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {qView === 'form' && (
                      <div className="min-w-[220px]">
                        <Pick
                          label=""
                          aria-label="Jump to question"
                          value={String(index)}
                          options={Object.fromEntries(
                            qs
                              .map((q, i) => ({ q, i, err: errors[i] }))
                              .filter(({ err }) =>
                                qFilter === 'all' ? true : qFilter === 'issues' ? !!err : !err,
                              )
                              .map(({ q, i, err }) => [
                                i,
                                'Q' + (i + 1) + ' · ' + (err || q.subj || 'Ready'),
                              ]),
                          )}
                          change={(i) => pick(+i)}
                        />
                      </div>
                    )}
                  </div>
                )}
              </section>
              {qView === 'table' && qs.length > 0 && (
                <section className="surface !p-0 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Q#</th>
                          <th className="min-w-[220px]">Question</th>
                          <th>Subject</th>
                          <th>+Marks</th>
                          <th>−Marks</th>
                          <th>Answer</th>
                          <th>Status</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {qs
                          .map((q, i) => ({ q, i, err: errors[i] }))
                          .filter(({ err }) =>
                            qFilter === 'all' ? true : qFilter === 'issues' ? !!err : !err,
                          )
                          .map(({ q, i, err }) => (
                            <tr key={i}>
                              <td className="tabular-nums font-medium">{i + 1}</td>
                              <td className="max-w-[300px]">
                                <div className="truncate font-medium">{q.q || (q.img ? 'Image question' : '—')}</div>
                                {q.chapter && <div className="text-xs text-muted-foreground">{q.chapter}</div>}
                              </td>
                              <td className="whitespace-nowrap">{q.subj || 'General'}</td>
                              <td className="tabular-nums">+{q.marks ?? m.marks}</td>
                              <td className="tabular-nums">−{q.negativeMarks ?? m.neg}</td>
                              <td>
                                <span className="chip text-[11px]">{q.ans >= 0 ? 'ABCDEF'[q.ans] : '—'}</span>
                              </td>
                              <td>
                                <span
                                  className={
                                    'chip text-[11px] ' +
                                    (err
                                      ? 'bg-destructive/15 text-destructive'
                                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300')
                                  }
                                >
                                  {err || 'Ready'}
                                </span>
                              </td>
                              <td className="text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-0.5">
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    title="Edit"
                                    onClick={() => {
                                      pick(i)
                                      setQView('form')
                                    }}
                                  >
                                    <Pencil size={14} />
                                  </Button>
                                  <Button size="icon" variant="ghost" title="Move up" disabled={i === 0} onClick={() => moveQ(i, i - 1)}>
                                    <ArrowUp size={14} />
                                  </Button>
                                  <Button size="icon" variant="ghost" title="Move down" disabled={i === qs.length - 1} onClick={() => moveQ(i, i + 1)}>
                                    <ArrowDown size={14} />
                                  </Button>
                                  <Button size="icon" variant="ghost" title="Duplicate" onClick={() => duplicateQ(i)}>
                                    <Copy size={14} />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    title="Remove"
                                    onClick={async () => {
                                      if (
                                        await confirm(
                                          'Remove question ' + (i + 1) + '?',
                                          'This only changes your local draft.',
                                          'Remove',
                                        )
                                      ) {
                                        update({ drafts: qs.filter((_, n) => n !== i) })
                                        pick(Math.max(0, Math.min(index, qs.length - 2)))
                                      }
                                    }}
                                  >
                                    <Trash2 size={14} />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
              {qView === 'form' && qs[index] && (
                <QuestionForm
                  q={qs[index]}
                  index={index}
                  edit={edit}
                  remove={async () => {
                    if (
                      await confirm(
                        'Remove question ' + (index + 1) + '?',
                        'This only changes your local draft.',
                        'Remove',
                      )
                    ) {
                      update({ drafts: qs.filter((_, i) => index !== i) })
                      pick(Math.max(0, index - 1))
                    }
                  }}
                  next={index + 1 === qs.length ? add : () => pick(index + 1)}
                  last={index + 1 === qs.length}
                  previous={() => pick(index - 1)}
                />
              )}
              <section className="surface !py-4 !px-5 pair">
                <div className="text-xs text-muted-foreground">
                  <strong className="text-foreground">{sections.length || 1} section{sections.length === 1 ? '' : 's'}</strong> · Default marks: <strong className="text-foreground">+{m.marks} / −{m.neg}</strong> · Individual question marks take priority.
                </div>
                <Button size="sm" variant="outline" onClick={() => next(1)}>
                  Edit timers &amp; defaults
                </Button>
              </section>
              <div className="surface !py-4 pair">
                <Button variant="outline" onClick={() => next(1)}>
                  <ArrowLeft size={15} /> Timing &amp; language
                </Button>
                <button type="button" className="pp-btn-pink" onClick={() => next(3)}>
                  Review &amp; Publish <ArrowRight size={15} />
                </button>
              </div>
            </>
          ) : (
            <section className="surface stack">
              {qs.length ? <Review draft={draft} errors={errors} index={index} pick={pick}
                edit={()=>{setQView('form');setQFilter('all');next(2);requestAnimationFrame(()=>document.getElementById('question-text')?.scrollIntoView({block:'center'}))}}
                replace={row=>{update({drafts:qs.map((q,i)=>i===index?row:q)});persist()}} />
                : <p>Add questions before publishing.</p>}
              <div className="pair">
                <Button variant="outline" onClick={() => next(2)}>
                  <ArrowLeft size={15} /> Questions
                </Button>
                <button type="button" className="pp-btn-pink" disabled={!!invalid || !qs.length || !family} onClick={submit}>
                  {busy ? <Spinner /> : <FileCheck2 size={15} />}
                  {original ? 'Update test' : 'Publish test'}
                </button>
              </div>
            </section>
          )}
        </fieldset>
        <aside className="stack xl:sticky xl:top-5">
          <section className="surface stack">
            <div className="pair">
              <h2>Student preview</h2>
              <span className="chip">{m.isPro ? 'Pass Pro' : 'Free'}</span>
            </div>
            <div className="ink p-6 stack">
              <div className="text-xs text-white/70">
                {family?.short} · {kinds[m.cat]} · {m.template || 'Standard'}
              </div>
              <h2 className="text-2xl">{m.title || 'Your test title'}</h2>
              <div className="rowline text-xs flex-wrap">
                <Clock3 size={15} />
                {m.mins} min · {m.level} · {m.mode || 'ONLINE'} · {m.language || 'Bilingual'}
              </div>
            </div>
            <div className="grid grid-cols-2 divide-x text-center">
              <div>
                <b className="text-xl">{qs.length}</b>
                <p>Questions</p>
              </div>
              <div>
                <b className="text-xl">{total}</b>
                <p>Marks</p>
              </div>
            </div>
            {m.categorySection && (
              <div className="text-xs text-muted-foreground">
                Section: <b className="text-foreground">{m.categorySection}</b>
              </div>
            )}
            <p className="whitespace-pre-wrap border-t pt-4">
              {m.desc || 'Your description will appear here.'}
            </p>
            {m.syllabus && (
              <div className="border-t pt-3 text-xs">
                <b className="block mb-1">Syllabus</b>
                <p className="whitespace-pre-wrap">{m.syllabus}</p>
              </div>
            )}
            {m.schedule && <p>Opens {new Date(m.schedule).toLocaleString()}</p>}
          </section>
          {qs.length > 0 && (
            <div className="surface stack">
              <div className="pair">
                <h3>Answer key</h3>
                <p>
                  {qs.filter((q) => q.ans >= 0).length} / {qs.length}
                </p>
              </div>
              <div className="flex gap-2 flex-wrap max-h-48 overflow-auto">
                {qs.map((q, i) => (
                  <Button
                    title={errors[i] || 'Edit answer'}
                    disabled={busy}
                    size="sm"
                    key={i}
                    variant={errors[i] ? 'outline' : 'default'}
                    onClick={() => {
                      pick(i)
                      next(2)
                    }}
                  >
                    {i + 1} · {'ABCDEF'[q.ans] || '—'}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
function Picture({ label, url, change }: { label: string; url?: ImageUrl; change: (v: ImageUrl) => void }) {
  const { run } = useStudio()
  return (
    <div>
      {url && <img className="max-h-64 rounded-xl mb-2" alt={label} src={url} />}
      <div className="rowline">
        <label className="rowline cursor-pointer text-xs font-medium focus-within:ring-1">
          <ImagePlus size={16} />
          {url ? 'Replace' : 'Add'} {label}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) run(async () => change(await imageData(file)))
              e.target.value = ''
            }}
          />
        </label>
        {url && (
          <Button size="sm" variant="ghost" onClick={() => change(null)}>
            Remove
          </Button>
        )}
      </div>
    </div>
  )
}
function QuestionForm({
  q,
  index,
  edit,
  remove,
  next,
  previous,
  last,
}: {
  q: Question
  index: number
  edit: (q: Partial<Question>) => void
  remove: () => void
  next: () => void
  previous: () => void
  last: boolean
}) {
  const [formulaFor, setFormulaFor] = useState<{ kind: 'q' | 'exp' | 'opt'; optIdx?: number; initial: string } | null>(null)
  const insertFormula = (latex: string, wrap: 'inline' | 'display' | 'raw') => {
    const out = wrap === 'display' ? `\\[${latex}\\]` : wrap === 'inline' ? `$${latex}$` : latex
    if (!formulaFor) return
    if (formulaFor.kind === 'q') edit({ q: q.q ? `${q.q} ${out}` : out })
    else if (formulaFor.kind === 'exp') edit({ exp: q.exp ? `${q.exp}\n${out}` : out })
    else if (formulaFor.kind === 'opt' && formulaFor.optIdx !== undefined) {
      edit({ opts: q.opts.map((v, n) => (n === formulaFor.optIdx ? out : v)) })
    }
  }
  const [qLang, setQLang] = useState<'en' | 'hi'>('en')
  return (
    <div className="stack">
      {formulaFor && (
        <FormulaEditorModal
          initialLatex={formulaFor.initial}
          onInsert={insertFormula}
          onClose={() => setFormulaFor(null)}
        />
      )}

      {/* Card 1: Basic Details (Pen & Pencil Add Question Style) */}
      <section className="surface stack !gap-4">
        <div className="pair border-b pb-3">
          <div className="rowline !gap-2.5">
            <span className="size-8 rounded-lg bg-indigo-600 text-white text-xs font-bold grid place-items-center shrink-0">
              Q{index + 1}
            </span>
            <div>
              <h2>Basic Details</h2>
              <p className="text-xs">Type, subject, chapter, marks and difficulty for Question {index + 1}.</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="text-destructive" onClick={remove}>
            <Trash2 size={14} /> Remove
          </Button>
        </div>
        <div className="duo">
          <Pick
            label="Question Type"
            value={q.questionType || 'mcq'}
            options={questionTypes}
            change={(t) => edit({ questionType: t as Question['questionType'], type: t as Question['questionType'] })}
          />
          <Pick
            label="Difficulty level"
            options={{ '': 'Use test difficulty', ...levels }}
            value={q.difficulty || ''}
            change={(difficulty) => edit({ difficulty })}
          />
          <TextField label="Subject" data-q="subj" value={q.subj} change={(subj) => edit({ subj })} />
          <TextField label="Chapter" value={q.chapter || ''} change={(chapter) => edit({ chapter })} />
          <TextField
            label="Positive marks (+)"
            type="number"
            min={0.01}
            step={0.25}
            placeholder="Use default"
            value={q.marks ?? ''}
            change={(s) => edit({ marks: s === '' ? undefined : Number(s) })}
          />
          <TextField
            label="Negative marks (−)"
            type="number"
            min={0}
            step={0.25}
            placeholder="Use default"
            value={q.negativeMarks ?? ''}
            change={(s) => edit({ negativeMarks: s === '' ? undefined : Number(s) })}
          />
        </div>
      </section>

      {/* Card 2: Comprehension / Passage (conditional) */}
      {(q.questionType === 'passage' || q.passageText || q.passageId || q.passageImage) && (
        <section className="surface stack !gap-3.5">
          <h2 className="border-b pb-2.5">Comprehension / Passage Content</h2>
          <TextField
            label="Passage / Comprehension ID"
            value={q.passageId || ''}
            placeholder="e.g. PASS-01"
            change={(passageId) => edit({ passageId })}
          />
          <Field label="Passage text">
            <Textarea
              rows={3}
              value={q.passageText || ''}
              onChange={(e) => edit({ passageText: e.target.value })}
            />
          </Field>
          <Picture
            url={q.passageImage || null}
            label="passage image"
            change={(passageImage) => edit({ passageImage })}
          />
        </section>
      )}

      {/* Card 3: Question Content */}
      <section className="surface stack !gap-4">
        <div className="pair border-b pb-3">
          <h2>Question Content</h2>
          <div className="pp-pill-bar">
            <button
              type="button"
              className="pill-tab !h-7 !text-[11px]"
              aria-pressed={qLang === 'en'}
              onClick={() => setQLang('en')}
            >
              English
            </button>
            <button
              type="button"
              className="pill-tab !h-7 !text-[11px]"
              aria-pressed={qLang === 'hi'}
              onClick={() => setQLang('hi')}
            >
              Hindi
            </button>
          </div>
        </div>

        {(q.sourceImage || q.sourceSolution) && (
          <details className="well p-3.5">
            <summary className="text-xs font-semibold">Check OneAI text against original scans</summary>
            <div className="grid sm:grid-cols-2 gap-3 mt-3">
              {q.sourceImage && (
                <div className="space-y-2">
                  <div className="eyebrow">Original question scan</div>
                  <img src={q.sourceImage} alt="Original question" className="max-w-full rounded-lg border bg-white" />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      edit({
                        img: q.sourceImage,
                        q: '',
                        opts: q.opts.map((_, i) => String.fromCharCode(65 + i)),
                        optImgs: q.opts.map(() => null),
                      })
                    }
                  >
                    Restore question scan
                  </Button>
                </div>
              )}
              {q.sourceSolution && (
                <div className="space-y-2">
                  <div className="eyebrow">Original solution scan</div>
                  <img src={q.sourceSolution} alt="Original solution" className="max-w-full rounded-lg border bg-white" />
                  <Button size="sm" variant="outline" onClick={() => edit({ expImg: q.sourceSolution, exp: '' })}>
                    Restore solution scan
                  </Button>
                </div>
              )}
            </div>
          </details>
        )}

        {qLang === 'en' ? (
          <>
            <Field label="Question text (English)">
              <Textarea id="question-text" rows={4} value={q.q} onChange={(e) => edit({ q: e.target.value })} />
            </Field>
            {q.q && (q.q.includes('$') || q.q.includes('\\[')) && (
              <div className="well p-3 text-sm">
                <div className="eyebrow mb-1">Math preview</div>
                <MathText text={q.q} />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setFormulaFor({ kind: 'q', initial: '' })}>
                <Sigma size={14} /> Open Formula Editor
              </Button>
            </div>
            <details>
              <summary className="text-xs">Quick math symbols</summary>
              <div className="flex flex-wrap mt-2 gap-1">
                {['∫', '∑', '√', 'x²', 'α', 'β', 'θ', 'π', 'Δ', '→', '≤', '≥', '≠', 'ε₀', 'Ω', 'μ'].map((s) => (
                  <Button key={s} variant="outline" size="icon" className="size-8" onClick={() => edit({ q: q.q + ' ' + s })}>
                    {s}
                  </Button>
                ))}
              </div>
            </details>
          </>
        ) : (
          <Field label="Question in Hindi">
            <Textarea rows={4} value={q.textHi || ''} onChange={(e) => edit({ textHi: e.target.value })} />
          </Field>
        )}

        <div className="pt-2 border-t flex flex-wrap items-center gap-3">
          <Picture
            url={q.img}
            label="question image"
            change={(img) => edit({ img, _originalimg: undefined, _visualQuestion: undefined })}
          />
          {(q._originalimg || q._originalexpImg) && (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                edit({
                  img: q._originalimg || q.img,
                  expImg: q._originalexpImg || q.expImg,
                  _originalimg: undefined,
                  _originalexpImg: undefined,
                })
              }
            >
              Restore margins
            </Button>
          )}
        </div>
      </section>

      {/* Card 4: Options & Answer Key */}
      <section className="surface stack !gap-4">
        <div className="pair border-b pb-3">
          <div>
            <h2>Answer Choices &amp; Correct Key</h2>
            <p className="text-xs">Click the letter badge (A–{'ABCDEF'[q.opts.length - 1]}) to mark the correct answer.</p>
          </div>
          {q.opts.length < 6 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => edit({ opts: [...q.opts, ''], optImgs: [...q.optImgs, null] })}
            >
              <Plus size={13} /> Add option
            </Button>
          )}
        </div>
        {q.opts.map((o, i) => {
          const isAns = q.ans === i
          return (
            <div
              key={i}
              className={
                'rounded-xl border p-3.5 space-y-2.5 transition-colors ' +
                (isAns ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/25' : 'bg-slate-50/50 dark:bg-slate-900/30')
              }
            >
              <div className="rowline !gap-2">
                <button
                  type="button"
                  aria-pressed={isAns}
                  aria-label={'Correct answer ' + 'ABCDEF'[i]}
                  onClick={() => edit({ ans: isAns ? -1 : i })}
                  className={
                    'size-9 rounded-lg text-xs font-bold grid place-items-center shrink-0 transition-colors border ' +
                    (isAns
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-background text-foreground border-border hover:border-indigo-400')
                  }
                >
                  {'ABCDEF'[i]}
                </button>
                {qLang === 'en' ? (
                  <TextField
                    label=""
                    aria-label={'Option ' + 'ABCDEF'[i]}
                    data-option={i}
                    value={o}
                    placeholder={'Option ' + 'ABCDEF'[i]}
                    change={(s) => edit({ opts: q.opts.map((v, n) => (n === i ? s : v)) })}
                  />
                ) : (
                  <TextField
                    label=""
                    aria-label={'Hindi option ' + 'ABCDEF'[i]}
                    value={q.optionsHi?.[i] || ''}
                    placeholder={'Hindi option ' + 'ABCDEF'[i]}
                    change={(value) => {
                      const rows = q.opts.map((_, n) => (n === i ? value : q.optionsHi?.[n] || ''))
                      edit({ optionsHi: rows.some(Boolean) ? rows : undefined })
                    }}
                  />
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  title={'Formula editor for Option ' + 'ABCDEF'[i]}
                  onClick={() => setFormulaFor({ kind: 'opt', optIdx: i, initial: o })}
                >
                  <Sigma size={14} />
                </Button>
                {q.opts.length > 2 && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-muted-foreground hover:text-destructive"
                    title={'Remove option ' + 'ABCDEF'[i]}
                    onClick={() =>
                      edit({
                        opts: q.opts.filter((_, n) => n !== i),
                        optImgs: q.optImgs.filter((_, n) => n !== i),
                        ans: q.ans === i ? -1 : q.ans > i ? q.ans - 1 : q.ans,
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </Button>
                )}
              </div>
              {o && /[$\\√∛∜∠△≅°⁰-⁹₀-₉→⇌πθλμΩΔ]/.test(o) && (
                <div className="pl-11 text-sm">
                  <MathText text={o} />
                </div>
              )}
              <div className="pl-11">
                <Picture
                  label={'option ' + 'ABCDEF'[i] + ' image'}
                  url={q.optImgs[i]}
                  change={(url) => edit({ optImgs: q.optImgs.map((v, n) => (n === i ? url : v)) })}
                />
              </div>
            </div>
          )
        })}
      </section>

      {/* Card 5: Question Solution */}
      <section className="surface stack !gap-4">
        <h2 className="border-b pb-2.5">Question Solution</h2>
        <Field label="Explanation / step-by-step solution">
          <Textarea rows={4} value={q.exp} onChange={(e) => edit({ exp: e.target.value })} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setFormulaFor({ kind: 'exp', initial: '' })}>
            <Sigma size={14} /> Insert solution formula
          </Button>
        </div>
        {q.exp && /[$\\√∛∜∠△≅°⁰-⁹₀-₉→⇌πθλμΩΔ]/.test(q.exp) && (
          <div className="well p-3 text-sm">
            <div className="eyebrow mb-1">Solution math preview</div>
            <MathText text={q.exp} />
          </div>
        )}
        <Picture
          label="solution image"
          url={q.expImg}
          change={(expImg) => edit({ expImg, _originalexpImg: undefined, _visualSolution: undefined })}
        />
      </section>

      <div className="surface !py-3.5 pair">
        <Button variant="outline" disabled={!index} onClick={previous}>
          <ArrowLeft size={15} /> Previous
        </Button>
        <Button onClick={next}>
          {last ? 'Add another question' : 'Next question'}
          <ArrowRight size={15} />
        </Button>
      </div>
    </div>
  )
}
