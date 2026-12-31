import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileArchive,
  FileSpreadsheet,
  FileUp,
  Image as ImageIcon,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import {
  Button,
  Input,
  Pick,
  Spinner,
  TextField,
  Toggle,
  Empty,
  useStudio,
} from './ui'
import { count, errorText, type Paper } from './api'
import {
  approve,
  blank,
  fromPublished,
  kinds,
  languages,
  modes,
  paperVersion,
  publish,
  readDraft,
  saveDraft,
  templates,
  type Draft,
  type Question,
} from './paper'
import {
  importFiles,
  inspectZipAssets,
  milestoneTemplate,
  template,
  type ZipAssetInfo,
} from './import'
import { canRead, readPaperSmart, type OcrMode } from './readScans'
import { download } from './Manage'
import {
  downloadXlsx,
  MILESTONE_XLSX_ROWS,
  STANDARD_XLSX_ROWS,
} from './xlsxTemplate'
import { ImportJobs } from './Operations'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './components/ui/dialog'

type BulkTab = 'upload' | 'assets' | 'jobs'

function fmtBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function BulkUpload({ targetTestId = '' }: { targetTestId?: string }) {
  const {
    data: { tests, taxonomy, storagePending },
    api,
    patch,
    go,
    activeCohort,
    confirm,
    notify,
  } = useStudio()

  const defaultExam =
    (activeCohort && taxonomy.find((t) => t.id === activeCohort)?.id) ||
    taxonomy.find((t) => t.id === 'ssc')?.id ||
    taxonomy[0]?.id ||
    'ssc'

  const [tab, setTab] = useState<BulkTab>('upload')
  const [targetMode, setTargetMode] = useState<'new' | 'existing'>(
    targetTestId && tests.some((t) => t.id === targetTestId) ? 'existing' : 'new',
  )
  const [selectedTestId, setSelectedTestId] = useState(
    targetTestId && tests.some((t) => t.id === targetTestId) ? targetTestId : tests[0]?.id || '',
  )
  const [mergeMode, setMergeMode] = useState<'append' | 'replace'>('append')

  // New test metadata
  const [title, setTitle] = useState('')
  const [exam, setExam] = useState(defaultExam)
  const [cat, setCat] = useState('full')
  const [templateName, setTemplateName] = useState('Standard')
  const [mode, setMode] = useState('ONLINE')
  const [language, setLanguage] = useState('Bilingual')
  const [categorySection, setCategorySection] = useState('')
  const [mins, setMins] = useState('60')
  const [marks, setMarks] = useState('4')
  const [neg, setNeg] = useState('1')
  const [isPro, setIsPro] = useState(false)

  // Separate file state
  const [sheetFile, setSheetFile] = useState<File | null>(null)
  const [zipFile, setZipFile] = useState<File | null>(null)
  const [extraImages, setExtraImages] = useState<File[]>([])
  const [sheetDrag, setSheetDrag] = useState(false)
  const [zipDrag, setZipDrag] = useState(false)
  const [comboDrag, setComboDrag] = useState(false)

  // Parsed output
  const [parsing, setParsing] = useState(false)
  const [parseError, setParseError] = useState('')
  const [rows, setRows] = useState<Question[]>([])
  const [skipped, setSkipped] = useState(0)
  const [zipAssets, setZipAssets] = useState<ZipAssetInfo[]>([])
  const [previewImg, setPreviewImg] = useState<{ name: string; url: string } | null>(null)
  const [rowFilter, setRowFilter] = useState<'all' | 'ready' | 'issues' | 'with_img' | 'ocr'>('all')
  const [assetFilter, setAssetFilter] = useState<'all' | 'matched' | 'unused'>('all')

  // Smart OCR state
  const [ocrMode, setOcrMode] = useState<OcrMode>(() => {
    const saved = localStorage.getItem('paperadmin.ocrMode')
    return saved === 'server_ocr' || saved === 'local_mac' ? saved : 'auto'
  })
  const [mathOcr, setMathOcr] = useState(() => localStorage.getItem('paperadmin.mathOcr') !== '0')
  const [localWorkerOnline, setLocalWorkerOnline] = useState<boolean | null>(null)
  const [scanning, setScanning] = useState(false)
  const pauseRef = useRef(false)
  const stopRef = useRef(false)
  const [scanProgress, setScanProgress] = useState<{
    done: number
    total: number
    matched: number
    needsReview: number
    failed: number
    etaSeconds: number | null
    paused: boolean
    notice?: string
  } | null>(null)

  // Publish state
  const [publishing, setPublishing] = useState(false)
  const [publishProgress, setPublishProgress] = useState<{
    done: number
    total: number
    stage: string
  } | null>(null)

  useEffect(() => {
    if (targetTestId && tests.some((t) => t.id === targetTestId)) {
      setTargetMode('existing')
      setSelectedTestId(targetTestId)
    }
  }, [targetTestId, tests])

  useEffect(() => {
    api<{ localWorkerOnline: boolean }>('admin/import/status', 'GET')
      .then((res) => setLocalWorkerOnline(Boolean(res.localWorkerOnline)))
      .catch(() => setLocalWorkerOnline(false))
  }, [api])

  const existingTest: Paper | undefined = useMemo(
    () => (targetMode === 'existing' ? tests.find((t) => t.id === selectedTestId) : undefined),
    [targetMode, tests, selectedTestId],
  )

  const existingSections = useMemo(
    () => [...new Set(tests.map((t) => (t.categorySection || t.seriesTitle || '').trim()).filter(Boolean))].sort(),
    [tests],
  )

  // Re-parse whenever attached files change
  const runParse = async (nextSheet: File | null, nextZip: File | null, nextExtras: File[]) => {
    const files: File[] = []
    if (nextSheet) files.push(nextSheet)
    if (nextZip) files.push(nextZip)
    files.push(...nextExtras)

    setParseError('')
    if (!files.length) {
      setRows([])
      setSkipped(0)
      setZipAssets([])
      return
    }
    setParsing(true)
    try {
      const assets = nextZip ? await inspectZipAssets(nextZip) : []
      setZipAssets(assets)
      const result = await importFiles(files)
      setRows(result.rows)
      setSkipped(result.skipped)
      if (result.title && !title.trim()) setTitle(result.title)
      if (result.rows[0]?.marks && targetMode === 'new') setMarks(String(result.rows[0].marks))
      if (result.rows[0]?.negativeMarks !== undefined && targetMode === 'new') {
        setNeg(String(result.rows[0].negativeMarks))
      }
      notify(`Parsed ${result.rows.length} question${result.rows.length === 1 ? '' : 's'}`)
    } catch (e) {
      setRows([])
      setSkipped(0)
      setParseError(errorText(e))
    } finally {
      setParsing(false)
    }
  }

  const pickSheet = (f: File | null) => {
    setSheetFile(f)
    runParse(f, zipFile, extraImages)
  }
  const pickZip = (f: File | null) => {
    setZipFile(f)
    runParse(sheetFile, f, extraImages)
  }
  const pickCombined = (list: FileList | null) => {
    const files = Array.from(list || [])
    if (!files.length) return
    let nextSheet = sheetFile
    let nextZip = zipFile
    const nextExtras = [...extraImages]
    for (const f of files) {
      if (/\.(xlsx|csv|tsv|txt)$/i.test(f.name)) nextSheet = f
      else if (/\.zip$/i.test(f.name)) nextZip = f
      else if (/\.(png|jpe?g|webp|gif)$/i.test(f.name)) nextExtras.push(f)
    }
    setSheetFile(nextSheet)
    setZipFile(nextZip)
    setExtraImages(nextExtras)
    runParse(nextSheet, nextZip, nextExtras)
  }

  const clearAllFiles = () => {
    setSheetFile(null)
    setZipFile(null)
    setExtraImages([])
    setRows([])
    setSkipped(0)
    setZipAssets([])
    setParseError('')
    setScanProgress(null)
  }

  // Row diagnostics
  const diagnostics = useMemo(() => {
    const seen = new Set<string>()
    return rows.map((d) => {
      const dupKey = d.img || JSON.stringify([d.q.trim().toLowerCase(), d.opts.map((x) => x.trim().toLowerCase())])
      const isDup = seen.has(dupKey)
      seen.add(dupKey)
      const issues: string[] = []
      if (!d.q.trim() && !d.img) issues.push('Missing question')
      if (isDup) issues.push('Duplicate')
      if (d.opts.some((o, i) => !o.trim() && !d.optImgs[i])) issues.push('Missing option')
      if (!Number.isInteger(d.ans) || d.ans < 0 || d.ans >= d.opts.length) issues.push('Missing answer')
      if (storagePending && [d.img, d.expImg, ...d.optImgs].some(Boolean)) issues.push('Drive pending')
      return {
        isDup,
        hasImage: Boolean(d.img || d.expImg || d.optImgs.some(Boolean)),
        needsOcr: canRead(d, true),
        issues,
      }
    })
  }, [rows, storagePending])

  const summary = useMemo(() => {
    const ready = diagnostics.filter((d) => d.issues.length === 0).length
    const withIssues = diagnostics.filter((d) => d.issues.length > 0).length
    const withImages = diagnostics.filter((d) => d.hasImage).length
    const dupes = diagnostics.filter((d) => d.isDup).length
    const needsOcr = diagnostics.filter((d) => d.needsOcr).length
    return { ready, withIssues, withImages, dupes, needsOcr }
  }, [diagnostics])

  // Check which ZIP assets were actually referenced by parsed questions
  const matchedAssetNames = useMemo(() => {
    const used = new Set<string>()
    if (!rows.length || !zipAssets.length) return used
    // Match against raw originalImage/img/expImg/optImgs lengths & prefixes
    const allRefs = new Set<string>()
    for (const q of rows) {
      for (const u of [q.img, q.originalImage, q._originalimg, q.expImg, q.originalSolutionImage, q._originalexpImg, q.passageImage, ...q.optImgs]) {
        if (u) allRefs.add(u)
      }
    }
    for (const a of zipAssets) {
      if (allRefs.has(a.dataUrl)) {
        used.add(a.lower)
      } else {
        // Also consider trimmed images that originated from this asset by checking header signature match if exact not found
        const prefix = a.dataUrl.slice(0, 22)
        if (rows.some((r) => r._originalimg?.startsWith(prefix) && r._originalimg === a.dataUrl)) {
          used.add(a.lower)
        }
      }
    }
    return used
  }, [rows, zipAssets])

  const filteredRows = useMemo(
    () =>
      rows
        .map((q, i) => ({ q, i, diag: diagnostics[i] }))
        .filter(({ diag }) => {
          if (rowFilter === 'ready') return diag.issues.length === 0
          if (rowFilter === 'issues') return diag.issues.length > 0
          if (rowFilter === 'with_img') return diag.hasImage
          if (rowFilter === 'ocr') return diag.needsOcr
          return true
        }),
    [rows, diagnostics, rowFilter],
  )

  const filteredAssets = useMemo(
    () =>
      zipAssets.filter((a) => {
        const isMatched = matchedAssetNames.has(a.lower)
        if (assetFilter === 'matched') return isMatched
        if (assetFilter === 'unused') return !isMatched
        return true
      }),
    [zipAssets, matchedAssetNames, assetFilter],
  )

  const runSmartOcr = async () => {
    if (scanning || !rows.length) return
    pauseRef.current = false
    stopRef.current = false
    setScanning(true)
    try {
      const result = await readPaperSmart(rows, api, {
        mode: ocrMode,
        mathOcr,
        language,
        title: title || existingTest?.title || sheetFile?.name || 'Bulk Smart Import',
        shouldPause: () => pauseRef.current,
        shouldStop: () => stopRef.current,
        progress: ({ done, total, matched, needsReview, failed, etaSeconds, snapshot, notice }) => {
          setScanProgress({ done, total, matched, needsReview, failed, etaSeconds, paused: pauseRef.current, notice })
          setRows([...snapshot])
          if (stopRef.current) return false
        },
      })
      setRows(result.rows)
      notify(`Smart OCR finished${result.message}`)
    } catch (e) {
      notify(errorText(e))
    } finally {
      setScanning(false)
      pauseRef.current = false
    }
  }

  const buildTargetDraft = async (): Promise<{ draft: Draft; key: string; original?: Paper }> => {
    if (targetMode === 'existing') {
      if (!existingTest) throw Error('Select an existing test first.')
      const version = await paperVersion(existingTest)
      const base = fromPublished(existingTest)
      const nextDrafts = mergeMode === 'replace' ? rows : [...base.drafts, ...rows]
      return {
        draft: { ...base, version, drafts: nextDrafts },
        key: 'edit:' + existingTest.id,
        original: existingTest,
      }
    }
    const base = blank(exam)
    const testTitle = title.trim() || sheetFile?.name.replace(/\.(xlsx|csv|tsv|txt)$/i, '') || ''
    if (!testTitle) throw Error('Enter a test title before continuing.')
    return {
      draft: {
        ...base,
        meta: {
          ...base.meta,
          id: 'adm-' + crypto.randomUUID(),
          title: testTitle,
          exam,
          cat,
          template: templateName,
          mode,
          language,
          categorySection: categorySection.trim(),
          mins: Math.max(1, Number(mins) || 60),
          marks: Number(marks) || 4,
          neg: Number(neg) >= 0 ? Number(neg) : 1,
          isPro,
        },
        drafts: rows,
      },
      key: activeCohort ? 'current:' + activeCohort : 'current',
    }
  }

  const sendToStudio = async () => {
    try {
      const { draft, key, original } = await buildTargetDraft()
      await readDraft(key).catch(() => undefined)
      await saveDraft(draft, key)
      notify(`Loaded ${rows.length} questions into Test Studio`)
      go('create', 0, original ? original.id : '')
    } catch (e) {
      notify(errorText(e))
    }
  }

  const approveAndPublish = async () => {
    if (!rows.length || publishing || scanning) return
    if (summary.withIssues > 0) {
      notify('Fix missing options, answers, duplicates, or Drive issues first — or open in Test Studio to edit.')
      return
    }
    let prepared: { draft: Draft; key: string; original?: Paper }
    try {
      prepared = await buildTargetDraft()
    } catch (e) {
      notify(errorText(e))
      return
    }
    const label = prepared.original ? `Update "${prepared.original.title}"?` : `Publish "${prepared.draft.meta.title}"?`
    const ok = await confirm(
      label,
      `${prepared.draft.drafts.length} questions will be verified, images and source Excel/ZIP archived directly to Google Drive, and test saved live.`,
      prepared.original ? 'Upload & update' : 'Upload & publish',
    )
    if (!ok) return

    setPublishing(true)
    setPublishProgress({ done: 0, total: prepared.draft.drafts.length, stage: 'Uploading images & approving questions…' })
    try {
      const approvedList: Question[] = []
      for (let i = 0; i < prepared.draft.drafts.length; i++) {
        const q = prepared.draft.drafts[i]
        const res = await approve(q, prepared.draft.meta, api)
        approvedList.push(res)
        setPublishProgress({
          done: i + 1,
          total: prepared.draft.drafts.length,
          stage: `Approved ${i + 1} / ${prepared.draft.drafts.length} questions`,
        })
      }
      setPublishProgress({
        done: approvedList.length,
        total: approvedList.length,
        stage: 'Saving test to database…',
      })
      const { test } = await publish({ ...prepared.draft, drafts: approvedList }, api, prepared.original)
      const archiveFiles = [sheetFile, zipFile].filter((f): f is File => Boolean(f))
      let archivedCount = 0
      for (const file of archiveFiles) {
        setPublishProgress({
          done: approvedList.length,
          total: approvedList.length,
          stage: `Archiving ${file.name} to Google Drive…`,
        })
        await api(
          'admin/imports/archive?' + new URLSearchParams({ testId: test.id, filename: file.name }),
          'POST',
          file,
        )
        archivedCount++
      }
      patch({ tests: [test, ...tests.filter((t) => t.id !== test.id)] })
      notify(
        `${prepared.original ? 'Updated' : 'Published'} ${test.title}` +
          (archivedCount ? ` · ${archivedCount} source file${archivedCount > 1 ? 's' : ''} saved to Drive` : ''),
      )
      clearAllFiles()
      go('library', 0, test.title)
    } catch (e) {
      notify(errorText(e))
    } finally {
      setPublishing(false)
      setPublishProgress(null)
    }
  }

  return (
    <div className="stack">
      {/* Pen & Pencil style pill tab strip */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="pp-pill-bar">
          {(
            [
              ['upload', 'Question Upload'],
              ['assets', `Image Assets (${zipAssets.length})`],
              ['jobs', 'Import Jobs & History'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="pill-tab"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {(sheetFile || zipFile || rows.length > 0) && tab === 'upload' && (
          <Button variant="outline" size="sm" onClick={clearAllFiles} disabled={publishing || scanning}>
            <RotateCcw size={14} /> Reset files
          </Button>
        )}
      </div>

      {tab === 'jobs' ? (
        <ImportJobs />
      ) : tab === 'assets' ? (
        <section className="surface stack">
          <div className="pair">
            <div>
              <h2>Extracted ZIP Image Assets</h2>
              <p className="text-xs mt-0.5">
                Preview every image from your ZIP archive and verify filenames match your Excel sheet.
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  ['all', `All (${zipAssets.length})`],
                  ['matched', `Matched (${matchedAssetNames.size})`],
                  ['unused', `Unused (${Math.max(0, zipAssets.length - matchedAssetNames.size)})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="section-pill"
                  aria-pressed={assetFilter === id}
                  onClick={() => setAssetFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {!zipAssets.length ? (
            <Empty title="No ZIP archive loaded yet">
              <p className="text-xs max-w-md">
                Upload a `.zip` file containing your question, option, or solution images in the Question Upload tab.
              </p>
              <Button variant="outline" size="sm" onClick={() => setTab('upload')}>
                Go to Question Upload
              </Button>
            </Empty>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
              {filteredAssets.map((a) => {
                const matched = matchedAssetNames.has(a.lower)
                return (
                  <button
                    key={a.lower}
                    type="button"
                    onClick={() => setPreviewImg({ name: a.name, url: a.dataUrl })}
                    className="rounded-xl border bg-background p-2.5 text-left hover:border-indigo-400 transition-colors flex flex-col gap-2"
                  >
                    <div className="aspect-[4/3] rounded-lg bg-white border overflow-hidden grid place-items-center p-1">
                      <img src={a.dataUrl} alt={a.name} className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate" title={a.name}>
                        {a.name}
                      </div>
                      <div className="flex items-center justify-between gap-1 mt-1">
                        <span className="text-[10.5px] text-muted-foreground tabular-nums">{fmtBytes(a.bytes)}</span>
                        <span
                          className={
                            'text-[10px] font-semibold px-1.5 py-0.5 rounded-full ' +
                            (matched
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-800 dark:text-amber-300')
                          }
                        >
                          {matched ? 'Matched' : 'Unused'}
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Step 1: Download Template Card (Pen & Pencil exact style) */}
          <section className="surface stack !gap-4">
            <div className="pair">
              <div>
                <h2>1. Download sheet template</h2>
                <p className="text-xs mt-0.5">
                  Use the exact column headers below so Excel rows and ZIP image filenames match automatically.
                </p>
              </div>
              <span className="chip text-[11px] bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                Images → {storagePending ? 'Drive pending' : 'Google Drive / Server'} · Questions → Database
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => downloadXlsx(MILESTONE_XLSX_ROWS, 'paperone_milestone_template.xlsx', 'Questions')}
              >
                <Download size={14} /> Milestone Excel (.xlsx)
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => downloadXlsx(STANDARD_XLSX_ROWS, 'paperone_standard_template.xlsx', 'Questions')}
              >
                <Download size={14} /> Standard Excel (.xlsx)
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full"
                onClick={() => download(milestoneTemplate, 'paperone_milestone_format.csv')}
              >
                <FileSpreadsheet size={14} /> Milestone CSV
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full"
                onClick={() => download(template, 'paperone_standard_template.csv')}
              >
                <FileSpreadsheet size={14} /> Standard CSV
              </Button>
            </div>
          </section>

          {/* Step 2: Target Destination Card */}
          <section className="surface stack !gap-4">
            <div className="pair">
              <div>
                <h2>2. Choose destination</h2>
                <p className="text-xs mt-0.5">
                  Create a brand-new test from this upload, or push questions straight into an existing published test.
                </p>
              </div>
              <div className="pp-pill-bar">
                <button
                  type="button"
                  className="pill-tab !h-7 !text-[11px]"
                  aria-pressed={targetMode === 'new'}
                  onClick={() => setTargetMode('new')}
                >
                  New Test
                </button>
                <button
                  type="button"
                  className="pill-tab !h-7 !text-[11px]"
                  aria-pressed={targetMode === 'existing'}
                  onClick={() => setTargetMode('existing')}
                >
                  Existing Test
                </button>
              </div>
            </div>

            {targetMode === 'new' ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="sm:col-span-2">
                  <TextField
                    label="Test title *"
                    placeholder="e.g. SSC CGL Mock Test - 05"
                    value={title}
                    change={setTitle}
                    maxLength={200}
                  />
                </div>
                <Pick
                  label="Program / Cohort *"
                  value={exam}
                  options={Object.fromEntries(taxonomy.map((t) => [t.id, `${t.short} — ${t.name}`]))}
                  change={setExam}
                />
                <Pick label="Test type" value={cat} options={kinds} change={setCat} />
                <Pick label="Template" value={templateName} options={templates} change={setTemplateName} />
                <Pick label="Mode" value={mode} options={modes} change={setMode} />
                <Pick label="Language" value={language} options={languages} change={setLanguage} />
                <TextField
                  label="Category section"
                  list="bulk-cat-sections"
                  placeholder="e.g. Milestone Series"
                  value={categorySection}
                  change={setCategorySection}
                />
                <datalist id="bulk-cat-sections">
                  {existingSections.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
                <TextField label="Duration (min)" type="number" min={1} max={720} value={mins} change={setMins} />
                <TextField label="Default +Marks" type="number" min={0.01} step={0.25} value={marks} change={setMarks} />
                <TextField label="Default −Marks" type="number" min={0} step={0.25} value={neg} change={setNeg} />
                <div className="flex items-end pb-1">
                  <div className="w-full rounded-xl border bg-muted/30 px-3.5 py-2.5">
                    <Toggle label="Pass Pro only" checked={isPro} change={setIsPro} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr] gap-4 items-end">
                <Pick
                  label="Target published test *"
                  value={selectedTestId}
                  options={
                    tests.length
                      ? Object.fromEntries(
                          tests.map((t) => [t.id, `[${t.exam.toUpperCase()}] ${t.title} (${count(t)} Qs)`]),
                        )
                      : { '': 'No published tests available' }
                  }
                  change={setSelectedTestId}
                />
                <Pick
                  label="Upload mode"
                  value={mergeMode}
                  options={{
                    append: 'Append to existing questions',
                    replace: 'Replace all existing questions',
                  }}
                  change={(v) => setMergeMode(v as 'append' | 'replace')}
                />
              </div>
            )}
          </section>

          {/* Step 3: Separate Excel + ZIP Upload Dropzones */}
          <section className="surface stack !gap-4">
            <div className="pair">
              <div>
                <h2>3. Upload Excel sheet &amp; Images ZIP</h2>
                <p className="text-xs mt-0.5">
                  Parsed in your browser first. On publish, images and original Excel/ZIP go directly to Google Drive.
                </p>
              </div>
              {parsing && (
                <span className="rowline text-xs text-indigo-600 font-medium">
                  <Spinner /> Parsing files…
                </span>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {/* Excel / CSV Dropzone */}
              <div
                className="pp-dropzone relative min-h-[168px]"
                data-active={sheetDrag ? 'true' : undefined}
                data-filled={sheetFile ? 'true' : undefined}
                onDragOver={(e) => {
                  e.preventDefault()
                  setSheetDrag(true)
                }}
                onDragLeave={() => setSheetDrag(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setSheetDrag(false)
                  const f = Array.from(e.dataTransfer.files).find((x) => /\.(xlsx|csv|tsv|txt)$/i.test(x.name))
                  if (f) pickSheet(f)
                  else notify('Drop a .xlsx, .csv, .tsv or .txt sheet.')
                }}
              >
                <label className="w-full h-full flex flex-col items-center justify-center gap-2 cursor-pointer">
                  <input
                    type="file"
                    aria-label="Upload Excel or CSV sheet"
                    accept=".xlsx,.csv,.tsv,.txt"
                    className="sr-only"
                    onChange={(e) => {
                      pickSheet(e.target.files?.[0] || null)
                      e.target.value = ''
                    }}
                  />
                  <span
                    className={
                      'size-12 rounded-2xl grid place-items-center ' +
                      (sheetFile
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300')
                    }
                  >
                    <FileSpreadsheet size={24} />
                  </span>
                  <strong className="text-[14.5px]">
                    {sheetFile ? sheetFile.name : 'Upload Excel / CSV Sheet'}
                  </strong>
                  <span className="text-xs text-muted-foreground">
                    {sheetFile
                      ? `${fmtBytes(sheetFile.size)} · Click to replace`
                      : 'Supports .xlsx, .csv, .tsv (Standard or Question/Solution sheet)'}
                  </span>
                </label>
                {sheetFile && (
                  <button
                    type="button"
                    aria-label="Remove sheet"
                    onClick={(e) => {
                      e.stopPropagation()
                      pickSheet(null)
                    }}
                    className="absolute top-3 right-3 size-7 rounded-full bg-background border grid place-items-center hover:bg-muted"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Images ZIP Dropzone */}
              <div
                className="pp-dropzone relative min-h-[168px]"
                data-active={zipDrag ? 'true' : undefined}
                data-filled={zipFile ? 'true' : undefined}
                onDragOver={(e) => {
                  e.preventDefault()
                  setZipDrag(true)
                }}
                onDragLeave={() => setZipDrag(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setZipDrag(false)
                  const f = Array.from(e.dataTransfer.files).find((x) => /\.zip$/i.test(x.name))
                  if (f) pickZip(f)
                  else notify('Drop a .zip archive containing question/solution images.')
                }}
              >
                <label className="w-full h-full flex flex-col items-center justify-center gap-2 cursor-pointer">
                  <input
                    type="file"
                    aria-label="Upload Images ZIP archive"
                    accept=".zip"
                    className="sr-only"
                    onChange={(e) => {
                      pickZip(e.target.files?.[0] || null)
                      e.target.value = ''
                    }}
                  />
                  <span
                    className={
                      'size-12 rounded-2xl grid place-items-center ' +
                      (zipFile
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : 'bg-rose-50 dark:bg-rose-950/40 text-[var(--pp-pink)]')
                    }
                  >
                    <FileArchive size={24} />
                  </span>
                  <strong className="text-[14.5px]">
                    {zipFile ? zipFile.name : 'Upload Images ZIP Archive'}
                  </strong>
                  <span className="text-xs text-muted-foreground">
                    {zipFile
                      ? `${zipAssets.length} images extracted · ${fmtBytes(zipFile.size)} · Click to replace`
                      : 'PNG, JPG, WebP, GIF · Safe traversal protection enabled'}
                  </span>
                </label>
                {zipFile && (
                  <button
                    type="button"
                    aria-label="Remove ZIP"
                    onClick={(e) => {
                      e.stopPropagation()
                      pickZip(null)
                    }}
                    className="absolute top-3 right-3 size-7 rounded-full bg-background border grid place-items-center hover:bg-muted"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Quick combined drop bar */}
            <label
              className="rounded-xl border border-dashed px-4 py-3 flex items-center justify-center gap-2 text-xs text-muted-foreground cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-colors"
              style={comboDrag ? { borderColor: 'var(--pp-indigo)', background: 'var(--pp-indigo-soft)' } : undefined}
              onDragOver={(e) => {
                e.preventDefault()
                setComboDrag(true)
              }}
              onDragLeave={() => setComboDrag(false)}
              onDrop={(e) => {
                e.preventDefault()
                setComboDrag(false)
                pickCombined(e.dataTransfer.files)
              }}
            >
              <input
                type="file"
                aria-label="Drop Excel, ZIP, or numbered images together"
                accept=".xlsx,.csv,.tsv,.zip,.txt,image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  pickCombined(e.target.files)
                  e.target.value = ''
                }}
              />
              <UploadCloud size={15} />
              <span>
                Or drop <strong>Excel + ZIP together</strong>, or numbered images (<code>q1.png</code>, <code>q1_sol.png</code> + <code>answers.csv</code>)
              </span>
            </label>

            {parseError && (
              <div role="alert" className="rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
                <AlertTriangle size={17} className="shrink-0 mt-0.5" />
                <span>{parseError}</span>
              </div>
            )}

            {storagePending && (
              <div className="notice text-xs">
                Google Drive setup is pending — text-only tests publish fine, while image questions require Drive connection.
              </div>
            )}
          </section>

          {/* Parsed Results, OCR & Action Bar */}
          {rows.length > 0 && (
            <>
              {/* Diagnostics KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  ['Parsed', rows.length, 'text-foreground'],
                  ['Ready', summary.ready, 'text-emerald-600 dark:text-emerald-400'],
                  ['With images', summary.withImages, 'text-indigo-600 dark:text-indigo-400'],
                  ['Issues', summary.withIssues, summary.withIssues ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'],
                  ['Duplicates', summary.dupes, summary.dupes ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'],
                  ['Skipped rows', skipped, 'text-muted-foreground'],
                ].map(([label, n, color]) => (
                  <div key={label as string} className="surface !p-3.5 text-center">
                    <div className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {label}
                    </div>
                    <div className={'text-2xl font-bold tabular-nums mt-0.5 ' + color}>{n as number}</div>
                  </div>
                ))}
              </div>

              {/* Optional OneAI Smart OCR panel */}
              {summary.needsOcr > 0 && (
                <section className="surface !p-4 sm:!p-5 stack !gap-3.5 border-indigo-200 dark:border-indigo-900/70">
                  <div className="pair">
                    <div className="rowline !gap-2.5">
                      <span className="size-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 grid place-items-center">
                        <Sparkles size={18} />
                      </span>
                      <div>
                        <strong className="text-sm">
                          OneAI Smart OCR ({summary.needsOcr} scanned question{summary.needsOcr === 1 ? '' : 's'} detected)
                        </strong>
                        <p className="text-xs">
                          Extract editable text + LaTeX math while preserving diagram crops and locked Excel answer keys.
                        </p>
                      </div>
                    </div>
                    <div className="rowline !gap-2">
                      {!scanning ? (
                        <Button size="sm" onClick={runSmartOcr} disabled={publishing}>
                          <Sparkles size={14} /> Run Smart OCR
                        </Button>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              pauseRef.current = !pauseRef.current
                              setScanProgress((prev) => (prev ? { ...prev, paused: pauseRef.current } : prev))
                            }}
                          >
                            {scanProgress?.paused ? <Play size={13} /> : <Pause size={13} />}
                            {scanProgress?.paused ? 'Resume' : 'Pause'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              stopRef.current = true
                            }}
                          >
                            <Square size={13} /> Stop
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2">
                    {(
                      [
                        ['auto', 'Auto mode', 'OneAI + CPU OCR fallback'],
                        ['server_ocr', 'Server OCR only', 'Stays on PaperOne server'],
                        ['local_mac', 'Local Mac worker', localWorkerOnline ? 'Worker online' : 'Queue for Mac worker'],
                      ] as const
                    ).map(([id, label, desc]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={ocrMode === id}
                        onClick={() => {
                          setOcrMode(id)
                          localStorage.setItem('paperadmin.ocrMode', id)
                        }}
                        className={
                          'text-left p-2.5 rounded-xl border transition-all ' +
                          (ocrMode === id
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-background hover:bg-muted border-border')
                        }
                      >
                        <div className="text-xs font-semibold flex items-center gap-1.5">
                          {label}
                          {id === 'local_mac' && (
                            <span className={'size-2 rounded-full ' + (localWorkerOnline ? 'bg-emerald-400' : 'bg-slate-400')} />
                          )}
                        </div>
                        <div className={'text-[11px] mt-0.5 ' + (ocrMode === id ? 'opacity-85' : 'text-muted-foreground')}>
                          {desc}
                        </div>
                      </button>
                    ))}
                  </div>
                  <Toggle
                    label="Mathematical OCR (Pix2Tex / LaTeX-OCR per formula region)"
                    checked={mathOcr}
                    change={(on) => {
                      setMathOcr(on)
                      localStorage.setItem('paperadmin.mathOcr', on ? '1' : '0')
                    }}
                  />
                  {scanProgress && scanProgress.total > 0 && (
                    <div className="space-y-1.5 pt-2 border-t">
                      <div className="pair text-xs tabular-nums">
                        <span className="font-medium">
                          {scanProgress.paused ? 'Paused · ' : ''}
                          {scanProgress.done}/{scanProgress.total} processed
                          {scanProgress.etaSeconds != null && !scanProgress.paused
                            ? ` · ~${scanProgress.etaSeconds}s left`
                            : ''}
                        </span>
                        <span className="text-muted-foreground">
                          {scanProgress.matched} matched · {scanProgress.needsReview} review
                          {scanProgress.failed ? ` · ${scanProgress.failed} failed` : ''}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.round((scanProgress.done / scanProgress.total) * 100)}%`,
                            background: 'var(--pp-indigo)',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Publish Progress Bar */}
              {publishProgress && (
                <section className="surface !p-4 space-y-2 border-emerald-300 dark:border-emerald-800">
                  <div className="pair text-xs font-medium">
                    <span className="rowline !gap-2">
                      <Spinner /> {publishProgress.stage}
                    </span>
                    <span className="tabular-nums">
                      {publishProgress.done} / {publishProgress.total}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{
                        width: `${publishProgress.total ? Math.round((publishProgress.done / publishProgress.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </section>
              )}

              {/* Parsed Questions Table (Pen & Pencil Style) */}
              <section className="surface !p-0 overflow-hidden">
                <div className="pp-table-toolbar">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(
                      [
                        ['all', `All (${rows.length})`],
                        ['ready', `Ready (${summary.ready})`],
                        ['issues', `Issues (${summary.withIssues})`],
                        ['with_img', `Images (${summary.withImages})`],
                        ['ocr', `Needs OCR (${summary.needsOcr})`],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        className="section-pill"
                        aria-pressed={rowFilter === id}
                        onClick={() => setRowFilter(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="rowline !gap-2 flex-wrap">
                    <Button variant="outline" size="sm" onClick={sendToStudio} disabled={publishing || scanning}>
                      <Layers size={14} /> Open in Test Studio
                    </Button>
                    <button
                      type="button"
                      className="pp-btn-pink !h-9 !px-4 !text-[13px]"
                      disabled={publishing || scanning || summary.withIssues > 0}
                      onClick={approveAndPublish}
                    >
                      {publishing ? <Spinner /> : <Send size={14} />}
                      {targetMode === 'existing' ? 'Approve & Update Test' : 'Approve & Publish'}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th className="w-12">Q#</th>
                        <th className="min-w-[240px]">Question / Preview</th>
                        <th>Image</th>
                        <th>Subject</th>
                        <th>Type</th>
                        <th>Answer</th>
                        <th>+Marks</th>
                        <th>−Marks</th>
                        <th>Status</th>
                        <th className="text-right w-16">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRows.map(({ q, i, diag }) => (
                        <tr key={i}>
                          <td className="tabular-nums font-semibold text-muted-foreground">
                            {q.sourceOrder || i + 1}
                          </td>
                          <td className="max-w-[320px]">
                            <div className="font-medium truncate">
                              {q.q || (q.img ? 'Image-based question' : '—')}
                            </div>
                            <div className="text-[11px] text-muted-foreground truncate">
                              {q.opts.length} options{q.chapter ? ` · ${q.chapter}` : ''}
                              {q.language ? ` · ${q.language}` : ''}
                            </div>
                          </td>
                          <td>
                            {q.img ? (
                              <button
                                type="button"
                                onClick={() => setPreviewImg({ name: `Question ${i + 1}`, url: q.img! })}
                                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                              >
                                <ImageIcon size={13} /> View{q.expImg ? ' + Sol' : ''}
                              </button>
                            ) : q.expImg ? (
                              <button
                                type="button"
                                onClick={() => setPreviewImg({ name: `Solution ${i + 1}`, url: q.expImg! })}
                                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                              >
                                <ImageIcon size={13} /> Sol only
                              </button>
                            ) : (
                              <span className="text-xs text-muted-foreground">Text</span>
                            )}
                          </td>
                          <td className="min-w-[120px]">
                            <Input
                              aria-label={`Subject for Q${i + 1}`}
                              className="!h-8 !text-xs !px-2"
                              value={q.subj}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((row, idx) => (idx === i ? { ...row, subj: e.target.value } : row)),
                                )
                              }
                            />
                          </td>
                          <td>
                            <span className="chip text-[11px] capitalize">{q.questionType || 'mcq'}</span>
                          </td>
                          <td>
                            <select
                              aria-label={`Answer for Q${i + 1}`}
                              className="!h-8 !w-16 !text-xs !px-2"
                              value={q.ans}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((row, idx) => (idx === i ? { ...row, ans: Number(e.target.value) } : row)),
                                )
                              }
                            >
                              <option value={-1}>—</option>
                              {q.opts.map((_, oi) => (
                                <option key={oi} value={oi}>
                                  {'ABCDEF'[oi]}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="tabular-nums">+{q.marks ?? marks}</td>
                          <td className="tabular-nums">−{q.negativeMarks ?? neg}</td>
                          <td>
                            {diag.issues.length ? (
                              <span className="chip text-[11px] bg-rose-500/15 text-rose-700 dark:text-rose-300">
                                {diag.issues[0]}
                              </span>
                            ) : (
                              <span className="chip text-[11px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                <CheckCircle2 size={11} /> Ready
                              </span>
                            )}
                          </td>
                          <td className="text-right">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              title="Remove row"
                              onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Sticky bottom action footer */}
                <div className="px-5 py-4 border-t bg-slate-50/70 dark:bg-slate-900/40 flex items-center justify-between gap-3 flex-wrap">
                  <div className="text-xs text-muted-foreground">
                    {summary.withIssues > 0 ? (
                      <span className="text-rose-600 dark:text-rose-400 font-medium">
                        {summary.withIssues} row{summary.withIssues === 1 ? '' : 's'} need review — fix inline or open in Test Studio.
                      </span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                        All {rows.length} questions validated &amp; ready to publish!
                      </span>
                    )}
                  </div>
                  <div className="rowline !gap-2 flex-wrap">
                    <Button variant="outline" onClick={sendToStudio} disabled={publishing || scanning}>
                      Edit in Test Studio <ArrowRight size={14} />
                    </Button>
                    <button
                      type="button"
                      className="pp-btn-pink"
                      disabled={publishing || scanning || summary.withIssues > 0}
                      onClick={approveAndPublish}
                    >
                      {publishing ? <Spinner /> : <FileUp size={15} />}
                      {targetMode === 'existing' ? 'Approve & Update Test' : 'Approve & Publish Test'}
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}
        </>
      )}

      {/* Pen & Pencil style floating Download Template FAB */}
      <button
        type="button"
        className="fab-btn fixed right-5 bottom-5 z-30"
        title="Download Milestone Excel Template (.xlsx)"
        aria-label="Download Milestone Excel template"
        onClick={() => downloadXlsx(MILESTONE_XLSX_ROWS, 'paperone_milestone_template.xlsx', 'Questions')}
      >
        <Download size={22} />
      </button>

      {/* Image Preview Dialog */}
      {previewImg && (
        <Dialog open onOpenChange={(open) => !open && setPreviewImg(null)}>
          <DialogContent className="max-w-[min(94vw,680px)] rounded-2xl">
            <DialogTitle>{previewImg.name}</DialogTitle>
            <DialogDescription>Extracted preview from uploaded archive</DialogDescription>
            <div className="rounded-xl border bg-white p-3 grid place-items-center max-h-[65vh] overflow-auto">
              <img src={previewImg.url} alt={previewImg.name} className="max-w-full max-h-[60vh] object-contain" />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
