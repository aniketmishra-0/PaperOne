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
} from 'lucide-react'
import { useStudio, Button, Pick, TextField, Field, Textarea, Toggle, Spinner, Rail } from './ui'
import {
  detailsProblem,
  issues,
  kinds,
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
import { imageData, importFiles, template } from './import'

const stages = ['1  Details', '2  Questions', '3  Review']
const levels = { Easy: 'Easy', Moderate: 'Moderate', Hard: 'Hard' }
export function Create() {
  const {
    data: { taxonomy, tests, storagePending },
    go,
    patch,
    notify,
    run,
    busy,
    confirm,
    api,
  } = useStudio()
  const exam = taxonomy.find((t) => t.id === 'ssc')?.id || taxonomy[0]?.id
  const [draft, set] = useState<Draft>(),
    [saved, status] = useState(''),
    [step, move] = useState(0),
    [index, pick] = useState(0),
    [info, inform] = useState('')
  const current = useRef<Draft | undefined>(undefined)
  const dirty = useRef(false)
  function persist() {
    const snapshot = current.current
    if (!snapshot || !dirty.current) return
    dirty.current = false
    saveDraft(snapshot)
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
    readDraft()
      .then((d) => {
        if (!active) return
        set(
          d
            ? {
                meta: { ...blank(exam).meta, ...d.meta },
                drafts: (d.drafts || []).map((q) => ({ ...question(), ...q })),
                sectionTimes: d.sectionTimes || {},
              }
            : blank(exam),
        )
        status(d ? 'Saved on this device' : 'Local draft')
      })
      .catch(() => {
        set(blank(exam))
        status('Local storage unavailable')
      })
    const hide = () => {
      if (document.hidden) persist()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', persist)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', persist)
      persist()
    }
  }, [])
  useEffect(() => {
    const id = setTimeout(persist, 360)
    return () => clearTimeout(id)
  }, [draft])
  if (!draft) return <Spinner />
  const { meta: m, drafts: qs, sectionTimes } = draft
  const update = (delta: Partial<Draft>) => {
    const d = { ...draft, ...delta }
    set(d)
    current.current = d
    dirty.current = true
    status('Saving…')
  }
  const meta = (fields: Partial<Meta>) => update({ meta: { ...m, ...fields } })
  const edit = (delta: Partial<Question>) =>
    update({ drafts: qs.map((q, i) => (index === i ? { ...q, ...delta } : q)) })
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
  function loadFiles(list: FileList | null) {
    const files = Array.from(list || [])
    if (!files.length || busy) return
    run(async () => {
      const { rows, title, skipped } = await importFiles(files)
      update({
        drafts: [...qs, ...rows],
        meta: {
          ...m,
          title: m.title || title,
          marks: rows[0].marks ?? m.marks,
          neg: rows[0].negativeMarks ?? m.neg,
        },
      })
      pick(qs.length)
      inform(
        'Imported ' +
          rows.length +
          ' questions' +
          (skipped ? ' · Skipped ' + skipped + ' invalid rows' : ''),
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
        'Publish this test?',
        m.title +
          ' · ' +
          qs.length +
          ' questions · ' +
          (m.schedule ? new Date(m.schedule).toLocaleString() : 'Available immediately'),
        'Publish test',
      ))
    )
      return
    run(async () => {
      const ready = { ...draft, meta: { ...m, id: m.id || 'adm-' + crypto.randomUUID() } } as Draft
      update(ready)
      persist()
      const { test } = await publish(ready, api)
      patch({ tests: [test, ...tests.filter((t) => t.id !== test.id)] })
      const cleared = blank(exam)
      current.current = cleared
      dirty.current = false
      set(cleared)
      inform('')
      pick(0)
      move(0)
      try {
        await saveDraft(cleared)
        notify('Test published')
      } catch {
        notify('Test published. Local draft could not be cleared.')
      }
      go('library')
    })
  }
  return (
    <div className="stack">
      <div className="pair">
        <Rail items={stages} active={step} select={(i) => !busy && next(i)} />
        <div className="rowline">
          <p className="text-xs" role="status">
            {saved}
          </p>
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
                update(blank(exam))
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
      <div className="twopane">
        <fieldset disabled={busy} className="stack min-w-0">
          {step === 0 ? (
            <section className="stack surface">
              <h2>Test details</h2>
              {text('title', 'Test title', {
                placeholder: 'SSC CGL · Algebra practice',
                maxLength: 200,
              })}
              <Field label="Student description">
                <Textarea
                  value={m.desc}
                  rows={4}
                  maxLength={2000}
                  data-key="desc"
                  onChange={(e) => meta({ desc: e.target.value })}
                  placeholder="Topics, instructions and preparation tips in English or Hindi"
                />
              </Field>
              <p className="-mt-3 text-xs text-right">{m.desc.length} / 2000</p>
              <div className="duo">
                <Pick
                  label="Exam"
                  value={m.exam}
                  options={Object.fromEntries(taxonomy.map((t) => [t.id, t.short]))}
                  change={(exam) => meta({ exam, subExam: '', tier: '' })}
                />
                <Pick label="Test type" value={m.cat} options={kinds} change={(cat) => meta({ cat })} />
                {text('mins', 'Duration (minutes)', { type: 'number', min: 1, max: 720 })}
                <Pick
                  label="Difficulty"
                  value={m.level}
                  options={levels}
                  change={(level) => meta({ level })}
                />
              </div>
              <details className="border-y py-4">
                <summary>Series, stage and schedule</summary>
                <div className="stack mt-5">
                  {text('seriesTitle', 'Series name', { maxLength: 120 })}
                  <div className="duo">
                    {text('subExam', 'Sub-exam', { list: 'sub-exams', maxLength: 40 })}
                    {text('tier', 'Stage', { list: 'tiers', maxLength: 40 })}
                    {text('yearTag', 'Year', { maxLength: 20 })}
                    {text('shiftTag', 'Shift', { maxLength: 60 })}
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
                  {text('schedule', 'Opens at (local time)', { type: 'datetime-local' })}
                  <Toggle label="Pass Pro only" checked={m.isPro} change={(isPro) => meta({ isPro })} />
                </div>
              </details>
              <div className="pair">
                <p>{qs.length} questions</p>
                <Button onClick={() => next(1)}>
                  Questions <ArrowRight />
                </Button>
              </div>
            </section>
          ) : step === 1 ? (
            <>
              <section className="surface stack">
                <div className="pair">
                  <h2>Questions</h2>
                  <Button variant="outline" onClick={add}>
                    <Plus />
                    Add manually
                  </Button>
                </div>
                <label
                  className="well flex flex-col gap-2 items-center p-6 text-center cursor-pointer focus-within:ring-1"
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
                  <strong>{busy ? 'Working…' : 'Choose files or drop them here'}</strong>
                  <span className="text-muted-foreground text-xs">Excel, CSV, TSV, ZIP or images</span>
                </label>
                <div className="pair">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => download(template, 'paperone_template.csv')}
                  >
                    <Download />
                    CSV template
                  </Button>
                  <details>
                    <summary>Import guide</summary>
                    <p className="mt-2">
                      Select the Milestone Excel sheet and ZIP together. For numbered files, use q1.png,
                      q1_a.png and q1_sol.png. Add answers.csv with one question number and A–D answer
                      per row.
                    </p>
                  </details>
                </div>
                {storagePending && (
                  <p className="notice text-xs">
                    Text tests can go live. Publishing images requires a Google Drive connection.
                  </p>
                )}
                {info && <p role="status">{info}</p>}
                {!!qs.length && (
                  <Pick
                    label="Jump to question"
                    value={String(index)}
                    options={Object.fromEntries(
                      qs.map((q, i) => [i, 'Q' + (i + 1) + ' · ' + (errors[i] || q.subj || 'Ready')]),
                    )}
                    change={(i) => pick(+i)}
                  />
                )}
              </section>
              {qs[index] && (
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
              <section className="surface stack">
                <h2>Default marks</h2>
                <div className="duo">
                  {text('marks', 'Correct (+)', { type: 'number', min: 0.01, step: 0.25 })}
                  {text('neg', 'Wrong (−)', { type: 'number', min: 0, step: 0.25 })}
                </div>
                <p>Marks imported for individual questions take priority.</p>
                {sections.length > 1 && (
                  <details>
                    <summary>Section timers (minutes)</summary>
                    <div className="duo mt-3">
                      {sections.map((name) => (
                        <TextField
                          key={name}
                          label={name}
                          type="number"
                          min={1}
                          value={Object.hasOwn(sectionTimes, name) ? sectionTimes[name] : ''}
                          change={(v) => {
                            const values = { ...sectionTimes }
                            if (!v) delete values[name]
                            else values[name] = +v
                            update({ sectionTimes: values })
                          }}
                        />
                      ))}
                    </div>
                  </details>
                )}
              </section>
              <div className="pair">
                <Button variant="outline" onClick={() => next(0)}>
                  <ArrowLeft />
                  Details
                </Button>
                <Button onClick={() => next(2)}>
                  Review test <ArrowRight />
                </Button>
              </div>
            </>
          ) : (
            <section className="surface stack">
              <h2>Review questions</h2>
              <p>
                {!qs.length
                  ? 'Add questions before publishing.'
                  : invalid
                    ? invalid + ' questions need attention.'
                    : 'All answers selected. Verify the answer key before publishing.'}
              </p>
              {qs.map((q, i) => (
                <button
                  className="text-left rowline border-t pt-4"
                  key={i}
                  onClick={() => {
                    pick(i)
                    next(1)
                  }}
                >
                  <span className="chip">{i + 1}</span>
                  {q.img && <img className="size-16 object-contain" src={q.img} alt="Question" />}
                  <span className="flex-1">
                    <b>{q.q || q.subj || 'Image question'}</b>
                    <span className="block text-muted-foreground text-xs mt-1">
                      {errors[i] || 'Answer ' + 'ABCD'[q.ans] + ' · ' + q.opts[q.ans]}
                    </span>
                  </span>
                  <ArrowRight size={15} />
                </button>
              ))}
              <div className="pair">
                <Button variant="outline" onClick={() => next(1)}>
                  Questions
                </Button>
                <Button disabled={!!invalid || !qs.length || !family} onClick={submit}>
                  {busy ? <Spinner /> : <FileCheck2 />}Publish test
                </Button>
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
                {family?.short} · {kinds[m.cat]}
              </div>
              <h2 className="text-2xl">{m.title || 'Your test title'}</h2>
              <div className="rowline text-xs">
                <Clock3 size={15} />
                {m.mins} minutes · {m.level}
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
            <p className="whitespace-pre-wrap border-t pt-4">
              {m.desc || 'Your description will appear here.'}
            </p>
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
                    size="sm"
                    key={i}
                    variant={errors[i] ? 'outline' : 'default'}
                    onClick={() => {
                      pick(i)
                      next(1)
                    }}
                  >
                    {i + 1} · {'ABCD'[q.ans] || '—'}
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
function Picture({
  label,
  url,
  change,
}: {
  label: string
  url?: ImageUrl
  change: (v: ImageUrl) => void
}) {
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
  return (
    <section className="surface stack">
      <div className="pair">
        <h2>Question {index + 1}</h2>
        <Button variant="ghost" onClick={remove}>
          <Trash2 />
          Remove
        </Button>
      </div>
      <div className="duo">
        <TextField label="Subject" data-q="subj" value={q.subj} change={(subj) => edit({ subj })} />
        <TextField label="Chapter" value={q.chapter || ''} change={(chapter) => edit({ chapter })} />
      </div>
      <Field label="Question">
        <Textarea id="question-text" value={q.q} onChange={(e) => edit({ q: e.target.value })} />
      </Field>
      <Picture
        url={q.img}
        label="question image"
        change={(img) => edit({ img, _originalimg: undefined })}
      />
      {(q._originalimg || q._originalexpImg) && (
        <Button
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
      <details>
        <summary>Math symbols</summary>
        <div className="flex flex-wrap mt-2 gap-1">
          {['∫', '∑', '√', 'x²', 'α', 'β', 'θ', 'π', 'Δ', '→', '≤', '≥', '≠', 'ε₀', 'Ω', 'μ'].map(
            (s) => (
              <Button key={s} variant="outline" size="icon" onClick={() => edit({ q: q.q + ' ' + s })}>
                {s}
              </Button>
            ),
          )}
        </div>
      </details>
      <div>
        <h3>Answer choices</h3>
        <p>Select the letter of the correct answer.</p>
      </div>
      {q.opts.map((o, i) => (
        <div key={i}>
          <div className="rowline mb-2">
            <Button
              aria-pressed={q.ans === i}
              className="shrink-0"
              aria-label={'Correct answer ' + 'ABCD'[i]}
              size="icon"
              variant={q.ans === i ? 'default' : 'outline'}
              onClick={() => edit({ ans: q.ans === i ? -1 : i })}
            >
              {'ABCD'[i]}
            </Button>
            <TextField
              label=""
              aria-label={'Option ' + 'ABCD'[i]}
              data-option={i}
              value={o}
              placeholder={'Option ' + 'ABCD'[i]}
              change={(s) => edit({ opts: q.opts.map((v, n) => (n === i ? s : v)) })}
            />
            {q.ans === i && <Check size={16} />}
          </div>
          <Picture
            label={'option ' + 'ABCD'[i] + ' image'}
            url={q.optImgs[i]}
            change={(url) => edit({ optImgs: q.optImgs.map((v, n) => (n === i ? url : v)) })}
          />
        </div>
      ))}
      <Field label="Solution">
        <Textarea value={q.exp} onChange={(e) => edit({ exp: e.target.value })} />
      </Field>
      <Picture
        label="solution image"
        url={q.expImg}
        change={(expImg) => edit({ expImg, _originalexpImg: undefined })}
      />
      <Pick
        label="Difficulty"
        options={{ '': 'Use test difficulty', ...levels }}
        value={q.difficulty || ''}
        change={(difficulty) => edit({ difficulty })}
      />
      <div className="pair">
        <Button variant="outline" disabled={!index} onClick={previous}>
          Previous
        </Button>
        <Button onClick={next}>
          {last ? 'Add question' : 'Next'}
          <ArrowRight />
        </Button>
      </div>
    </section>
  )
}
