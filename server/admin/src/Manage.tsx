import { useState } from 'react'
import { Download, Search, Pencil, Trash2, Plus, ShieldCheck, Send } from 'lucide-react'
import Papa from 'papaparse'
import {
  Button,
  Field,
  Input,
  Textarea,
  TextField,
  Pick,
  Toggle,
  Modal,
  Empty,
  Rail,
  useStudio,
} from './ui'
import { type Paper, type Policy, type Exam, scheduled, count } from './api'
export function download(content: string, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
export function Library({
  initialFilter,
  initialQuery,
}: {
  initialFilter: number
  initialQuery: string
}) {
  const {
    data: { tests },
    patch,
    api,
    run,
    confirm,
    busy,
    go,
    notify,
  } = useStudio()
  const [filter, select] = useState(initialFilter),
    [q, setQ] = useState(initialQuery),
    [item, edit] = useState<Paper | null>(null),
    [text, write] = useState('')
  const rows = tests.filter(
    (t) =>
      (!filter || scheduled(t) === (filter === 2)) &&
      [t.title, t.exam, t.description, t.seriesTitle, t.desc]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  )
  const path = (t: Paper) => 'tests/' + encodeURIComponent(t.id)
  return (
    <section className="surface stack">
      <div className="pair">
        <div className="rowline flex-1 min-w-[190px] relative">
          <Search className="absolute left-3 text-muted-foreground" size={17} />
          <Input
            type="search"
            aria-label="Search tests"
            placeholder="Search title, description or exam"
            value={q}
            className="pl-10"
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Button onClick={() => go('create')}>
          <Plus />
          Create test
        </Button>
      </div>
      <div className="pair">
        <Rail items={['All', 'Published', 'Scheduled']} active={filter} select={select} />
        <p>{rows.length} results</p>
      </div>
      {rows.map((t) => (
        <article key={t.id} className="border-t pt-5 stack">
          <div className="pair">
            <div className="eyebrow">
              {t.exam} · {count(t)} questions · {t.durationMinutes ?? t.mins} min
            </div>
            <span className="chip">
              {scheduled(t) ? 'Opens ' + new Date(t.unlockAt).toLocaleString() : 'Published'}
              {t.isPro ? ' · Pass Pro' : ''}
            </span>
          </div>
          <div>
            <h2>{t.title}</h2>
            <p className="whitespace-pre-wrap mt-1">{t.description ?? t.desc}</p>
          </div>
          <div className="pair">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                edit(t)
                write(t.description ?? t.desc ?? '')
              }}
            >
              <Pencil />
              Edit description
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={async () => {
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
              }}
            >
              <Trash2 />
              Delete
            </Button>
          </div>
        </article>
      ))}
      {!rows.length && (
        <Empty title={tests.length ? 'No matching tests' : 'No tests published yet'}>
          {!!tests.length && (
            <Button
              variant="outline"
              onClick={() => {
                setQ('')
                select(0)
              }}
            >
              Clear filters
            </Button>
          )}
        </Empty>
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
    </section>
  )
}
const rules: [Exclude<keyof Policy, 'tabSwitchLimit'>, string, string][] = [
  ['autoFullscreen', 'Full screen', 'Request full screen when the exam starts.'],
  [
    'blockScreenshots',
    'Screen capture protection',
    'Use capture controls where the device supports them.',
  ],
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
          Android can restrict screen capture. iOS can detect recording. Browser controls depend on
          browser permissions.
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
      {role === 'Super Admin' && <section className="surface stack">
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
      </section>}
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
