import { useState, useEffect, useRef } from 'react'
import { FileUp, RefreshCw, LockKeyhole, Copy } from 'lucide-react'
import { type Catalog, errorText } from './api'
import { Button, TextField, Field, Pick, Spinner, Empty, Modal, useStudio } from './ui'
type Buyer = { id: string; email: string; reference: string; gateway?: string }
export function Materials() {
  const { api, busy, run, notify, confirm, data } = useStudio()
  const [rename, selectPDF] = useState<{ id: string; original: string; title: string }>()
  const [catalog, set] = useState<Catalog>(),
    [error, fail] = useState(''),
    [batch, choose] = useState(''),
    [subject, pick] = useState('')
  const [title, write] = useState(''),
    [file, upload] = useState<File>(),
    [revision, reload] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    let active = true
    fail('')
    api<Catalog>('materials')
      .then((d) => {
        if (active) {
          set(d)
          choose((b) => b || d.batches[0]?.id)
          pick((s) => s || d.batches[0]?.subjects[0])
        }
      })
      .catch((e) => active && fail(errorText(e)))
    return () => {
      active = false
    }
  }, [api, revision])
  const refresh = () => reload((n) => n + 1)
  const course = catalog?.batches.find((b) => b.id === batch)
  const items = catalog?.materials.filter((m) => m.batchId === batch && m.subject === subject) ?? []
  if (error)
    return (
      <div className="notice">
        {error} <Button onClick={refresh}>Retry</Button>
      </div>
    )
  if (!catalog || !course) return <Spinner />
  function reset() {
    upload(undefined)
    write('')
    if (input.current) input.current.value = ''
  }
  return (
    <div className="stack">
      <div className="surface duo">
        <Pick
          label="Batch"
          options={Object.fromEntries(catalog.batches.map((b) => [b.id, b.title]))}
          value={batch}
          disabled={busy}
          change={(id) => {
            choose(id)
            pick(catalog.batches.find((b) => b.id === id)!.subjects[0])
            reset()
          }}
        />
        <Pick
          label="Subject"
          options={Object.fromEntries(course.subjects.map((s) => [s, s]))}
          value={subject}
          disabled={busy}
          change={(s) => {
            pick(s)
            reset()
          }}
        />
      </div>
      <div className="twopane">
        <section className="surface stack">
          <div className="pair">
            <h2>
              {subject} · {items.length} PDFs
            </h2>
            <Button variant="outline" size="icon" aria-label="Refresh materials" onClick={refresh}>
              <RefreshCw />
            </Button>
          </div>
          {data.storagePending && (
            <p className="notice">Google Drive connection pending. PDF publishing is paused.</p>
          )}
          <Field label="PDF file · up to 25 MB">
            <input
              ref={input}
              disabled={busy || data.storagePending}
              accept="application/pdf,.pdf"
              type="file"
              onChange={(e) => {
                const f = e.target.files?.[0]
                upload(f)
                const previousName = file?.name.replace(/\.pdf$/i, '').slice(0, 120)
                if (!title.trim() || title === previousName) {
                  write(f?.name.replace(/\.pdf$/i, '').slice(0, 120) || '')
                }
              }}
            />
          </Field>
          <TextField label="Student-facing title" value={title} maxLength={120} change={write} />
          <Button
            disabled={!file || !title.trim() || busy || data.storagePending}
            onClick={() =>
              run(async () => {
                if (file!.size > 25 * 1024 * 1024) throw Error('Choose a PDF up to 25 MB.')
                await api(
                  'materials?' + new URLSearchParams({ batchId: batch, subject, title: title.trim() }),
                  'POST',
                  file,
                )
                reset()
                refresh()
                notify('PDF published')
              })
            }
          >
            <FileUp />
            Publish PDF
          </Button>
          {items.map((m) => (
            <div className="pair pt-4 border-t" key={m.id}>
              <div>
                <b>{m.title}</b>
                <p>
                  {m.pages} pages · {Math.ceil(m.bytes / 1024)} KB ·{' '}
                  {new Date(m.createdAt).toLocaleDateString()}
                </p>
              </div>
              {data.role === 'Super Admin' && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => selectPDF({ id: m.id, original: m.title, title: m.title })}
                >
                  Rename
                </Button>
              )}
              {data.role === 'Super Admin' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    if (
                      await confirm(
                        'Unpublish ' + m.title + '?',
                        'Paid offline copies may still open for up to 24 hours.',
                        'Unpublish',
                      )
                    )
                      run(async () => {
                        await api('materials/' + encodeURIComponent(m.id), 'DELETE')
                        refresh()
                        notify('PDF unpublished')
                      })
                  }}
                >
                  Unpublish
                </Button>
              )}
            </div>
          ))}
          {rename && (
            <Modal
              title="Rename PDF"
              description="The batch, subject and student access stay the same."
              close={() => selectPDF(undefined)}
              footer={
                <Button
                  disabled={busy || !rename.title.trim() || rename.title.trim() === rename.original}
                  onClick={() =>
                    run(async () => {
                      await api('materials/' + encodeURIComponent(rename.id), 'PATCH', {
                        title: rename.title,
                        original: rename.original,
                      })
                      selectPDF(undefined)
                      refresh()
                      notify('PDF renamed')
                    })
                  }
                >
                  Save title
                </Button>
              }
            >
              <TextField
                label="PDF title"
                value={rename.title}
                maxLength={120}
                change={(title) => selectPDF({ ...rename, title })}
              />
            </Modal>
          )}
          {!items.length && <Empty title="No PDFs in this subject" />}
        </section>
        {batch !== 'sprint-free' ? (
          data.role === 'Super Admin' && (
            <Access key={batch} batch={batch} revision={revision} refresh={refresh} />
          )
        ) : (
          <aside className="surface">
            <h2>Free batch</h2>
            <p>Students can access these notes without a purchase.</p>
          </aside>
        )}
      </div>
    </div>
  )
}
function Access({ batch, revision, refresh }: { batch: string; revision: number; refresh: () => void }) {
  const { api, run, busy, confirm, notify } = useStudio()
  const [buyers, set] = useState<Buyer[]>(),
    [email, address] = useState(''),
    [reference, ref] = useState(''),
    [verified, check] = useState(false),
    [message, status] = useState(''),
    [error, fail] = useState('')
  const [secret, show] = useState<{ code: string; email: string } | null>(null)
  const path = 'materials/purchases'
  useEffect(() => {
    let active = true
    fail('')
    api<{ purchases: Buyer[] }>(path + '?batchId=' + encodeURIComponent(batch))
      .then((r) => active && set(r.purchases))
      .catch((e) => active && fail(errorText(e)))
    api<{ enabled: boolean; mode: string }>('payments/config')
      .then((r) => active && status(r.enabled ? 'Razorpay · ' + r.mode : 'Razorpay setup pending'))
      .catch(() => active && status('Payment status unavailable'))
    return () => {
      active = false
    }
  }, [batch, api, revision])
  return (
    <aside className="surface stack">
      <h2 className="rowline">
        <LockKeyhole size={18} />
        Paid access
      </h2>
      <p>{message}</p>
      <details>
        <summary>Payment webhook</summary>
        <p>{location.origin}/api/payments/webhook</p>
      </details>
      <form
        className="stack border-y py-4"
        onSubmit={(e) => {
          e.preventDefault()
          run(async () => {
            const { code } = await api<{ code: string }>(path, 'POST', {
              batchId: batch,
              email: email.trim(),
              reference: reference.trim(),
              confirmed: verified,
            })
            show({ code, email })
            address('')
            ref('')
            check(false)
            refresh()
          })
        }}
      >
        <h3>Approve a manual payment</h3>
        <TextField label="Student email" value={email} type="email" change={address} required />
        <TextField label="Payment reference" value={reference} change={ref} required />
        <label className="rowline">
          <input type="checkbox" required checked={verified} onChange={(e) => check(e.target.checked)} />I
          verified payment for this batch
        </label>
        <Button disabled={busy || !verified}>Approve access</Button>
      </form>
      {error ? (
        <p role="alert">{error}</p>
      ) : !buyers ? (
        <Spinner />
      ) : !buyers.length ? (
        <p>No approved purchases yet.</p>
      ) : (
        buyers.map((b) => (
          <div className="stack border-b pb-4" key={b.id}>
            <div>
              <b>{b.email}</b>
              <p>
                {b.gateway || 'Manual'} · {b.reference}
              </p>
            </div>
            <div className="pair">
              {['Replace code', 'Revoke'].map((action, i) =>
                i === 0 && b.gateway ? null : (
                  <Button
                    disabled={busy}
                    size="sm"
                    variant="outline"
                    key={action}
                    onClick={async () => {
                      if (
                        await confirm(
                          action + ' for ' + b.email + '?',
                          'Offline copies may open for another 24 hours. No refund will be issued.',
                          action,
                        )
                      )
                        run(async () => {
                          const r = await api<{ code: string }>(
                            path + '/' + encodeURIComponent(b.id) + (i ? '' : '/replace'),
                            i ? 'DELETE' : 'POST',
                          )
                          if (!i) show({ email: b.email, code: r.code })
                          refresh()
                        })
                    }}
                  >
                    {action}
                  </Button>
                ),
              )}
            </div>
          </div>
        ))
      )}
      {secret && (
        <Modal
          title="Private access code"
          description={'Shown once. Share only with ' + secret.email}
          close={() => show(null)}
        >
          <input className="well p-3" aria-label="Private code" readOnly value={secret.code} />
          <Button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(secret.code)
                notify('Code copied')
              } catch {
                notify('Select and copy the code manually.')
              }
            }}
          >
            <Copy />
            Copy code
          </Button>
        </Modal>
      )}
    </aside>
  )
}
