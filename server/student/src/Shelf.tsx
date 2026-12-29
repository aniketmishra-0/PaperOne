import { useState, useEffect, Children, isValidElement, type ReactNode } from 'react'
import {
  Folder,
  BookOpen,
  FileText,
  ArrowUpRight,
  ChevronRight,
  ClipboardList,
  Layers,
  Search,
  Link2,
} from 'lucide-react'
import { homeSections, resourceTypes, type Resource, type SiteCopy } from '../../src/site-copy'

export function Stack({ site, home, children }: { site?: SiteCopy; home: boolean; children: ReactNode }) {
  const blocks = Children.toArray(children)
  if (!home) return <div className="gm-wrap">{blocks}</div>
  const order = site?.sections || homeSections
  const key = (n: ReactNode) =>
    isValidElement<{ 'data-block'?: string }>(n) ? n.props['data-block'] || '' : ''
  const rank = (n: ReactNode) => (order.includes(key(n)) ? order.indexOf(key(n)) : order.indexOf('Notice'))
  return (
    <div className="gm-wrap page-stack">
      {blocks.filter((n) => !site?.hidden.includes(key(n).toLowerCase())).sort((a, b) => rank(a) - rank(b))}
    </div>
  )
}
const icons = {
  folder: Folder,
  note: BookOpen,
  pdf: FileText,
  batch: Layers,
  test: ClipboardList,
  page: Link2,
}
export function Shelf({
  rows,
  hi,
  title,
  lead,
  preview,
  catalog,
  locationId,
}: {
  rows: Resource[]
  hi: boolean
  title: string
  lead: string
  preview: boolean
  catalog: Record<string, string>
  locationId?: string
}) {
  const [folder, open] = useState('')
  const [query, search] = useState('')
  const [note, read] = useState('')
  const parent = preview ? locationId || '' : folder
  const current = rows.find((r) => r.id === parent && r.kind === 'folder')
  const path: Resource[] = []
  let cursor = current
  while (cursor && !path.includes(cursor)) {
    path.unshift(cursor)
    cursor = rows.find((r) => r.id === cursor?.parent)
  }
  function browse(id: string) {
    open(id)
    search('')
    read('')
  }
  useEffect(() => {
    if (preview) return
    function sync() {
      browse(new URLSearchParams(location.search).get('folder') || '')
      if (location.hash === '#folders')
        requestAnimationFrame(() => document.getElementById('folders')?.scrollIntoView())
    }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [preview])
  function navigate(id: string) {
    const url = new URL(location.href)
    if (id) url.searchParams.set('folder', id)
    else url.searchParams.delete('folder')
    url.hash = 'folders'
    history.pushState(null, '', url)
    browse(id)
  }
  const entries = rows.filter((r) =>
    query.trim()
      ? r.title.toLowerCase().includes(query.trim().toLowerCase())
      : r.parent === (current?.id || ''),
  )
  return (
    <section id="folders" className="gm-section">
      <div className="gm-band-head">
        <div>
          <h2>{title}</h2>
          <p className="gm-lead">{lead}</p>
        </div>
        <label className="shelf-search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Find resources"
            placeholder={hi ? 'खोजें' : 'Search all folders'}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      {preview && (
        <div className="inline-editor">
          <button className="gm-btn gm-btn-solid" data-command="new-folder">
            + New folder
          </button>
          <button className="gm-btn gm-btn-outline" data-command="new-note">
            + Add content
          </button>
        </div>
      )}
      <div className="shelf-crumb">
        <button data-command="open:" onClick={() => navigate('')}>
          {hi ? 'सभी फ़ोल्डर' : 'All folders'}
        </button>
        {path.map((row) => (
          <span key={row.id}>
            <ChevronRight size={14} />
            <button data-command={'open:' + row.id} onClick={() => navigate(row.id)}>
              {row.title}
            </button>
          </span>
        ))}
      </div>
      {current?.body && <p className="gm-lead">{current.body}</p>}
      <div className="shelf-grid">
        {entries.map((r) => {
          const Icon = icons[r.kind]
          const href =
            r.kind === 'pdf'
              ? '/study/library?pdf=' + encodeURIComponent(r.target)
              : r.kind === 'page'
                ? r.target
                : catalog[r.kind + ':' + r.target]
          const count = rows.filter((v) => v.parent === r.id).length
          const label =
            r.kind === 'folder'
              ? hi
                ? count + ' सामग्री'
                : count + (count === 1 ? ' item' : ' items')
              : resourceTypes[r.kind]
          const inner = (
            <>
              <span className="shelf-icon">
                <Icon size={21} />
              </span>
              <span>
                <strong>{r.title}</strong>
                <small>
                  {label}
                  {r.kind !== 'folder' && r.kind !== 'note' && r.body ? ' · ' + r.body : ''}
                </small>
              </span>
              {href ? <ArrowUpRight size={16} /> : <ChevronRight size={16} />}
            </>
          )
          if (r.kind === 'folder' || r.kind === 'note')
            return (
              <button
                key={r.id}
                data-command={(r.kind === 'folder' ? 'open:' : 'edit:') + r.id}
                className="shelf-row"
                aria-expanded={r.kind === 'note' ? note === r.id : undefined}
                onClick={() => (r.kind === 'folder' ? navigate(r.id) : read(note === r.id ? '' : r.id))}
              >
                {inner}
              </button>
            )
          return href ? (
            <a key={r.id} data-command={'edit:' + r.id} className="shelf-row" href={href}>
              {inner}
            </a>
          ) : (
            <span key={r.id} data-command={'edit:' + r.id} className="shelf-row">
              {r.title} · {hi ? 'उपलब्ध नहीं' : 'Unavailable'}
            </span>
          )
        })}
      </div>
      {!entries.length && (
        <p className="shelf-empty">
          {preview
            ? 'Add a folder or resource in the editor.'
            : query
              ? hi
                ? 'कोई परिणाम नहीं'
                : 'No matching resources'
              : hi
                ? 'अभी कोई सामग्री नहीं'
                : 'No resources here yet.'}
        </p>
      )}
      {entries
        .filter((r) => r.kind === 'note' && r.id === note)
        .map((r) => (
          <article className="shelf-note" key={r.id}>
            <h3>{r.title}</h3>
            <p>{r.body}</p>
          </article>
        ))}
    </section>
  )
}
