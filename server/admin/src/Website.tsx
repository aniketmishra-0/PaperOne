import { imageData } from './import'
import { Folders } from './Folders'
import {
  ArrowLeft,
  Redo2,
  FolderOpen,
  Eye,
  EyeOff,
  Layers,
  ChevronDown,
  ChevronUp,
  Globe,
  PanelLeft,
  Settings2,
} from 'lucide-react'
import { useEffect, useState, useRef } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Monitor,
  Smartphone,
  Moon,
  Sun,
  Plus,
  Trash2,
  Undo2,
  RotateCcw,
} from 'lucide-react'
import {
  siteFields,
  emptySite,
  homeSections,
  defaultOrder,
  defaultArtwork,
  defaultShortcutCount,
  destinations,
  type Destination,
  type Language,
  type SiteCopy,
} from '../../src/site-copy'
import { useStudio, Button, Field, Pick, Input, Textarea, Toggle, Spinner } from './ui'
import { errorText } from './api'

type State = {
  courses: { id: string; title: string }[]
  revision: number
  layout: { website?: SiteCopy }
  canUndo: boolean
}
const groups = Array.from(new Set(Object.values(siteFields).map((row) => row[0])))
const storageKey = 'paperone.website.draft.1'
const route = 'admin/layout'

export function Website() {
  const { api } = useStudio()
  const [initial, load] = useState<State>()
  const [error, setError] = useState('')
  useEffect(() => {
    api<State>(route)
      .then(load)
      .catch((e) => setError(errorText(e)))
  }, [api])
  if (!initial) return error ? <p role="alert">{error}</p> : <Spinner />
  return <Editor initial={initial} />
}
function Editor({ initial }: { initial: State }) {
  const { api, busy, run, confirm, notify, go } = useStudio()
  const [live, update] = useState(initial)
  const [copy, setCopy] = useState<SiteCopy>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null')
      if (saved?.revision === initial.revision && saved.copy?.faq) return saved.copy
    } catch {}
    return initial.layout.website || emptySite()
  })
  const [group, pick] = useState<string>(location.hash === '#folders' ? 'Folders' : 'Hero')
  const [pane, show] = useState(location.hash === '#folders' ? 'Content' : 'Sections')
  const [folder, open] = useState('')
  const [command, send] = useState<{ value: string }>()
  const consumed = useRef<{ value: string } | undefined>(undefined)
  const [future, redo] = useState<SiteCopy[]>([])
  const [fullscreen, focus] = useState(false)
  const sequence = copy.sections || homeSections
  function choose(name: string) {
    pick(name)
    show('Content')
    focus(false)
    document.querySelector('.site-props')?.scrollTo(0, 0)
  }
  function rearrange(i: number, d: number) {
    const next = sequence.slice()
    next.splice(i + d, 0, ...next.splice(i, 1))
    edit({ ...copy, sections: next })
  }
  function toggle(key: string) {
    edit({
      ...copy,
      hidden: copy.hidden.includes(key) ? copy.hidden.filter((k) => k !== key) : [...copy.hidden, key],
    })
  }
  const [locale, language] = useState<Language>('en')
  const [history, remember] = useState<SiteCopy[]>([])
  const [saved, save] = useState(true)
  const changed = JSON.stringify(copy) !== JSON.stringify(live.layout.website || emptySite())
  const faq = copy.faq[locale]
  const order = copy.order || defaultOrder
  function reorder(i: number, d: number) {
    const rows = order.slice()
    rows.splice(i + d, 0, ...rows.splice(i, 1))
    edit({ ...copy, order: rows })
  }
  function edit(next: SiteCopy) {
    redo([])
    remember((last) => [...last.slice(-49), copy])
    setCopy(next)
  }
  function editFAQ(rows: typeof faq) {
    edit({ ...copy, faq: { ...copy.faq, [locale]: rows } })
  }
  function move(i: number, d: number) {
    const next = faq.slice()
    next.splice(i + d, 0, ...next.splice(i, 1))
    editFAQ(next)
  }
  useEffect(() => {
    try {
      if (changed) localStorage.setItem(storageKey, JSON.stringify({ revision: live.revision, copy }))
      else localStorage.removeItem(storageKey)
      save(true)
    } catch {
      save(false)
    }
  }, [live, copy, changed])
  async function publish() {
    const missing = copy.resources?.find(
      (r) => !r.title.trim() || (r.kind === 'note' ? !r.body.trim() : r.kind !== 'folder' && !r.target),
    )
    if (missing) {
      choose('Folders')
      open(missing.parent)
      send({ value: 'fix:' + missing.id })
      notify('Complete each folder, note or resource before publishing.')
      return
    }
    if (
      !(await confirm(
        'Publish website?',
        'Both languages will update on the student website. Your mobile layout stays the same.',
        'Publish now',
      ))
    )
      return
    run(async () => {
      const next = await api<State>(route, 'PUT', {
        revision: live.revision,
        layout: { ...live.layout, website: copy },
      })
      update(next)
      remember([])
      redo([])
      setCopy(next.layout.website || emptySite())
      notify('Student website updated')
    })
  }
  const imageKey = group === 'Hero' ? 'heroImage' : group === 'Benefits' ? 'benefitsImage' : null
  const hidden = copy.hidden.includes(group.toLowerCase())
  const toolPages = { Exams: 'exams', Catalog: 'library', Notice: 'reports', Cards: 'layout' } as const
  const target = toolPages[group as keyof typeof toolPages]
  return (
    <div className={'site-studio ' + (fullscreen ? 'wide-studio' : '')} data-pane={pane}>
      <div className="site-toolbar">
        <div className="rowline">
          <Button
            size="icon"
            variant="ghost"
            aria-label="Back to PaperAdmin"
            onClick={() => go('overview')}
          >
            <ArrowLeft />
          </Button>
          <img src="/paperone.png" width="30" className="rounded-lg" alt="" />
          <div>
            <strong>Website editor</strong>
            <p className="text-xs" role="status">
              {changed
                ? saved
                  ? 'Draft saved locally'
                  : 'Storage unavailable'
                : 'Published · v' + live.revision}
            </p>
          </div>
        </div>
        <div className="rowline">
          <Button
            aria-label="Undo"
            variant="ghost"
            disabled={!history.length || busy}
            onClick={() => {
              redo([...future, copy])
              setCopy(history.at(-1)!)
              remember(history.slice(0, -1))
            }}
          >
            <Undo2 /> <span className="wide-only">Undo</span>
          </Button>
          <Button
            variant="ghost"
            aria-label="Redo"
            disabled={busy || !future.length}
            onClick={() => {
              remember([...history, copy])
              setCopy(future.at(-1)!)
              redo(future.slice(0, -1))
            }}
          >
            <Redo2 />
          </Button>
          <Button
            className="wide-only"
            variant="outline"
            disabled={!changed || busy}
            onClick={async () => {
              if (
                await confirm(
                  'Discard website changes?',
                  'Return to the published website in both languages.',
                  'Discard',
                )
              )
                edit(live.layout.website || emptySite())
            }}
          >
            Discard
          </Button>
          <Button onClick={publish} disabled={busy || !changed}>
            {busy ? <Spinner /> : <Check />}Publish<span className="wide-only"> website</span>
          </Button>
        </div>
      </div>
      <div className="site-tabs">
        {['Sections', 'Preview', 'Content'].map((k) => (
          <button key={k} aria-pressed={k === pane} onClick={() => show(k)}>
            {k}
          </button>
        ))}
      </div>
      <div className="site-work">
        <div className="site-outline">
          <h2>
            <Layers size={16} />
            Page sections
          </h2>
          <p>Choose a section or click it on the page.</p>
          {['Navigation', 'Hero', ...sequence, 'Footer', 'Library', 'Account'].map((name) => {
            const id = name.toLowerCase(),
              index = sequence.indexOf(name)
            const off = copy.hidden.includes(id)
            return (
              <div key={id} className={'block-choice ' + (name === group ? 'chosen' : '')}>
                <button onClick={() => choose(name)} aria-pressed={group === name}>
                  {name === 'Folders' ? (
                    <FolderOpen size={15} />
                  ) : name === 'Library' ? (
                    <Globe size={15} />
                  ) : (
                    <span>{index >= 0 ? String(index + 1).padStart(2, '0') : '·'}</span>
                  )}
                  {name}
                </button>
                {index >= 0 && (
                  <>
                    <button
                      disabled={busy || !index}
                      aria-label={'Move ' + name + ' up'}
                      onClick={() => rearrange(index, -1)}
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      disabled={busy || index === sequence.length - 1}
                      aria-label={'Move ' + name + ' down'}
                      onClick={() => rearrange(index, 1)}
                    >
                      <ChevronDown size={14} />
                    </button>
                  </>
                )}
                {(index >= 0 || id === 'hero') && (
                  <button
                    disabled={busy}
                    aria-label={(off ? 'Show ' : 'Hide ') + name}
                    onClick={() => toggle(id)}
                  >
                    {off ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                )}
              </div>
            )
          })}
          <div className="tool-links">
            <Button variant="outline" onClick={() => go('layout')}>
              App builder
            </Button>
            <Button variant="outline" onClick={() => go('materials')}>
              Batch PDFs
            </Button>
          </div>
        </div>
        <Preview
          send={send}
          copy={copy}
          group={group}
          hi={locale === 'hi'}
          choose={choose}
          folder={folder}
          expand={() => focus(!fullscreen)}
          fullscreen={fullscreen}
        />
        <fieldset className="site-props stack min-w-0" disabled={busy}>
          <div className="pair">
            <h2>{group}</h2>
            <div className="well flex p-1">
              {(['en', 'hi'] as const).map((code) => (
                <Button
                  key={code}
                  size="sm"
                  variant={locale === code ? 'default' : 'ghost'}
                  aria-pressed={locale === code}
                  onClick={() => language(code)}
                >
                  {code === 'en' ? 'English' : 'हिंदी'}
                </Button>
              ))}
            </div>
          </div>
          {hidden && (
            <Button variant="outline" onClick={() => toggle(group.toLowerCase())}>
              Show on homepage
            </Button>
          )}
          {target && (
            <Button variant="outline" onClick={() => go(target)}>
              {
                {
                  exams: 'Manage exams',
                  library: 'Manage tests',
                  reports: 'Manage announcements',
                  layout: 'Manage cards',
                }[target]
              }
            </Button>
          )}
          {group === 'Folders' && (
            <Folders
              command={command}
              consumed={consumed}
              rows={copy.resources || []}
              folder={folder}
              open={open}
              courses={live.courses}
              commit={(resources) => edit({ ...copy, resources })}
            />
          )}
          {group === 'Hero' && (
            <>
              <Pick
                label={copy.heroImage ? 'Default artwork after reset' : 'Hero artwork'}
                value={copy.hidden.includes('students') ? 'none' : copy.artwork || defaultArtwork}
                options={{ students: 'Student portrait', mosaic: 'Grid mosaic', none: 'Text only' }}
                change={(value) =>
                  edit({
                    ...copy,
                    artwork: value === 'mosaic' ? 'mosaic' : 'students',
                    hidden: [
                      ...copy.hidden.filter((k) => k !== 'students'),
                      ...(value === 'none' ? ['students'] : []),
                    ],
                  })
                }
              />
              <Toggle
                label="Show exam counts"
                checked={!copy.hidden.includes('stats')}
                change={() => toggle('stats')}
              />
            </>
          )}
          {imageKey && (
            <div className="stack">
              <Field label="Replace image">
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.currentTarget.files?.[0]
                    e.currentTarget.value = ''
                    if (!file) return
                    run(async () => {
                      if (
                        file.size > 4194304 ||
                        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
                      )
                        throw new Error('Choose a JPG, PNG or WebP up to 4 MB.')
                      const result = await api<{ url: string }>('upload', 'POST', {
                        dataUrl: await imageData(file),
                        purpose: 'website',
                      })
                      edit({
                        ...copy,
                        [imageKey]: result.url,
                        ...(imageKey === 'heroImage'
                          ? { hidden: copy.hidden.filter((k) => k !== 'students') }
                          : {}),
                      })
                    })
                  }}
                />
              </Field>
              <p className="text-xs">JPG, PNG or WebP · Up to 4 MB. Uploaded on selection.</p>
              {copy[imageKey] && (
                <Button variant="outline" onClick={() => edit({ ...copy, [imageKey]: undefined })}>
                  Use original image
                </Button>
              )}
            </div>
          )}
          {group === 'Plans' && (
            <p className="text-xs">
              These labels change the website only. Prices and access rules stay with the payment system.
            </p>
          )}
          <div className="stack editor-section" key={group + locale}>
            {group === 'Shortcuts' && (
              <div className="stack">
                <h3>Shortcut order</h3><p className="text-xs">The first {defaultShortcutCount} appear on the homepage in both languages. Move a link up to show it.</p>
                {order.map((id, i) => (
                  <div className="pair" key={id}>
                    <span>
                      {i + 1}. {['Online batches', 'Mock tests', 'Previous papers', 'Study material'][id]}
                    </span>
                    <div className="rowline">
                      <Button
                        size="icon"
                        variant="outline"
                        aria-label="Move shortcut up"
                        disabled={!i}
                        onClick={() => reorder(i, -1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        aria-label="Move shortcut down"
                        disabled={i === order.length - 1}
                        onClick={() => reorder(i, 1)}
                      >
                        <ArrowDown />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {Object.entries(siteFields)
              .filter(([key, row]) => row[0] === group && key !== 'practiceCol')
              .map(([key, [, name, en, hi, max]]) => {
                const base = key === 'navNotes' || key === 'navRegister' ? '' : locale === 'en' ? en : hi
                const value = copy[locale][key] ?? base
                function set(text: string) {
                  const fields = { ...copy[locale], [key]: text }
                  if (text === base) delete fields[key]
                  edit({ ...copy, [locale]: fields })
                }
                const props = {
                  value,
                  maxLength: max,
                  placeholder: base,
                  'aria-label': name,
                  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                    set(e.target.value),
                }
                return (
                  <div key={key}>
                    <div className="pair mb-2">
                      <label htmlFor={key}>{name}</label>
                      <div className="rowline text-xs text-muted-foreground">
                        {value.length}/{max}
                        {base !== value && (
                          <button aria-label={'Restore ' + name} onClick={() => set(base)}>
                            <RotateCcw size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    {max > 80 ? <Textarea rows={4} id={key} {...props} /> : <Input id={key} {...props} />}
                  </div>
                )
              })}
            {group === 'Hero' && (
              <>
                <Pick
                  label="First button opens"
                  value={copy.primary || 'exams'}
                  options={destinations}
                  change={(id) => edit({ ...copy, primary: id as Destination })}
                />
                <Pick
                  label="Second button opens"
                  value={copy.secondary || 'free'}
                  options={destinations}
                  change={(id) => edit({ ...copy, secondary: id as Destination })}
                />
              </>
            )}
            {group === 'FAQ' && (
              <>
                {faq.map(([q, a], i) => (
                  <div key={i} className="stack pt-4 border-t">
                    <div className="pair">
                      <b>FAQ {i + 1}</b>
                      <div className="rowline">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Move up"
                          disabled={!i}
                          onClick={() => move(i, -1)}
                        >
                          <ArrowUp />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Move down"
                          disabled={i === faq.length - 1}
                          onClick={() => move(i, 1)}
                        >
                          <ArrowDown />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Remove FAQ"
                          onClick={() => editFAQ(faq.filter((_, n) => i !== n))}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </div>
                    <Field label="Question">
                      <Input
                        maxLength={180}
                        value={q}
                        onChange={(e) => editFAQ(faq.map((r, n) => (n === i ? [e.target.value, a] : r)))}
                      />
                    </Field>
                    <Field label="Answer">
                      <Textarea
                        rows={4}
                        maxLength={900}
                        value={a}
                        onChange={(e) => editFAQ(faq.map((r, n) => (n === i ? [q, e.target.value] : r)))}
                      />
                    </Field>
                  </div>
                ))}
                <Button
                  variant="outline"
                  disabled={faq.length >= 16}
                  onClick={() => editFAQ([...faq, ['', '']])}
                >
                  <Plus />
                  Add FAQ
                </Button>
              </>
            )}
          </div>
        </fieldset>
      </div>
    </div>
  )
}
function Preview({
  copy,
  hi,
  group,
  choose,
  folder,
  expand,
  fullscreen,
  send,
}: {
  send: (action: { value: string }) => void
  copy: SiteCopy
  hi: boolean
  group: string
  choose: (name: string) => void
  folder: string
  expand: () => void
  fullscreen: boolean
}) {
  const [mobile, phone] = useState(() => window.innerWidth < 700)
  const [dark, night] = useState(false)
  const [ready, signal] = useState(0)
  const ref = useRef<HTMLIFrameElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const [width, measure] = useState(600)
  const size = mobile ? 390 : Math.max(1210, width)
  const scale = Math.min(Math.max(1, width) / size, 1)
  useEffect(() => {
    const obs = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) measure(entry.contentRect.width)
    })
    obs.observe(host.current!)
    function receive(e: MessageEvent) {
      if (
        e.origin === location.origin &&
        e.source === ref.current?.contentWindow &&
        e.data?.type === 'paperone-select' &&
        [...groups, 'Cards'].includes(e.data.group)
      ) {
        choose(e.data.group)
        if (e.data.group === 'Folders' && typeof e.data.command === 'string')
          send({ value: e.data.command })
      }
      if (
        e.origin === location.origin &&
        e.source === ref.current?.contentWindow &&
        e.data?.type === 'paperone-ready'
      )
        signal((v) => v + 1)
    }
    window.addEventListener('message', receive)
    return () => {
      obs.disconnect()
      window.removeEventListener('message', receive)
    }
  }, [])
  useEffect(() => {
    const timer = setTimeout(
      () =>
        ref.current?.contentWindow?.postMessage(
          { type: 'paperone-preview', copy, hi, dark, group, folder },
          location.origin,
        ),
      85,
    )
    return () => clearTimeout(timer)
  }, [ready, hi, copy, dark, group, folder])
  return (
    <section className="site-preview">
      <div className="pair">
        <b>{group === 'Account' ? 'Student login' : group === 'Library' ? '/library' : 'Homepage'}</b>
        <div className="rowline">
          <Button
            variant={mobile ? 'ghost' : 'default'}
            size="icon"
            aria-label="Desktop preview"
            onClick={() => phone(false)}
          >
            <Monitor />
          </Button>
          <Button
            variant={mobile ? 'default' : 'ghost'}
            size="icon"
            aria-label="Mobile preview"
            onClick={() => phone(true)}
          >
            <Smartphone />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle preview theme"
            onClick={() => night(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="wide-only"
            aria-label={fullscreen ? 'Show editor panels' : 'Hide editor panels'}
            onClick={expand}
          >
            <PanelLeft />
          </Button>
          <a aria-label="Open published website" href="/" target="_blank" rel="noreferrer">
            <ExternalLink size={17} />
          </a>
        </div>
      </div>
      <div ref={host} className="well relative overflow-hidden" style={{ flex: 1 }}>
        <iframe
          ref={ref}
          title="Student homepage preview"
          src={
            group === 'Account'
              ? '/study/account?preview=1'
              : group === 'Library'
                ? '/library?preview=1'
                : '/?preview=1'
          }
          onLoad={() => signal((v) => v + 1)}
          className="absolute left-1/2 top-0 origin-top-left"
          style={{
            width: size,
            height: 100 / scale + '%',
            transform: 'scale(' + scale + ') translateX(-50%)',
          }}
        />
      </div>
    </section>
  )
}
