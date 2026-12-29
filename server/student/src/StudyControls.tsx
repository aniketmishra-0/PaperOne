import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, Library, Check, ChevronRight, ClipboardList, Home, Play, User, Zap } from 'lucide-react'
const icons = {
  home: Home,
  batches: BookOpen,
  tests: ClipboardList,
  practice: Zap,
  library: Library,
  profile: User,
}
type Tab = keyof typeof icons
type Navigation = { current: Tab; tabs: { id: Tab; label: string }[] }
type Lecture = {
  id: string
  title: string
  ch: string
  subject: string
  live: boolean
  done: boolean
  dur: string
}
type Plan = {
  target: HTMLElement
  lectures: Lecture[]
  subject: string
  chapter: string
  hi: boolean
  filter: (s: string, c: string) => void
  play: (id: string) => void
}
function useStudyEvent<T>(event: string) {
  const [value, set] = useState<T>()
  useEffect(() => {
    function update(e: Event) {
      set((e as CustomEvent<T>).detail)
    }
    window.addEventListener(event, update)
    return () => window.removeEventListener(event, update)
  }, [event])
  return value
}
export function StudyNav() {
  const nav = useStudyEvent<Navigation>('study:navigation')
  return (
    <>
      {nav?.tabs.map(({ id, label }) => {
        const Icon = icons[id],
          active = id === nav.current
        return (
          <button
            key={id}
            onClick={() => window.setTab(id)}
            data-tab={id}
            aria-current={active ? 'page' : undefined}
            className={'nav-btn ' + (active ? 'is-active' : '')}
          >
            <Icon size={16} />
            <span>{label}</span>
          </button>
        )
      })}
    </>
  )
}
export function StudyLessons() {
  const plan = useStudyEvent<Plan | null>('study:lectures')
  if (!plan) return null
  const { lectures, subject, chapter, hi, filter, play, target } = plan
  const subjects = Array.from(new Set(lectures.map((l) => l.subject)))
  const group = lectures.filter((l) => !subject || subject === l.subject)
  const chapters = Array.from(new Set(group.map((l) => l.ch)))
  const rows = group.filter((l) => !chapter || chapter === l.ch)
  const completed = rows.filter((l) => l.done).length
  return createPortal(
    <>
      <section className="soft-card study-body lesson-plan">
        {subjects.length > 1 && (
          <div className="lesson-subjects">
            {['', ...subjects].map((s) => (
              <button
                key={s}
                value={s}
                className={'result-filter ' + (subject === s ? 'soft-raised' : '')}
                aria-pressed={subject === s}
                onClick={() => filter(s, '')}
              >
                {s || (hi ? 'सभी विषय' : 'All subjects')}
              </button>
            ))}
          </div>
        )}
        <div className="pair">
          {chapters.length > 1 ? (
            <select
              aria-label={hi ? 'अध्याय' : 'Chapter'}
              value={chapter}
              onChange={(e) => filter(subject, e.target.value)}
            >
              <option value="">
                {hi ? 'सभी अध्याय' : 'All chapters'} ({chapters.length})
              </option>
              {chapters.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          ) : (
            <strong>{chapters[0] || (hi ? 'अभी कोई क्लास नहीं है' : 'No classes yet')}</strong>
          )}
          <small>
            {completed}/{rows.length} {hi ? 'पूरे' : 'complete'}
          </small>
        </div>
        <progress
          className="lecture-progress"
          aria-label={hi ? 'पूरे' : 'Completed lectures'}
          value={completed}
          max={rows.length || 1}
        />
      </section>
      {rows.map((l) => (
        <button
          key={l.id}
          onClick={() => play(l.id)}
          className="w-full text-left soft-card soft-tap rounded-[24px] p-4 flex items-center gap-3 cursor-pointer"
        >
          <div className="soft-well w-11 h-11 rounded-full flex items-center justify-center shrink-0">
            {l.done ? <Check size={18} /> : <Play size={16} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-bold muted-text">
              {l.live && (hi ? 'आगामी · ' : 'Upcoming · ')}
              {l.subject} · {l.ch}
            </div>
            <div className="text-[14px] font-bold main-text">{l.title}</div>
            <div className="text-[11.5px] sub-text">
              {l.dur} · {l.done ? (hi ? 'पूरा हुआ' : 'Completed') : hi ? 'लेक्चर' : 'Lecture'}
            </div>
          </div>
          <ChevronRight size={16} />
        </button>
      ))}
    </>,
    target,
  )
}
