import { useMemo, useState } from 'react'
import {
  Check,
  Pencil,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ScanSearch,
  RefreshCw,
  Sigma,
  AlertTriangle,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react'
import { Button, useStudio } from './ui'
import { approve, type Draft, type Question, type ImageUrl } from './paper'
import { FormulaEditorModal, MathText } from './FormulaEditor'
import type { DetectedRegion, VerificationStatus } from '../../src/contentBlocks'

const letters = 'ABCDEF'

const STATUS_LABELS: Record<VerificationStatus, string> = {
  matched: 'Matched',
  needs_review: 'Needs Review',
  low_confidence: 'Low Confidence',
  original_image_required: 'Original Image Required',
  manually_verified: 'Manually Verified',
  processing_failed: 'Processing Failed',
}

function statusOf(q: Question, err: string): VerificationStatus {
  if (!err && q._approval) return 'manually_verified'
  if (q._scan?.edited) return 'needs_review'
  if (q.verificationStatus) return q.verificationStatus
  if (q._scan?.smart?.verificationStatus) return q._scan.smart.verificationStatus
  if (q._scan?.readings) return 'needs_review'
  if (q.img || q.expImg || q.optImgs.some(Boolean)) return 'original_image_required'
  if (q._scan?.models.length && !q._scan.reasons.length) return 'matched'
  return 'needs_review'
}

function statusTone(status: VerificationStatus): string {
  switch (status) {
    case 'matched':
    case 'manually_verified':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
    case 'low_confidence':
    case 'processing_failed':
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
    case 'original_image_required':
      return 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-transparent'
    default:
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
  }
}

const REGION_COLORS: Record<string, string> = {
  text: 'border-sky-500 bg-sky-500/10',
  math: 'border-violet-500 bg-violet-500/15',
  diagram: 'border-emerald-500 bg-emerald-500/15',
  table: 'border-amber-500 bg-amber-500/15',
  option: 'border-zinc-700 bg-zinc-500/10 dark:border-zinc-300',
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
  const rows = draft.drafts.map((q, i) => ({
    i,
    status: statusOf(q, errors[i]),
    pending: !!errors[i],
    hasOriginal: Boolean(q.originalImage || q.sourceImage || q.img || q.expImg || q.optImgs.some(Boolean)),
  }))

  const filtered = (name: string) =>
    rows.filter((r) => {
      if (name === 'All') return true
      if (name === 'Pending') return r.pending
      if (name === 'Approved') return !r.pending
      if (name === 'Matched') return r.status === 'matched'
      if (name === 'Needs Review') return r.status === 'needs_review'
      if (name === 'Low Confidence') return r.status === 'low_confidence'
      if (name === 'Original Image Required') return r.status === 'original_image_required'
      if (name === 'Manually Verified') return r.status === 'manually_verified'
      if (name === 'Processing Failed') return r.status === 'processing_failed'
      return true
    })

  const pending = filtered('Pending').length
  const q = draft.drafts[index]
  const visible = filtered(filter)
  const active = visible.some((r) => r.i === index)
  const eligible = visible.filter((r) => r.pending && r.i !== index)
  const next = eligible.find((r) => r.i > index) || eligible[0]

  const approveCurrent = () =>
    run(async () => {
      const saved = await approve({ ...q, verificationStatus: 'manually_verified' }, draft.meta, api)
      replace(saved)
      const target = next || rows.find((r) => r.pending && r.i !== index)
      if (!next) select('All')
      if (target) pick(target.i)
      document.getElementById('review-content')?.scrollIntoView({ block: 'start' })
    })

  const filterNames = [
    'All',
    'Pending',
    'Approved',
    'Matched',
    'Needs Review',
    'Low Confidence',
    'Original Image Required',
    'Manually Verified',
    'Processing Failed',
  ]

  return (
    <>
      <div className="pair">
        <div>
          <h2>OneAI Verification Dashboard</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Compare original scans with converted math, verify flagged symbols, and approve before publishing.
          </p>
        </div>
        <strong role="status" className="tabular-nums">
          {rows.length - pending} / {rows.length} approved
        </strong>
      </div>
      <progress
        aria-label="Approved questions"
        className="w-full h-2 accent-zinc-900 dark:accent-zinc-100 rounded-full"
        max={rows.length}
        value={rows.length - pending}
      />
      <div className="flex flex-wrap gap-1.5">
        {filterNames.map((name) => {
          const list = filtered(name)
          if (!list.length && name !== 'All' && name !== filter) return null
          return (
            <button
              key={name}
              type="button"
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
      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-auto p-1 well">
        {visible.map((r) => (
          <Button
            key={r.i}
            size="sm"
            variant={r.i === index ? 'default' : 'outline'}
            aria-pressed={r.i === index}
            title={`${STATUS_LABELS[r.status]} · ${errors[r.i] || 'Approved'}`}
            onClick={() => pick(r.i)}
            className="gap-1"
          >
            {!r.pending && <Check size={12} />}Q{r.i + 1}
          </Button>
        ))}
      </div>
      {active && (
        <ReviewItem
          key={index}
          q={q}
          index={index}
          error={errors[index]}
          status={rows[index].status}
          edit={edit}
          replace={(updated) => {
            select('All')
            replace(updated)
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

function ZoomableScan({
  src,
  alt,
  regions,
  selectedRegionId,
  onSelectRegion,
  onLoad,
  onError,
}: {
  src: string
  alt: string
  regions?: DetectedRegion[]
  selectedRegionId?: string | null
  onSelectRegion?: (r: DetectedRegion) => void
  onLoad: () => void
  onError: () => void
}) {
  const [zoom, setZoom] = useState(1)
  const [showBoxes, setShowBoxes] = useState(true)
  return (
    <div className="rounded-xl border bg-white dark:bg-zinc-950 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b bg-muted/40 text-xs">
        <span className="font-medium truncate">{alt}</span>
        <div className="flex items-center gap-1 shrink-0">
          {regions && regions.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBoxes((v) => !v)}
              title="Toggle detected regions"
              className="px-2 py-0.5 rounded border bg-background hover:bg-muted inline-flex items-center gap-1"
            >
              {showBoxes ? <EyeOff size={12} /> : <Eye size={12} />}
              Regions
            </button>
          )}
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
            className="p-1 rounded border bg-background hover:bg-muted"
          >
            <ZoomOut size={12} />
          </button>
          <span className="tabular-nums w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
            className="p-1 rounded border bg-background hover:bg-muted"
          >
            <ZoomIn size={12} />
          </button>
          {zoom !== 1 && (
            <button
              type="button"
              aria-label="Reset zoom"
              onClick={() => setZoom(1)}
              className="p-1 rounded border bg-background hover:bg-muted"
            >
              <RotateCcw size={12} />
            </button>
          )}
        </div>
      </div>
      <div className="overflow-auto max-h-[420px] p-2 bg-white">
        <div className="relative inline-block origin-top-left" style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}>
          <img className="block max-w-full rounded bg-white" src={src} alt={alt} onLoad={onLoad} onError={onError} />
          {showBoxes &&
            regions?.map((r) => {
              if (!r.imageWidth || !r.imageHeight) return null
              const [x, y, w, h] = r.box
              const selected = selectedRegionId === r.id
              return (
                <button
                  key={r.id}
                  type="button"
                  title={`${r.label || r.kind}${r.confidence != null ? ` (${Math.round(r.confidence * 100)}%)` : ''}${r.engine ? ` · ${r.engine}` : ''}`}
                  onClick={() => onSelectRegion?.(r)}
                  className={
                    'absolute border-2 transition-all ' +
                    (REGION_COLORS[r.kind] || 'border-zinc-500') +
                    (selected ? ' ring-2 ring-black dark:ring-white z-10' : ' hover:z-10')
                  }
                  style={{
                    left: `${(x / r.imageWidth) * 100}%`,
                    top: `${(y / r.imageHeight) * 100}%`,
                    width: `${(w / r.imageWidth) * 100}%`,
                    height: `${(h / r.imageHeight) * 100}%`,
                  }}
                />
              )
            })}
        </div>
      </div>
    </div>
  )
}

function ReviewItem({
  q,
  index,
  error,
  status,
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
  status: VerificationStatus
  edit: () => void
  replace: (q: Question) => void
  approveCurrent: () => void
  more: boolean
  marks: number
  neg: number
}) {
  const { api, run, notify } = useStudio()
  const [loaded, setLoaded] = useState<Set<string>>(new Set())
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const [selectedRegion, setSelectedRegion] = useState<DetectedRegion | null>(null)
  const [regionRetryResult, setRegionRetryResult] = useState<{
    rapidText?: string
    tesseractText?: string
    latex?: string
    engines?: string[]
  } | null>(null)
  const [formulaTarget, setFormulaTarget] = useState<{ kind: 'q' | 'exp' | 'opt'; optIdx?: number; initial: string } | null>(null)

  const source = q.originalImage || q.sourceImage || q._originalimg
  const solution = q.originalSolutionImage || q.sourceSolution || q._originalexpImg
  const urls = useMemo(
    () => [source, solution, q.img, q.expImg, ...q.optImgs].filter((s): s is string => !!s),
    [source, solution, q.img, q.expImg, q.optImgs],
  )
  const ready = urls.every((s) => loaded.has(s))
  const meta = q.verificationMeta || q._scan?.smart?.verificationMeta
  const regions = q._scan?.smart?.detectedRegions
  const solRegions = q._scan?.smart?.solutionRegions
  const smartReadings = q._scan?.smart?.readings

  const markLoaded = (url: string) => setLoaded((old) => new Set(old).add(url))
  const markFailed = (url: string) => setFailed((old) => new Set(old).add(url))

  const image = (url: ImageUrl | undefined, alt: string) =>
    url && (
      <img
        className="max-w-full rounded-lg bg-white border"
        src={url}
        alt={alt}
        onLoad={() => markLoaded(url)}
        onError={() => markFailed(url)}
      />
    )

  const restore = (delta: Partial<Question>) =>
    replace({
      ...q,
      ...delta,
      _approval: undefined,
      verificationStatus: 'original_image_required',
      _scan: q._scan ? { ...q._scan, edited: true } : undefined,
    })

  const retryRegion = () => {
    if (!selectedRegion || !source) return
    run(async () => {
      const res = await api<{
        ok: boolean
        rapidText?: string
        tesseractText?: string
        latex?: string
        engines?: string[]
      }>('admin/import/retry-region', 'POST', {
        image: source,
        box: selectedRegion.box,
        mode: selectedRegion.kind === 'math' || selectedRegion.kind === 'option' ? 'auto' : 'text',
      })
      setRegionRetryResult(res)
      notify(`Region retried (${(res.engines || []).join(', ') || 'done'})`)
    })
  }

  const applyFormula = (latex: string, wrapMode: 'inline' | 'display' | 'raw') => {
    const formatted = wrapMode === 'display' ? `\\[${latex}\\]` : wrapMode === 'inline' ? `$${latex}$` : latex
    if (!formulaTarget) return
    if (formulaTarget.kind === 'q') {
      replace({ ...q, q: q.q ? `${q.q} ${formatted}` : formatted, _approval: undefined, _scan: q._scan ? { ...q._scan, edited: true } : undefined })
    } else if (formulaTarget.kind === 'exp') {
      replace({ ...q, exp: q.exp ? `${q.exp}\n${formatted}` : formatted, _approval: undefined, _scan: q._scan ? { ...q._scan, edited: true } : undefined })
    } else if (formulaTarget.kind === 'opt' && formulaTarget.optIdx !== undefined) {
      replace({
        ...q,
        opts: q.opts.map((o, i) => (i === formulaTarget.optIdx ? formatted : o)),
        _approval: undefined,
        _scan: q._scan ? { ...q._scan, edited: true } : undefined,
      })
    }
  }

  const hasOriginalLeft = Boolean(source || solution)

  return (
    <div id="review-content" className="stack scroll-mt-20 [overflow-wrap:anywhere]">
      {formulaTarget && (
        <FormulaEditorModal
          initialLatex={formulaTarget.initial}
          onInsert={applyFormula}
          onClose={() => setFormulaTarget(null)}
        />
      )}

      <div className="pair">
        <div className="flex items-center gap-2 flex-wrap">
          <h3>Question {index + 1}</h3>
          <span className={`chip border ${statusTone(status)}`}>{STATUS_LABELS[status]}</span>
          {meta?.confidence != null && (
            <span className="chip tabular-nums" title="Real OCR engine confidence (not fabricated)">
              OCR conf: {Math.round(meta.confidence * 100)}%
            </span>
          )}
          {meta?.symbolicVerified && <span className="chip">SymPy verified</span>}
        </div>
        <span className="chip">{error || 'Approved'}</span>
      </div>

      {meta?.engines?.length ? (
        <p className="text-xs text-muted-foreground">
          Engines: {meta.engines.join(' · ')}
          {meta.processingMs != null ? ` · ${(meta.processingMs / 1000).toFixed(2)}s` : ''}
          {meta.fallbackUsed ? ' · Server OCR fallback used' : ''}
        </p>
      ) : null}

      {(meta?.confusionFlags?.length || q._scan?.reasons.length) ? (
        <div className="notice border-amber-500/50 space-y-2">
          <div className="flex items-start gap-2">
            <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />
            <div className="space-y-1 text-xs">
              {q._scan?.reasons.length ? <p className="text-foreground font-medium">{q._scan.reasons.join(' · ')}</p> : null}
              {meta?.confusionFlags?.length ? (
                <p className="text-amber-700 dark:text-amber-300 font-semibold">
                  Symbol check: {meta.confusionFlags.join(' · ')} — compare carefully against original scan.
                </p>
              ) : null}
            </div>
          </div>

          {(smartReadings || q._scan?.readings) && (
            <details className="pt-1 border-t border-amber-500/25">
              <summary className="text-xs">Compare OCR engine results</summary>
              {smartReadings ? (
                <div className="grid sm:grid-cols-2 gap-3 mt-2 text-xs">
                  {Object.entries(smartReadings.question || {}).map(([engine, val]) =>
                    val ? (
                      <div key={engine} className="p-2 rounded-lg border bg-background">
                        <strong className="uppercase tracking-wide text-[10px] text-muted-foreground">{engine}</strong>
                        <p className="mt-1 whitespace-pre-wrap text-foreground">{val}</p>
                      </div>
                    ) : null,
                  )}
                </div>
              ) : (
                <div className="duo mt-2">
                  {q._scan?.readings?.map((r, i) => (
                    <div key={i} className="space-y-1 whitespace-pre-wrap text-xs p-2 border rounded-lg bg-background">
                      <strong>{q._scan?.models[i]}</strong>
                      <p>{r.question}</p>
                      {r.options.map((o, j) => (
                        <p key={j}>
                          {letters[j]}. {o}
                        </p>
                      ))}
                      <p>{r.solution}</p>
                    </div>
                  ))}
                </div>
              )}
            </details>
          )}
        </div>
      ) : null}

      <div className={hasOriginalLeft ? 'grid lg:grid-cols-2 gap-4 items-start' : 'stack'}>
        {/* LEFT PANEL: Original scans with zoom & detected region overlays */}
        {hasOriginalLeft && (
          <div className="stack !gap-3">
            <div className="pair">
              <h3 className="text-sm">Original scans</h3>
              {selectedRegion && (
                <Button size="sm" variant="outline" onClick={retryRegion}>
                  <RefreshCw size={12} /> Retry region ({selectedRegion.label || selectedRegion.kind})
                </Button>
              )}
            </div>
            {source && (
              <ZoomableScan
                src={source}
                alt="Original question scan"
                regions={regions}
                selectedRegionId={selectedRegion?.id}
                onSelectRegion={(r) => {
                  setSelectedRegion(r)
                  setRegionRetryResult(null)
                }}
                onLoad={() => markLoaded(source)}
                onError={() => markFailed(source)}
              />
            )}
            {regionRetryResult && (
              <div className="well p-3 text-xs space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <ScanSearch size={13} /> Region re-read ({(regionRetryResult.engines || []).join(' · ')})
                </div>
                {regionRetryResult.rapidText && <p>RapidOCR: {regionRetryResult.rapidText}</p>}
                {regionRetryResult.tesseractText && <p>Tesseract: {regionRetryResult.tesseractText}</p>}
                {regionRetryResult.latex && (
                  <div className="pt-1">
                    <span className="text-muted-foreground">LaTeX-OCR: </span>
                    <code>{regionRetryResult.latex}</code>
                    <div className="mt-1">
                      <MathText text={`$${regionRetryResult.latex}$`} />
                    </div>
                  </div>
                )}
              </div>
            )}
            {source && source !== q.img && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  restore({
                    img: source,
                    q: '',
                    opts: q.opts.map((_, i) => letters[i]),
                    optImgs: q.opts.map(() => null),
                    contentBlocks: undefined,
                    optionBlocks: undefined,
                  })
                }
              >
                Restore original question image
              </Button>
            )}
            {solution && (
              <>
                <ZoomableScan
                  src={solution}
                  alt="Original solution scan"
                  regions={solRegions}
                  onLoad={() => markLoaded(solution)}
                  onError={() => markFailed(solution)}
                />
                {solution !== q.expImg && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => restore({ expImg: solution, exp: '', solutionBlocks: undefined })}
                  >
                    Restore original solution image
                  </Button>
                )}
              </>
            )}
          </div>
        )}

        {/* RIGHT PANEL: Converted editable & KaTeX-rendered student preview */}
        <div className="stack well p-4 whitespace-pre-wrap !gap-4">
          <div className="pair">
            <h3 className="text-sm">Converted question (Student view)</h3>
            <span className="chip tabular-nums">
              +{marks} / −{neg}
            </span>
          </div>

          <div className="space-y-2 text-[15px] leading-relaxed">
            {q.passageText && (
              <div className="p-3 rounded-lg border bg-background/70 text-xs">
                <strong className="uppercase text-[10px] tracking-wider block mb-1">Passage</strong>
                <MathText text={q.passageText} />
              </div>
            )}
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <MathText text={q.q} />
                {q.textHi && (
                  <p className="mt-1 text-muted-foreground">
                    <MathText text={q.textHi} />
                  </p>
                )}
              </div>
              <Button
                size="sm"
                variant="ghost"
                title="Insert/edit formula in stem"
                onClick={() => setFormulaTarget({ kind: 'q', initial: '' })}
              >
                <Sigma size={14} />
              </Button>
            </div>
            {q.img && image(q.img, 'Question diagram')}
          </div>

          <div className="space-y-2">
            {q.opts.map((o, i) => {
              const cropUrl = q._scan?.smart?.optionCropUrls?.[i]
              const isAnswer = q.correctIndices?.length ? q.correctIndices.includes(i) : i === q.ans
              return (
                <div
                  key={i}
                  className={
                    'rounded-xl border p-2.5 bg-background flex items-start justify-between gap-2 ' +
                    (isAnswer ? 'border-emerald-600 ring-1 ring-emerald-500/30' : '')
                  }
                >
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <b className="inline-grid place-items-center w-6 h-6 rounded bg-muted text-xs">{letters[i]}</b>
                      {o && o !== letters[i] && <MathText text={o} />}
                      {isAnswer && <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">Excel key</span>}
                    </div>
                    {cropUrl && cropUrl !== q.optImgs[i] && (
                      <img src={cropUrl} alt={`Original option ${letters[i]}`} className="max-h-9 rounded border bg-white p-0.5" />
                    )}
                    {q.optionsHi?.[i] && (
                      <p className="text-xs text-muted-foreground">
                        <MathText text={q.optionsHi[i]} />
                      </p>
                    )}
                    {image(q.optImgs[i], 'Option ' + letters[i])}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    title={`Edit Option ${letters[i]} formula`}
                    onClick={() => setFormulaTarget({ kind: 'opt', optIdx: i, initial: o })}
                  >
                    <Sigma size={13} />
                  </Button>
                </div>
              )
            })}
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <Lock size={13} />
            Authoritative Excel Answer Key:{' '}
            {q.questionType === 'numeric'
              ? String(q.numericAnswer ?? 'Missing')
              : q.correctIndices?.length
                ? q.correctIndices.map((i) => letters[i]).join(', ')
                : letters[q.ans] || 'Missing'}
          </div>

          <div className="space-y-2 border-t pt-3">
            <div className="pair">
              <h3 className="text-sm">Solution</h3>
              <Button size="sm" variant="ghost" onClick={() => setFormulaTarget({ kind: 'exp', initial: '' })}>
                <Sigma size={13} /> Add formula
              </Button>
            </div>
            {q.exp ? (
              <div className="text-sm leading-relaxed space-y-1">
                <MathText text={q.exp} />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No solution text extracted.</p>
            )}
            {image(q.expImg, 'Solution diagram')}
          </div>
        </div>
      </div>

      {urls.some((s) => failed.has(s)) && <p role="alert">Image unavailable. Fix the scan before approval.</p>}
      <div className="pair">
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={edit}>
            <Pencil size={14} /> Edit question
          </Button>
          {!error && (
            <Button variant="outline" onClick={() => replace({ ...q, _approval: undefined })}>
              Reopen review
            </Button>
          )}
        </div>
        {error && (
          <Button disabled={!ready || error !== 'Needs approval'} onClick={approveCurrent}>
            <Check size={14} /> {more ? 'Approve & next' : 'Approve question'}
          </Button>
        )}
      </div>
    </div>
  )
}
