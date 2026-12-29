import { useEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Moon,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

type PdfDoc = {
  numPages: number
  getPage: (n: number) => Promise<{
    getViewport: (opts: { scale: number }) => { width: number; height: number }
    render: (opts: {
      canvasContext: CanvasRenderingContext2D
      viewport: { width: number; height: number }
    }) => { promise: Promise<void>; cancel: () => void }
  }>
  destroy?: () => Promise<void>
}

type PdfJsLib = {
  GlobalWorkerOptions: { workerSrc: string }
  getDocument: (opts: {
    url?: string
    data?: ArrayBuffer
    cMapUrl?: string
    cMapPacked?: boolean
    standardFontDataUrl?: string
    wasmUrl?: string
  }) => { promise: Promise<PdfDoc>; destroy?: () => Promise<void> }
}

let cachedPdfJs: Promise<PdfJsLib> | null = null

async function loadPdfJs(): Promise<PdfJsLib> {
  if (cachedPdfJs) return cachedPdfJs
  cachedPdfJs = (async () => {
    const [modRes, workerRes] = await Promise.all([
      fetch('/reader/pdf.min.mjs'),
      fetch('/reader/pdf.worker.min.mjs'),
    ])
    if (!modRes.ok || !workerRes.ok) throw new Error('PDF reader assets unavailable')
    const modUrl = URL.createObjectURL(await modRes.blob())
    const workerUrl = URL.createObjectURL(await workerRes.blob())
    try {
      const lib = (await import(/* webpackIgnore: true */ modUrl)) as PdfJsLib
      lib.GlobalWorkerOptions.workerSrc = workerUrl
      return lib
    } finally {
      URL.revokeObjectURL(modUrl)
    }
  })().catch((err) => {
    cachedPdfJs = null
    throw err
  })
  return cachedPdfJs
}

export function PdfCanvasReader({
  url,
  hi,
  night,
  onToggleNight,
}: {
  url: string
  hi: boolean
  night: boolean
  onToggleNight: () => void
}) {
  const t = (en: string, hindi: string) => (hi ? hindi : en)
  const stageRef = useRef<HTMLDivElement>(null)
  const pageRefs = useRef<(HTMLDivElement | null)[]>([])
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([])

  const [doc, setDoc] = useState<PdfDoc | null>(null)
  const [numPages, setNumPages] = useState(0)
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [renderTick, setRenderTick] = useState(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(2)))
      else if (e.key === '-') setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))
      else if (e.key === 'ArrowRight') goToPage(page + 1)
      else if (e.key === 'ArrowLeft') goToPage(page - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [page, numPages])

  useEffect(() => {
    let cancelled = false
    let loadedDoc: PdfDoc | null = null
    setLoading(true)
    setError('')
    setDoc(null)
    setNumPages(0)
    setPage(1)

    ;(async () => {
      try {
        const [pdfjs, fileRes] = await Promise.all([loadPdfJs(), fetch(url)])
        if (!fileRes.ok) throw new Error('Could not load PDF file')
        const data = await fileRes.arrayBuffer()
        const task = pdfjs.getDocument({
          data,
          cMapUrl: '/reader/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/reader/standard_fonts/',
          wasmUrl: '/reader/wasm/',
        })
        const nextDoc = await task.promise
        if (cancelled) {
          await nextDoc.destroy?.()
          return
        }
        loadedDoc = nextDoc
        setDoc(nextDoc)
        setNumPages(nextDoc.numPages)
      } catch {
        if (!cancelled) setError(t('Could not render preview in this browser.', 'इस ब्राउज़र में प्रीव्यू लोड नहीं हो सका।'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
      loadedDoc?.destroy?.().catch(() => {})
    }
  }, [url])

  useEffect(() => {
    if (!doc || !numPages) return
    let cancelled = false
    const tasks: { cancel: () => void }[] = []

    const renderAll = async () => {
      const stageWidth = stageRef.current?.clientWidth || 880
      const targetCssWidth = Math.max(260, Math.min(stageWidth - 48, 900))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)

      for (let i = 1; i <= numPages; i++) {
        if (cancelled) break
        const canvas = canvasRefs.current[i - 1]
        if (!canvas) continue
        try {
          const pdfPage = await doc.getPage(i)
          if (cancelled) break
          const base = pdfPage.getViewport({ scale: 1 })
          const fitScale = targetCssWidth / base.width
          const cssScale = fitScale * zoom
          const viewport = pdfPage.getViewport({ scale: cssScale * dpr })
          canvas.width = Math.ceil(viewport.width)
          canvas.height = Math.ceil(viewport.height)
          canvas.style.width = `${Math.ceil(base.width * cssScale)}px`
          canvas.style.height = `${Math.ceil(base.height * cssScale)}px`
          const ctx = canvas.getContext('2d')
          if (!ctx) continue
          const renderTask = pdfPage.render({ canvasContext: ctx, viewport })
          tasks.push(renderTask)
          await renderTask.promise
        } catch {}
      }
    }

    renderAll()
    return () => {
      cancelled = true
      tasks.forEach((tsk) => {
        try {
          tsk.cancel()
        } catch {}
      })
    }
  }, [doc, numPages, zoom, renderTick])

  useEffect(() => {
    const onResize = () => setRenderTick((n) => n + 1)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const goToPage = (target: number) => {
    if (!numPages) return
    const next = Math.max(1, Math.min(numPages, target))
    setPage(next)
    const el = pageRefs.current[next - 1]
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleScroll = () => {
    const stage = stageRef.current
    if (!stage || !numPages) return
    const mid = stage.scrollTop + stage.clientHeight * 0.35
    let active = 1
    for (let i = 0; i < numPages; i++) {
      const el = pageRefs.current[i]
      if (el && el.offsetTop <= mid) active = i + 1
    }
    if (active !== page) setPage(active)
  }

  return (
    <div className="lread-pdf-wrap">
      <div className="lib-reader-bar lread-controls">
        <div className="lib-reader-grp">
          <button
            type="button"
            className="lib-bar-btn"
            disabled={!numPages || page <= 1}
            aria-label={t('Previous page', 'पिछला पेज')}
            onClick={() => goToPage(page - 1)}
          >
            <ChevronLeft size={15} />
          </button>
          <span className="lib-bar-label">
            {numPages ? `${t('Page', 'पेज')} ${page} / ${numPages}` : '—'}
          </span>
          <button
            type="button"
            className="lib-bar-btn"
            disabled={!numPages || page >= numPages}
            aria-label={t('Next page', 'अगला पेज')}
            onClick={() => goToPage(page + 1)}
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="lib-reader-grp">
          <button
            type="button"
            className="lib-bar-btn"
            disabled={zoom <= 0.6}
            aria-label={t('Zoom out', 'ज़ूम आउट')}
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))}
          >
            <ZoomOut size={15} />
          </button>
          <span className="lib-bar-label">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="lib-bar-btn"
            disabled={zoom >= 2.4}
            aria-label={t('Zoom in', 'ज़ूम इन')}
            onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(2)))}
          >
            <ZoomIn size={15} />
          </button>
          <button type="button" className="lib-bar-fit" onClick={() => setZoom(1)}>
            {t('Fit', 'फ़िट')}
          </button>
          <button
            type="button"
            className="lib-bar-btn"
            title={night ? t('Light paper', 'लाइट पेपर') : t('Night paper', 'नाइट पेपर')}
            aria-label={night ? t('Light paper', 'लाइट पेपर') : t('Night paper', 'नाइट पेपर')}
            onClick={onToggleNight}
          >
            {night ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        onScroll={handleScroll}
        className={'lib-reader-stage lread-stage' + (night ? ' is-night' : '')}
      >
        {loading && (
          <div className="lib-reader-state">
            <div className="lib-spinner" aria-hidden="true" />
            <p>{t('Rendering pages…', 'पेज लोड हो रहे हैं…')}</p>
          </div>
        )}
        {!loading && error && (
          <div className="lib-reader-state">
            <p>{error}</p>
            <div className="lib-reader-fallback">
              <a href={url} target="_blank" rel="noreferrer" className="lib-btn-primary">
                {t('Open PDF in tab', 'नई टैब में खोलें')} <ExternalLink size={14} />
              </a>
              <a href={url} download className="lib-btn-ai">
                <Download size={14} /> {t('Download', 'डाउनलोड')}
              </a>
            </div>
          </div>
        )}
        {!error &&
          Array.from({ length: numPages }, (_, i) => (
            <div
              key={i}
              ref={(el) => {
                pageRefs.current[i] = el
              }}
              className="lib-page-wrap"
            >
              <div className="lib-page-sheet">
                <canvas
                  ref={(el) => {
                    canvasRefs.current[i] = el
                  }}
                />
              </div>
              <span className="lib-page-num">
                {t('Page', 'पेज')} {i + 1} / {numPages}
              </span>
            </div>
          ))}
      </div>
    </div>
  )
}
