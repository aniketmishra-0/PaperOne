import { useEffect, useState } from 'react'
import {
  ArrowUp,
  ArrowDown,
  ChevronRight,
  FolderPlus,
  Folder,
  FileText,
  Pencil,
  Trash2,
  Plus,
  Check,
} from 'lucide-react'
import { resourceTypes, pageLinks, inside, type Resource } from '../../src/site-copy'
import { useStudio, Field, Input, Button, Pick, Textarea } from './ui'
import { type Catalog, type Material } from './api'
import { builtins } from './builtins'

type Props = {
  command?: { value: string }
  consumed: { current?: { value: string } }
  rows: Resource[]
  folder: string
  open: (id: string) => void
  commit: (rows: Resource[]) => void
  courses: { id: string; title: string }[]
}
export function Folders({ command, consumed, rows, folder, open, commit, courses }: Props) {
  const { api, data, confirm, notify } = useStudio()
  const [materials, load] = useState<Catalog>()
  const [focus, select] = useState('')
  const [query, search] = useState('')
  useEffect(() => {
    api<Catalog>('materials')
      .then(load)
      .catch(() => notify('PDF list unavailable. Reopen Folders to retry.'))
  }, [api])
  const active = rows.find((r) => r.id === focus)
  const current = rows.find((r) => r.id === folder && r.kind === 'folder')
  const parent = current?.id || ''
  const children = rows.filter((r) =>
    query.trim() ? r.title.toLowerCase().includes(query.toLowerCase().trim()) : r.parent === parent,
  )
  const trail: Resource[] = []
  let cursor = current
  while (cursor && !trail.includes(cursor)) {
    trail.unshift(cursor)
    cursor = rows.find((r) => r.id === cursor?.parent)
  }
  function add(kind: Resource['kind']) {
    if (rows.length >= 200) return notify('This library supports 200 entries.')
    const id = crypto.randomUUID()
    commit([...rows, { id, kind, parent, title: '', body: '', target: '' }])
    select(id)
  }
  useEffect(() => {
    if (!command || command === consumed.current) return
    consumed.current = command
    const [mode, id] = command.value.split(':')
    if (mode === 'fix') {
      select(id)
      search('')
      return
    }
    if (
      active &&
      (!active.title.trim() ||
        (active.kind === 'note' && !active.body.trim()) ||
        (!['folder', 'note'].includes(active.kind) && !active.target))
    ) {
      notify('Complete or remove the current item first.')
      return
    }
    if (mode === 'new-folder') add('folder')
    if (mode === 'new-note') add('note')
    if (mode === 'open') {
      open(id)
      select('')
      search('')
    }
    if (mode === 'edit') select(id)
  }, [command])
  function patch(delta: Partial<Resource>) {
    commit(rows.map((r) => (r.id === focus ? { ...r, ...delta } : r)))
  }
  function move(i: number, d: number) {
    const result = rows.slice()
    const a = rows.indexOf(children[i]),
      b = rows.indexOf(children[i + d])
    result[a] = children[i + d]
    result[b] = children[i]
    commit(result)
  }
  const links: Record<string, Record<string, string>> = {
    page: pageLinks,
    pdf: Object.fromEntries(
      (materials?.materials || []).map((m) => [m.id, m.batchId + ' · ' + m.subject + ' · ' + m.title]),
    ),
    batch: Object.fromEntries(courses.map((b) => [b.id, b.title])),
    test: Object.fromEntries([...builtins, ...data.tests.map((t) => [t.id, t.title])]),
  }
  const folders = rows.filter((r) => r.kind === 'folder' && r.id !== focus && !inside(rows, r.id, focus))
  function path(r: Resource) {
    const names = [r.title]
    let p = rows.find((v) => v.id === r.parent)
    while (p) {
      names.unshift(p.title)
      p = rows.find((v) => v.id === p?.parent)
    }
    return names.join(' / ')
  }
  const options = active && links[active.kind]
  const valid =
    active &&
    active.title.trim() &&
    (!options || active.target) &&
    (active.kind !== 'note' || active.body.trim())
  return (
    <div className="stack folder-tools">
      <div className="rowline flex-wrap text-xs">
        <button
          onClick={() => {
            open('')
            select('')
            search('')
          }}
        >
          All folders
        </button>
        {trail.map((r) => (
          <button
            className="rowline min-w-0"
            key={r.id}
            onClick={() => {
              open(r.id)
              select('')
              search('')
            }}
          >
            <ChevronRight size={14} />
            {r.title}
          </button>
        ))}
      </div>
      {active ? (
        <div className="stack">
          <h3>{resourceTypes[active.kind]}</h3>
          {active.kind !== 'folder' && (
            <Pick
              label="Resource type"
              options={Object.fromEntries(Object.entries(resourceTypes).filter(([k]) => k !== 'folder'))}
              value={active.kind}
              change={(kind) => patch({ kind: kind as Resource['kind'], target: '', body: '', title: '' })}
            />
          )}
          {options && (
            <Pick
              label={'Choose ' + resourceTypes[active.kind]}
              value={active.target}
              options={{ '': 'Select a resource', ...options }}
              change={(target) =>
                patch({
                  target,
                  title:
                    (active.kind === 'pdf'
                      ? materials?.materials.find((m) => m.id === target)?.title
                      : options[target]
                    )?.slice(0, 110) || '',
                })
              }
            />
          )}
          {active.kind === 'pdf' && (
            <>
              <p className="text-xs">
                The title is public. Reading a paid PDF requires the original batch purchase.
              </p>
              {materials && (
                <FolderUpload
                  catalog={materials}
                  attach={(material) => {
                    load({ ...materials, materials: [material, ...materials.materials] })
                    patch({ target: material.id, title: material.title.slice(0, 110) })
                  }}
                />
              )}
            </>
          )}
          <Field label={active.kind === 'folder' ? 'Folder name' : 'Title'}>
            <Input
              autoFocus
              maxLength={110}
              value={active.title}
              onChange={(e) => patch({ title: e.target.value })}
            />
          </Field>
          <Pick
            label="Inside folder"
            value={active.parent}
            options={{ '': 'All folders', ...Object.fromEntries(folders.map((r) => [r.id, path(r)])) }}
            change={(parent) => patch({ parent })}
          />
          <Field label={active.kind === 'note' ? 'Note text' : 'Short description'}>
            <Textarea
              rows={active.kind === 'note' ? 8 : 2}
              maxLength={active.kind === 'note' ? 8000 : 300}
              value={active.body}
              onChange={(e) => patch({ body: e.target.value })}
            />
          </Field>
          <div className="pair">
            <Button
              variant="outline"
              onClick={async () => {
                if (rows.some((r) => r.parent === active.id))
                  return notify('Move the items out of this folder first.')
                if (
                  !active.title ||
                  (await confirm(
                    'Remove from folders?',
                    'The original test, batch or PDF will remain available.',
                    'Remove',
                  ))
                ) {
                  commit(rows.filter((r) => r.id !== focus))
                  select('')
                }
              }}
            >
              <Trash2 />
              Remove
            </Button>
            <Button
              disabled={!valid}
              onClick={() => {
                select('')
                search('')
                open(active.parent)
              }}
            >
              <Check />
              Done
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="pair">
            <Button onClick={() => add('folder')}>
              <FolderPlus />
              New folder
            </Button>
            <Button variant="outline" onClick={() => add('note')}>
              <Plus />
              Add content
            </Button>
          </div>
          {rows.length > 3 && (
            <Input
              type="search"
              placeholder="Search all folders"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          )}
          {!children.length && (
            <p className="text-sm">
              {query
                ? 'No matches.'
                : 'Create a folder for an exam, subject or chapter. Add notes, tests, batches and PDFs inside.'}
            </p>
          )}
          <div>
            {children.map((r, i) => (
              <div className="resource-line" key={r.id}>
                <button
                  onClick={() => {
                    search('')
                    r.kind === 'folder' ? open(r.id) : select(r.id)
                  }}
                >
                  {r.kind === 'folder' ? <Folder size={16} /> : <FileText size={16} />}
                  <span>
                    {r.title || 'Untitled ' + resourceTypes[r.kind]}
                    <small>
                      {r.kind === 'folder'
                        ? rows.filter((a) => a.parent === r.id).length + ' items'
                        : resourceTypes[r.kind]}
                    </small>
                  </span>
                </button>
                {!query && (
                  <>
                    <button aria-label="Move resource up" disabled={!i} onClick={() => move(i, -1)}>
                      <ArrowUp size={14} />
                    </button>
                    <button
                      aria-label="Move resource down"
                      disabled={i === children.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown size={14} />
                    </button>
                  </>
                )}
                <button aria-label={'Edit ' + r.title} onClick={() => select(r.id)}>
                  <Pencil size={15} />
                </button>
              </div>
            ))}
          </div>
          <p className="text-xs">
            Folder text and notes are public after publishing. Avoid private information.
          </p>
        </>
      )}
    </div>
  )
}

function FolderUpload({ catalog, attach }: { catalog: Catalog; attach: (item: Material) => void }) {
  const { api, run, data, notify, confirm } = useStudio()
  const [expanded, expand] = useState(false)
  const [batchId, choose] = useState('')
  const [subject, pick] = useState('')
  const [file, select] = useState<File>()
  const [title, write] = useState('')
  const batch = catalog.batches.find((b) => b.id === batchId)
  if (data.storagePending) return <p className="notice">Connect Google Drive to upload a PDF.</p>
  if (!expanded)
    return (
      <Button variant="outline" onClick={() => expand(true)}>
        Upload a new PDF
      </Button>
    )
  return (
    <div className="stack well p-3">
      <Pick
        label="Batch"
        value={batchId}
        options={{
          '': 'Choose a batch',
          ...Object.fromEntries(catalog.batches.map((b) => [b.id, b.title])),
        }}
        change={(v) => {
          choose(v)
          pick('')
        }}
      />
      {batch && (
        <Pick
          label="Subject"
          value={subject}
          options={{ '': 'Choose a subject', ...Object.fromEntries(batch.subjects.map((s) => [s, s])) }}
          change={pick}
        />
      )}
      <Field label="PDF file · up to 25 MB">
        <Input
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0]
            select(f)
            write(f?.name.replace(/\.pdf$/i, '').slice(0, 110) || '')
          }}
        />
      </Field>
      <Field label="Batch PDF title">
        <Input maxLength={110} value={title} onChange={(e) => write(e.currentTarget.value)} />
      </Field>
      <p className="text-xs">
        Publishing makes this PDF available to the batch immediately. The folder link stays in your website
        draft.
      </p>
      <Button
        disabled={!file || !batch || !subject || !title.trim()}
        onClick={async () => {
          if (!file || !batch || !subject) return
          if (file.size > 25 * 1024 * 1024) return notify('Choose a PDF up to 25 MB.')
          if (
            !(await confirm(
              'Publish PDF to batch?',
              batch.title + ' · ' + subject + ' · ' + title.trim(),
              'Publish PDF',
            ))
          )
            return
          run(async () => {
            const { material } = await api<{ material: Material }>(
              'materials?' + new URLSearchParams({ batchId, subject, title: title.trim() }),
              'POST',
              file,
            )
            attach(material)
            select(undefined)
            write('')
            expand(false)
            notify('PDF published to the batch and linked in this draft.')
          })
        }}
      >
        Publish PDF and attach
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          expand(false)
          select(undefined)
          write('')
        }}
      >
        Cancel upload
      </Button>
    </div>
  )
}
