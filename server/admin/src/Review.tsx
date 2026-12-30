import { useState } from 'react'
import { Check, Pencil } from 'lucide-react'
import { Button, useStudio } from './ui'
import { approve, type Draft, type Question, type ImageUrl } from './paper'

const letters = 'ABCDEF'
function category(q: Question) {
  if (q._scan?.edited) return 'Edited'
  if (q._scan?.readings) return 'Differences'
  if (q.img || q.expImg || q.optImgs.some(Boolean)) return 'Original images'
  if (q._scan?.models.length === 2 && !q._scan.reasons.length) return 'AI matched'
  return 'Manual check'
}

export function Review({
  draft,
  errors,
  index,
  pick,
  edit,
  replace,
}: {
  draft: Draft
  errors: string[]
  index: number
  pick: (i: number) => void
  edit: () => void
  replace: (q: Question) => void
}) {
  const { run, api } = useStudio()
  const [filter, select] = useState('All')
  const rows = draft.drafts.map((q, i) => ({ i, category: category(q), pending: !!errors[i] }))
  const filtered = (name: string) =>
    rows.filter((r) => {
      if (name === 'All') return true
      if (name === 'Pending') return r.pending
      if (name === 'Approved') return !r.pending
      if (name === 'Original images') {
        const q = draft.drafts[r.i]
        return !!(q.img || q.expImg || q.optImgs.some(Boolean))
      }
      return r.category === name
    })
  const pending = filtered('Pending').length
  const q = draft.drafts[index]
  const visible = filtered(filter)
  const active = visible.some((r) => r.i === index)
  const eligible = visible.filter((r) => r.pending && r.i !== index)
  const next = eligible.find((r) => r.i > index) || eligible[0]
  const approveCurrent = () =>
    run(async () => {
      const saved = await approve(q, draft.meta, api)
      replace(saved)
      const target = next || rows.find((r) => r.pending && r.i !== index)
      if (!next) select('All')
      if (target) pick(target.i)
      document.getElementById('review-content')?.scrollIntoView({ block: 'start' })
    })
  return (
    <>
      <div className="pair">
        <h2>Verification dashboard</h2>
        <strong role="status">
          {rows.length - pending} / {rows.length} approved
        </strong>
      </div>
      <progress
        aria-label="Approved questions"
        className="w-full h-2 accent-emerald-600"
        max={rows.length}
        value={rows.length - pending}
      />
      <p className="text-sm">
        {pending
          ? 'Check every question, including AI matches. Approval saves its images and locks the reviewed version for publishing.'
          : 'All questions approved. You can publish this version.'}
      </p>
      <div className="flex flex-wrap gap-1">
        {[
          'All',
          'Pending',
          'Approved',
          'AI matched',
          'Differences',
          'Original images',
          'Edited',
          'Manual check',
        ].map((name) => {
          const list = filtered(name)
          if (!list.length && name !== 'All' && name !== filter) return null
          return (
            <button
              key={name}
              className="pill-tab"
              aria-pressed={filter === name}
              onClick={() => {
                select(name)
                if (list.length) pick(list[0].i)
              }}
            >
              {name} ({list.length})
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-auto">
        {visible.map((r) => (
          <Button
            key={r.i}
            size="sm"
            variant={r.i === index ? 'default' : 'outline'}
            aria-pressed={r.i === index}
            title={r.category + ' · ' + (errors[r.i] || 'Approved')}
            onClick={() => pick(r.i)}
          >
            {!r.pending && <Check />}Q{r.i + 1}
          </Button>
        ))}
      </div>
      {active && (
        <ReviewItem
          key={index}
          q={q}
          index={index}
          error={errors[index]}
          edit={edit}
          replace={(q) => {
            select('All')
            replace(q)
          }}
          approveCurrent={approveCurrent}
          more={pending > 1}
          marks={Number(q.marks ?? draft.meta.marks)}
          neg={Number(q.negativeMarks ?? draft.meta.neg)}
        />
      )}
    </>
  )
}

function ReviewItem({
  q,
  index,
  error,
  edit,
  replace,
  approveCurrent,
  more,
  marks,
  neg,
}: {
  q: Question
  index: number
  error: string
  edit: () => void
  replace: (q: Question) => void
  approveCurrent: () => void
  more: boolean
  marks: number
  neg: number
}) {
  const [loaded, setLoaded] = useState<Set<string>>(new Set())
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const source = q.sourceImage || q._originalimg
  const solution = q.sourceSolution || q._originalexpImg
  const urls = [source, solution, q.img, q.expImg, ...q.optImgs].filter((s): s is string => !!s)
  const ready = urls.every((s) => loaded.has(s))
  const image = (url: ImageUrl | undefined, alt: string) =>
    url && (
      <img
        className="max-w-full rounded-lg bg-white"
        src={url}
        alt={alt}
        onLoad={() => setLoaded((old) => new Set(old).add(url))}
        onError={() => setFailed((old) => new Set(old).add(url))}
      />
    )
  const restore = (delta: Partial<Question>) =>
    replace({ ...q, ...delta, _approval: undefined, _scan: undefined })
  const original = source && source !== q.img
  const originalSolution = solution && solution !== q.expImg
  return (
    <div id="review-content" className="stack scroll-mt-20 [overflow-wrap:anywhere]">
      <div className="pair">
        <h3>
          Question {index + 1} · {category(q)}
        </h3>
        <span className="chip">{error || 'Approved'}</span>
      </div>
      {q._scan?.reasons.length ? (
        <div className="notice border-amber-500/50">
          {q._scan.reasons.join(' · ')}
          {q._scan.readings && (
            <details className="mt-2">
              <summary>Compare readings and use a draft</summary>
              <div className="duo mt-3">
                {q._scan.readings.map((r, i) => (
                  <div key={i} className="space-y-2 whitespace-pre-wrap">
                    <strong>{q._scan?.models[i]}</strong>
                    <p>{r.question}</p>
                    {r.options.map((o, j) => (
                      <p key={j}>
                        {letters[j]}. {o}
                      </p>
                    ))}
                    <p>{r.solution}</p>
                    {q.img && !q._visualQuestion && r.question && r.options.length === q.opts.length &&
                      <Button size="sm" variant="outline" onClick={() => replace({
                        ...q, _approval: undefined, _scan: { ...q._scan!, edited: true },
                        q: r.question, opts: [...r.options], sourceImage: q._originalimg || q.img!,
                        img: null, _originalimg: undefined,
                      })}>Use question draft</Button>}
                    {q.expImg && !q._visualSolution && r.solution &&
                      <Button size="sm" variant="outline" onClick={() => replace({
                        ...q, _approval: undefined, _scan: { ...q._scan!, edited: true },
                        exp: r.solution, sourceSolution: q._originalexpImg || q.expImg!,
                        expImg: null, _originalexpImg: undefined,
                      })}>Use solution draft</Button>}
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      ) : (
        q._scan?.models.length === 2 && <p className="text-xs">{q._scan.models.join(' · ')}</p>
      )}
      {(q._visualQuestion || q._visualSolution) && (
        <p>Possible diagram detected. Check the image carefully.</p>
      )}
      <div className={original || originalSolution ? 'duo' : 'stack'}>
        {(original || originalSolution) && (
          <div className="stack">
            <h3>Original scans</h3>
            {original && (
              <>
                {image(source, 'Original question')}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    restore({
                      img: source,
                      q: '',
                      opts: q.opts.map((_, i) => letters[i]),
                      optImgs: q.opts.map(() => null),
                    })
                  }
                >
                  Restore question scan
                </Button>
              </>
            )}
            {originalSolution && (
              <>
                {image(solution, 'Original solution')}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => restore({ expImg: solution, exp: '' })}
                >
                  Restore solution scan
                </Button>
              </>
            )}
          </div>
        )}
        <div className="stack well p-4 whitespace-pre-wrap">
          <div className="pair">
            <h3>For students</h3>
            <span>
              +{marks} / −{neg}
            </span>
          </div>
          <div>
            {q.q}
            {q.textHi && <p>{q.textHi}</p>}
          </div>
          {image(q.img, 'Question scan')}
          <div className="space-y-2">
            {q.opts.map((o, i) => (
              <div
                key={i}
                className={
                  'rounded-lg border p-2 ' + (i === q.ans ? 'border-emerald-600 bg-emerald-500/10' : '')
                }
              >
                <b>{letters[i]}</b>
                {o && o !== letters[i] ? '. ' + o : ''}
                {q.optionsHi?.[i] && <p>{q.optionsHi[i]}</p>}
                {image(q.optImgs[i], 'Option ' + letters[i])}
              </div>
            ))}
          </div>
          <strong>Answer key · {letters[q.ans] || 'Missing'}</strong>
          {q.exp && (
            <div>
              <h3>Solution</h3>
              {q.exp}
            </div>
          )}
          {image(q.expImg, 'Solution scan')}
        </div>
      </div>
      {urls.some((s) => failed.has(s)) && (
        <p role="alert">Image unavailable. Fix the scan before approval.</p>
      )}
      <div className="pair">
        <Button variant="outline" onClick={edit}>
          <Pencil /> Edit question
        </Button>
        {!error && (
          <Button variant="outline" onClick={() => replace({ ...q, _approval: undefined })}>
            Reopen review
          </Button>
        )}
        {error && (
          <Button disabled={!ready || error !== 'Needs approval'} onClick={approveCurrent}>
            <Check /> {more ? 'Approve & next' : 'Approve question'}
          </Button>
        )}
      </div>
    </div>
  )
}
