import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  Check,
  Copy,
  FileText,
  FileUp,
  HelpCircle,
  LockKeyhole,
  Megaphone,
  Pencil,
  PlayCircle,
  Plus,
  Quote,
  RefreshCw,
  Search,
  Settings2,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import {
  type Batch,
  type BatchAnnouncement,
  type BatchConfig,
  type BatchFaq,
  type BatchHomework,
  type BatchLecture,
  type BatchPlan,
  type Catalog,
  type Exam,
  count,
  errorText,
} from './api'
import { Button, Empty, Field, Modal, Pick, Spinner, TextField, Textarea, Toggle, useStudio } from './ui'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './components/ui/dialog'
import { imageData } from './import'

export type BatchTab =
  | 'overview'
  | 'classes'
  | 'homework'
  | 'pdfs'
  | 'plans'
  | 'tests'
  | 'announcements'
  | 'buyers'
  | 'config'

export const DEFAULT_CONFIG: BatchConfig = {
  showNotes: true,
  showDpp: true,
  showDppVideos: false,
  enableDoubt: true,
  enableAnnouncement: true,
  enableTests: true,
  enableExpiry: true,
  markNew: false,
  markTrending: false,
  buyNowCta: false,
}

const CONFIG_FIELDS: Array<[keyof BatchConfig, string, string]> = [
  ['showNotes', 'Show Notes', 'Display PDF notes shelf inside the batch.'],
  ['showDpp', 'Show DPP / Homework', 'Show daily practice problems & assignments.'],
  ['showDppVideos', 'Show DPP Videos', 'Enable video solution tag on DPPs.'],
  ['enableDoubt', 'Enable Doubt', 'Allow students to raise doubts from this batch.'],
  ['enableAnnouncement', 'Enable Announcement', 'Display batch notices & announcements tab.'],
  ['enableTests', 'Attach Tests', 'Show linked mock tests inside this batch.'],
  ['enableExpiry', 'Enable Course Expiry', 'Show plan validity / expiry countdown.'],
  ['markNew', 'Mark as New', 'Highlight with a NEW badge on catalog cards.'],
  ['markTrending', 'Mark Trending', 'Boost batch visibility as Trending.'],
  ['buyNowCta', "Switch 'SUBSCRIBE' to 'BUY NOW'", 'Use direct purchase wording on CTA button.'],
]

export function BatchEditorModal({
  initial,
  taxonomy,
  defaultExam,
  close,
  onSave,
}: {
  initial: Batch | null
  taxonomy: Exam[]
  defaultExam: string
  close: () => void
  onSave: (payload: Record<string, unknown>) => Promise<void>
}) {
  const { api, notify } = useStudio()
  const [id, setId] = useState(initial?.id || '')
  const [batchCode, setBatchCode] = useState(initial?.batchCode || '')
  const [title, setTitle] = useState(initial?.title || '')
  const [subName, setSubName] = useState(initial?.subName || '')
  const [examId, setExamId] = useState(initial?.examId || defaultExam)
  const [category, setCategory] = useState(initial?.category || 'Academic')
  const [batchType, setBatchType] = useState(initial?.batchType || 'REGULAR')
  const [batchMode, setBatchMode] = useState(initial?.batchMode || 'ONLINE')
  const [courseType, setCourseType] = useState(initial?.courseType || 'Regular')
  const [price, setPrice] = useState(String(initial?.price ?? 0))
  const [faculty, setFaculty] = useState(initial?.faculty || '')
  const [language, setLanguage] = useState(initial?.language || 'Bilingual')
  const [subtitle, setSubtitle] = useState(initial?.subtitle || '')
  const [startDate, setStartDate] = useState(initial?.startDate || '')
  const [endDate, setEndDate] = useState(initial?.endDate || '')
  const [classEndDate, setClassEndDate] = useState(initial?.classEndDate || '')
  const [regStartDate, setRegStartDate] = useState(initial?.regStartDate || '')
  const [regEndDate, setRegEndDate] = useState(initial?.regEndDate || '')
  const [thumbnailUrl, setThumbnailUrl] = useState(initial?.thumbnailUrl || '')
  const [subjectsText, setSubjectsText] = useState((initial?.subjects || ['General']).join(', '))
  const [tagsText, setTagsText] = useState((initial?.tags || []).join(', '))
  const [highlightsText, setHighlightsText] = useState((initial?.highlights || []).join('\n'))
  const [isActive, setIsActive] = useState(initial?.isActive !== false)
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 50))
  const [config, setConfig] = useState<BatchConfig>({ ...DEFAULT_CONFIG, ...(initial?.config || {}) })
  const [uploadingThumb, setUploadingThumb] = useState(false)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const uploadThumbnail = async (file: File) => {
    setUploadingThumb(true)
    try {
      const dataUrl = await imageData(file)
      const res = await api<{ url: string }>('upload', 'POST', { dataUrl, purpose: 'website' })
      setThumbnailUrl(res.url)
      notify('Thumbnail uploaded')
    } catch (e) {
      setErr(errorText(e))
    } finally {
      setUploadingThumb(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-[min(96vw,780px)] rounded-3xl max-h-[92dvh] overflow-y-auto p-6">
        <DialogTitle className="text-2xl tracking-tight">{initial ? 'Edit Batch' : 'Create Batch'}</DialogTitle>
        <DialogDescription>
          Full Pen &amp; Pencil-style batch configuration — dates, mapping, subjects, thumbnails &amp; feature flags.
        </DialogDescription>
        <div className="stack !gap-5 pt-2">
          {/* Basic Info & Mapping */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 border-b pb-1.5">
              1. Basic Info &amp; Mapping
            </h3>
            <div className="duo">
              <TextField
                label="Batch Name *"
                placeholder="e.g. IBPS PO Achievers 2027"
                value={title}
                change={(v) => {
                  setTitle(v)
                  if (!initial) {
                    const slug = v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
                    if (!id) setId(slug)
                    if (!batchCode && slug) setBatchCode(`${slug.replace(/-/g, '').toUpperCase().slice(0, 3)}${String(new Date().getFullYear()).slice(-2)}01`)
                  }
                }}
              />
              <TextField label="Sub Name" placeholder="e.g. Prelims + Mains Complete" value={subName} change={setSubName} />
              <TextField label="Batch ID (slug) *" disabled={!!initial} value={id} change={setId} />
              <TextField label="Batch Code *" placeholder="e.g. IBP2701" value={batchCode} change={(v) => setBatchCode(v.toUpperCase())} />
              <Pick
                label="Program / Exam *"
                value={examId}
                options={Object.fromEntries(taxonomy.map((t) => [t.id, `${t.short} — ${t.name}`]))}
                change={setExamId}
              />
              <TextField label="Batch Category" placeholder="e.g. Foundation, Crash Course" value={category} change={setCategory} />
              <Pick
                label="Batch Type *"
                value={batchType}
                options={{
                  REGULAR: 'REGULAR',
                  E_BATCH: 'E_BATCH',
                  CRASH_COURSE: 'CRASH_COURSE',
                  WEBINAR: 'WEBINAR',
                  MENTORSHIP: 'MENTORSHIP',
                  OLYMPIAD_BATCH: 'OLYMPIAD_BATCH',
                }}
                change={(v) => setBatchType(v as NonNullable<Batch['batchType']>)}
              />
              <Pick
                label="Batch Mode *"
                value={batchMode}
                options={{ ONLINE: 'ONLINE', OFFLINE: 'OFFLINE', HYBRID: 'HYBRID' }}
                change={(v) => setBatchMode(v as NonNullable<Batch['batchMode']>)}
              />
              <Pick
                label="Course Type"
                value={courseType}
                options={{
                  Regular: 'Regular',
                  'Crash Course': 'Crash Course',
                  'Weekend Course': 'Weekend Course',
                  'Fast Track': 'Fast Track',
                  'Small Cohort': 'Small Cohort',
                  Masterclass: 'Masterclass',
                }}
                change={setCourseType}
              />
              <Pick
                label="Language"
                value={language}
                options={{ Bilingual: 'Bilingual', Hinglish: 'Hinglish', English: 'English', Hindi: 'Hindi' }}
                change={setLanguage}
              />
              <TextField label="Faculty / Team" placeholder="e.g. Rohit Sharma & Team" value={faculty} change={setFaculty} />
              <TextField
                label="Base Price (₹, 0 = Free)"
                type="number"
                min={0}
                value={price}
                change={setPrice}
              />
            </div>
            <Field label="Short Description">
              <Textarea rows={2} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
            </Field>
            <div className="duo">
              <TextField
                label="Subjects (comma separated) *"
                placeholder="Quant, Reasoning, English, GK"
                value={subjectsText}
                change={setSubjectsText}
              />
              <TextField
                label="Tags (comma separated)"
                placeholder="trending, live, 2027"
                value={tagsText}
                change={setTagsText}
              />
            </div>
          </div>

          {/* Dates */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 border-b pb-1.5">
              2. Schedule &amp; Registration Dates
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <TextField label="Start Date" type="date" value={startDate} change={setStartDate} />
              <TextField label="End Date" type="date" value={endDate} change={setEndDate} />
              <TextField label="Class End Date" type="date" value={classEndDate} change={setClassEndDate} />
              <TextField label="Registration Start" type="date" value={regStartDate} change={setRegStartDate} />
              <TextField label="Registration End" type="date" value={regEndDate} change={setRegEndDate} />
              <TextField label="Display Order" type="number" min={1} value={sortOrder} change={setSortOrder} />
            </div>
          </div>

          {/* Media & Highlights */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 border-b pb-1.5">
              3. Thumbnail &amp; Description Pointers
            </h3>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px]">
                <TextField label="Thumbnail URL" placeholder="/uploads/... or https://..." value={thumbnailUrl} change={setThumbnailUrl} />
              </div>
              <label className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border bg-background hover:bg-muted text-xs font-semibold cursor-pointer">
                {uploadingThumb ? <Spinner /> : <FileUp size={14} />} Upload Banner
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) uploadThumbnail(f)
                    e.target.value = ''
                  }}
                />
              </label>
            </div>
            {thumbnailUrl && (
              <img src={thumbnailUrl} alt="Batch thumbnail" className="max-h-32 rounded-xl border object-cover" />
            )}
            <Field label="Highlights / Bullet points (one per line)">
              <Textarea
                rows={3}
                placeholder={'Live + Recorded lectures\nDaily Practice Problems with solutions\nFull-length mock tests included'}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
              />
            </Field>
          </div>

          {/* Feature Flags */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 border-b pb-1.5">
              4. Batch Config Flags
            </h3>
            <div className="rounded-xl border bg-muted/30 p-3.5">
              <Toggle label="Visible to students" sub="Hide batch from catalog without losing buyer access." checked={isActive} change={setIsActive} />
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {CONFIG_FIELDS.map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium cursor-pointer hover:bg-muted/40"
                >
                  <input
                    type="checkbox"
                    className="pp-checkbox"
                    checked={Boolean(config[key])}
                    onChange={(e) => setConfig((c) => ({ ...c, [key]: e.target.checked }))}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {err && <p className="text-xs text-destructive">{err}</p>}
          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <button
              type="button"
              className="pp-btn-pink"
              disabled={saving || !title.trim() || !id.trim()}
              onClick={async () => {
                setSaving(true)
                setErr('')
                try {
                  await onSave({
                    ...(initial || {}),
                    id,
                    batchCode,
                    title,
                    subName,
                    examId,
                    category,
                    batchType,
                    batchMode,
                    courseType,
                    price: Number(price) || 0,
                    faculty,
                    language,
                    subtitle,
                    startDate,
                    endDate,
                    classEndDate,
                    regStartDate,
                    regEndDate,
                    thumbnailUrl,
                    subjects: subjectsText.split(',').map((s) => s.trim()).filter(Boolean),
                    tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean),
                    highlights: highlightsText.split('\n').map((s) => s.trim()).filter(Boolean),
                    config,
                    isActive,
                    sortOrder: Number(sortOrder) || 50,
                  })
                } catch (e) {
                  setErr(errorText(e))
                  setSaving(false)
                }
              }}
            >
              {saving ? <Spinner /> : initial ? 'Update Batch' : 'Create Batch'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

type Buyer = { id: string; email: string; reference: string; gateway?: string }

export function BatchWorkspace({
  batch,
  allBatches,
  catalog,
  initialTab = 'overview',
  back,
  onEdit,
  onUpdated,
  refreshCatalog,
}: {
  batch: Batch
  allBatches: Batch[]
  catalog: Catalog
  initialTab?: BatchTab
  back: () => void
  onEdit: () => void
  onUpdated: (b: Batch) => void
  refreshCatalog: () => void
}) {
  const { api, data, busy, run, confirm, notify } = useStudio()
  const isSuper = data.role === 'Super Admin'
  const [tab, setTab] = useState<BatchTab>(initialTab)
  const [subjFilter, setSubjFilter] = useState('All')
  const [testSearch, setTestSearch] = useState('')

  // Persist helper for any inner tab mutation
  const saveBatch = async (delta: Partial<Batch>, msg: string) => {
    const res = await api<{ batch: Batch }>('admin/batches', 'POST', { ...batch, ...delta })
    onUpdated(res.batch)
    notify(msg)
  }

  // Class modal state
  const [lecModal, setLecModal] = useState<BatchLecture | 'new' | null>(null)
  // Homework modal state
  const [hwModal, setHwModal] = useState<BatchHomework | 'new' | null>(null)
  // Plan modal state
  const [planModal, setPlanModal] = useState<BatchPlan | 'new' | null>(null)
  const [copyPlanFrom, setCopyPlanFrom] = useState('')
  // Announcement draft
  const [annTitle, setAnnTitle] = useState('')
  const [annBody, setAnnBody] = useState('')
  const [annAud, setAnnAud] = useState<'ALL' | 'PAID' | 'FREE'>('ALL')
  // Config drafts
  const [cfgDraft, setCfgDraft] = useState<BatchConfig>({ ...DEFAULT_CONFIG, ...(batch.config || {}) })
  const [highlightsDraft, setHighlightsDraft] = useState((batch.highlights || []).join('\n'))
  const [faqsDraft, setFaqsDraft] = useState<BatchFaq[]>(batch.faqs || [])
  const [tagsDraft, setTagsDraft] = useState((batch.tags || []).join(', '))

  // PDF upload state
  const [pdfSubject, setPdfSubject] = useState(batch.subjects[0] || '')
  const [pdfTitle, setPdfTitle] = useState('')
  const [pdfFile, setPdfFile] = useState<File>()
  const pdfRef = useRef<HTMLInputElement>(null)
  const [renamePdf, setRenamePdf] = useState<{ id: string; original: string; title: string }>()

  // Buyers state
  const [buyers, setBuyers] = useState<Buyer[] | null>(null)
  const [buyerEmail, setBuyerEmail] = useState('')
  const [buyerRef, setBuyerRef] = useState('')
  const [buyerCheck, setBuyerCheck] = useState(false)
  const [payInfo, setPayInfo] = useState('')
  const [secretCode, setSecretCode] = useState<{ email: string; code: string } | null>(null)

  useEffect(() => {
    setCfgDraft({ ...DEFAULT_CONFIG, ...(batch.config || {}) })
    setHighlightsDraft((batch.highlights || []).join('\n'))
    setFaqsDraft(batch.faqs || [])
    setTagsDraft((batch.tags || []).join(', '))
  }, [batch.id])

  useEffect(() => {
    if (tab !== 'buyers' || !isSuper) return
    let active = true
    api<{ purchases: Buyer[] }>('materials/purchases?batchId=' + encodeURIComponent(batch.id))
      .then((r) => active && setBuyers(r.purchases))
      .catch(() => active && setBuyers([]))
    api<{ enabled: boolean; mode: string }>('payments/config')
      .then((r) => active && setPayInfo(r.enabled ? 'Razorpay · ' + r.mode : 'Razorpay setup pending'))
      .catch(() => active && setPayInfo(''))
    return () => {
      active = false
    }
  }, [tab, batch.id, api, isSuper])

  const batchPdfs = useMemo(
    () => catalog.materials.filter((m) => m.batchId === batch.id),
    [catalog.materials, batch.id],
  )
  const visibleLectures = useMemo(
    () => (batch.lectures || []).filter((l) => subjFilter === 'All' || l.subject === subjFilter),
    [batch.lectures, subjFilter],
  )
  const visibleHw = useMemo(
    () => (batch.homework || []).filter((h) => subjFilter === 'All' || h.subject === subjFilter),
    [batch.homework, subjFilter],
  )
  const attachedIds = useMemo(() => new Set(batch.attachedTestIds || []), [batch.attachedTestIds])
  const filteredTests = useMemo(() => {
    const q = testSearch.toLowerCase().trim()
    return data.tests.filter((t) => !q || `${t.title} ${t.exam} ${t.id}`.toLowerCase().includes(q))
  }, [data.tests, testSearch])
  const examLabel = data.taxonomy.find((t) => t.id === batch.examId)?.name || batch.examId?.toUpperCase() || 'General'

  const tabs: Array<{ id: BatchTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'classes', label: `All Classes (${batch.lectures?.length || 0})` },
    { id: 'homework', label: `Homework / DPP (${batch.homework?.length || 0})` },
    { id: 'pdfs', label: `PDF Notes (${batchPdfs.length})` },
    { id: 'plans', label: `Plans (${batch.plans?.length || 0})` },
    { id: 'tests', label: `Tests (${batch.attachedTestIds?.length || 0})` },
    { id: 'announcements', label: `Announcement (${batch.announcements?.length || 0})` },
    ...(isSuper ? [{ id: 'buyers' as const, label: 'Students / Buyers' }] : []),
    { id: 'config', label: 'Batch Config' },
  ]

  return (
    <div className="stack">
      {/* Breadcrumb & Header */}
      <div className="pair">
        <div className="rowline !gap-2 flex-wrap">
          <Button size="sm" variant="ghost" className="!px-2" onClick={back}>
            <ArrowLeft size={14} /> All Batches
          </Button>
          <span className="text-muted-foreground">/</span>
          <strong className="text-base">{batch.title}</strong>
          <span className="chip text-[10.5px] uppercase">{batch.batchType || 'REGULAR'}</span>
          <span className="chip text-[10.5px] uppercase">{batch.batchMode || 'ONLINE'}</span>
        </div>
        {isSuper && (
          <div className="rowline !gap-2">
            <Button size="sm" variant="outline" onClick={onEdit}>
              <Pencil size={14} /> Edit Batch
            </Button>
          </div>
        )}
      </div>

      {/* Exact Pen & Pencil horizontal scrollable pill tabs strip */}
      <div className="overflow-x-auto pb-1">
        <div className="pp-pill-bar flex-nowrap">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className="pill-tab"
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. OVERVIEW (Exact Pen & Pencil step_51 2x2 Summary Cards!) */}
      {tab === 'overview' && (
        <div className="stack">
          <section className="pp-card-flat p-5 sm:p-6 stack !gap-5">
            <div className="pair border-b pb-3">
              <div>
                <h2 className="text-xl">{batch.title}</h2>
                {batch.subName && <p className="text-xs mt-0.5">{batch.subName}</p>}
              </div>
              <span
                className={
                  'chip font-semibold ' +
                  (batch.price ? 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300')
                }
              >
                {batch.price ? `Starts at ₹${batch.price}` : 'FREE'}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-xl border bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-2">
                <div className="rowline !gap-2 text-xs font-semibold text-muted-foreground">
                  <BookOpen size={15} /> Subjects
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {batch.subjects.map((s) => (
                    <span key={s} className="chip text-xs">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-1">
                <div className="rowline !gap-2 text-xs font-semibold text-muted-foreground">
                  <CalendarClock size={15} /> Schedule &amp; Timings
                </div>
                <div className="font-semibold text-[15px]">
                  {batch.startDate || 'Flexible start'} → {batch.endDate || 'Ongoing'}
                </div>
                {(batch.regStartDate || batch.regEndDate) && (
                  <div className="text-xs text-muted-foreground">
                    Registration: {batch.regStartDate || '—'} to {batch.regEndDate || '—'}
                  </div>
                )}
              </div>
              <div className="rounded-xl border bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-1">
                <div className="rowline !gap-2 text-xs font-semibold text-muted-foreground">
                  <Users size={15} /> Program
                </div>
                <div className="font-semibold text-[15px]">{examLabel}</div>
                <div className="text-xs text-muted-foreground">
                  {batch.category || 'Academic'} · {batch.courseType || 'Regular'} · {batch.language || 'Bilingual'}
                </div>
              </div>
              <div className="rounded-xl border bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-1">
                <div className="rowline !gap-2 text-xs font-semibold text-muted-foreground">
                  <Quote size={15} /> Batch Code
                </div>
                <div className="rowline !gap-2">
                  <code className="font-mono font-bold text-[15px]">{batch.batchCode || batch.id}</code>
                  <button
                    type="button"
                    aria-label="Copy batch code"
                    onClick={() => {
                      navigator.clipboard?.writeText(batch.batchCode || batch.id)
                      notify('Batch code copied')
                    }}
                    className="text-muted-foreground hover:text-indigo-600"
                  >
                    <Copy size={14} />
                  </button>
                </div>
                <div className="text-xs text-muted-foreground">Faculty: {batch.faculty || '—'}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                ['Classes', batch.lectures?.length || 0, 'classes'],
                ['DPPs', batch.homework?.length || 0, 'homework'],
                ['PDF Notes', batchPdfs.length, 'pdfs'],
                ['Plans', batch.plans?.length || 0, 'plans'],
                ['Tests', batch.attachedTestIds?.length || 0, 'tests'],
                ['Notices', batch.announcements?.length || 0, 'announcements'],
              ].map(([lbl, n, dest]) => (
                <button
                  key={lbl as string}
                  type="button"
                  onClick={() => setTab(dest as BatchTab)}
                  className="rounded-xl border p-3 text-center hover:border-indigo-400 transition-colors bg-background"
                >
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{lbl}</div>
                  <div className="text-xl font-bold tabular-nums mt-0.5">{n as number}</div>
                </button>
              ))}
            </div>

            {batch.highlights && batch.highlights.length > 0 && (
              <div className="border-t pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Highlights</h3>
                <ul className="grid sm:grid-cols-2 gap-1.5 text-sm">
                  {batch.highlights.map((h, i) => (
                    <li key={i} className="rowline !gap-2">
                      <Check size={14} className="text-emerald-600 shrink-0" /> {h}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}

      {/* 2. ALL CLASSES */}
      {tab === 'classes' && (
        <div className="stack">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {['All', ...batch.subjects].map((s) => (
                <button key={s} type="button" className="section-pill" aria-pressed={subjFilter === s} onClick={() => setSubjFilter(s)}>
                  {s}
                </button>
              ))}
            </div>
            {isSuper && (
              <button type="button" className="pp-btn-pink !h-9 !px-4 !text-[13px]" onClick={() => setLecModal('new')}>
                <Plus size={15} /> Add Class
              </button>
            )}
          </div>
          <section className="pp-card-flat">
            {!visibleLectures.length ? (
              <div className="p-6">
                <Empty title="No classes scheduled yet">
                  {isSuper && (
                    <Button size="sm" variant="outline" onClick={() => setLecModal('new')}>
                      <Plus size={14} /> Add first lecture
                    </Button>
                  )}
                </Empty>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="w-12">S.No.</th>
                      <th>Lecture Title</th>
                      <th>Subject</th>
                      <th>Chapter</th>
                      <th>Duration</th>
                      <th>Demo</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleLectures.map((l, i) => (
                      <tr key={l.id}>
                        <td className="text-muted-foreground tabular-nums">{i + 1}.</td>
                        <td>
                          <div className="font-semibold flex items-center gap-1.5">
                            <PlayCircle size={14} className="text-indigo-500" /> {l.title}
                          </div>
                          {l.url && <div className="text-[11px] text-muted-foreground truncate max-w-[260px]">{l.url}</div>}
                        </td>
                        <td>
                          <span className="chip text-[11px]">{l.subject}</span>
                        </td>
                        <td className="text-xs">{l.chapter || '—'}</td>
                        <td className="tabular-nums text-xs">{l.duration || '—'}</td>
                        <td>{l.isDemo ? <span className="chip text-[10.5px] bg-emerald-500/15 text-emerald-700">Free Demo</span> : '—'}</td>
                        <td className="text-right whitespace-nowrap">
                          {isSuper && (
                            <div className="inline-flex gap-1">
                              <Button size="icon" variant="ghost" className="size-8" onClick={() => setLecModal(l)}>
                                <Pencil size={14} />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="size-8 text-destructive"
                                onClick={() =>
                                  run(() =>
                                    saveBatch(
                                      { lectures: (batch.lectures || []).filter((x) => x.id !== l.id) },
                                      'Lecture removed',
                                    ),
                                  )
                                }
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          {lecModal && (
            <LectureModal
              initial={lecModal === 'new' ? null : lecModal}
              subjects={batch.subjects}
              close={() => setLecModal(null)}
              onSave={(lec) =>
                run(async () => {
                  const list = batch.lectures || []
                  const next = lecModal === 'new' ? [...list, lec] : list.map((x) => (x.id === lec.id ? lec : x))
                  await saveBatch({ lectures: next }, lecModal === 'new' ? 'Lecture added' : 'Lecture updated')
                  setLecModal(null)
                })
              }
            />
          )}
        </div>
      )}

      {/* 3. HOMEWORK / DPP */}
      {tab === 'homework' && (
        <div className="stack">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {['All', ...batch.subjects].map((s) => (
                <button key={s} type="button" className="section-pill" aria-pressed={subjFilter === s} onClick={() => setSubjFilter(s)}>
                  {s}
                </button>
              ))}
            </div>
            {isSuper && (
              <button type="button" className="pp-btn-pink !h-9 !px-4 !text-[13px]" onClick={() => setHwModal('new')}>
                <Plus size={15} /> Add DPP / Homework
              </button>
            )}
          </div>
          <section className="pp-card-flat">
            {!visibleHw.length ? (
              <div className="p-6">
                <Empty title="No homework or DPPs added yet" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="w-12">S.No.</th>
                      <th>Topic</th>
                      <th>Subject</th>
                      <th>Type</th>
                      <th>Note</th>
                      <th>Submission Date</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleHw.map((h, i) => (
                      <tr key={h.id}>
                        <td className="text-muted-foreground tabular-nums">{i + 1}.</td>
                        <td className="font-semibold">{h.topic}</td>
                        <td>
                          <span className="chip text-[11px]">{h.subject}</span>
                        </td>
                        <td>
                          <span className="chip text-[11px] bg-indigo-500/12 text-indigo-700 dark:text-indigo-300">{h.type}</span>
                        </td>
                        <td className="text-xs max-w-[240px] truncate">{h.note || '—'}</td>
                        <td className="text-xs tabular-nums">{h.submissionDate || '—'}</td>
                        <td className="text-right whitespace-nowrap">
                          {isSuper && (
                            <div className="inline-flex gap-1">
                              <Button size="icon" variant="ghost" className="size-8" onClick={() => setHwModal(h)}>
                                <Pencil size={14} />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="size-8 text-destructive"
                                onClick={() =>
                                  run(() =>
                                    saveBatch(
                                      { homework: (batch.homework || []).filter((x) => x.id !== h.id) },
                                      'Homework removed',
                                    ),
                                  )
                                }
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          {hwModal && (
            <HomeworkModal
              initial={hwModal === 'new' ? null : hwModal}
              subjects={batch.subjects}
              close={() => setHwModal(null)}
              onSave={(hw) =>
                run(async () => {
                  const list = batch.homework || []
                  const next = hwModal === 'new' ? [...list, hw] : list.map((x) => (x.id === hw.id ? hw : x))
                  await saveBatch({ homework: next }, hwModal === 'new' ? 'DPP added' : 'DPP updated')
                  setHwModal(null)
                })
              }
            />
          )}
        </div>
      )}

      {/* 4. PDF NOTES */}
      {tab === 'pdfs' && (
        <section className="surface stack">
          <div className="pair">
            <h2>PDF Notes ({batchPdfs.length})</h2>
            <button type="button" className="pp-refresh-btn" onClick={refreshCatalog}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
          {data.storagePending && (
            <p className="notice text-xs">Google Drive connection pending. PDF publishing is paused.</p>
          )}
          <div className="duo">
            <Pick
              label="Subject"
              options={Object.fromEntries(batch.subjects.map((s) => [s, s]))}
              value={pdfSubject}
              change={setPdfSubject}
            />
            <TextField label="Student-facing title" value={pdfTitle} maxLength={120} change={setPdfTitle} />
          </div>
          <Field label="PDF file · up to 25 MB">
            <input
              ref={pdfRef}
              disabled={busy || data.storagePending}
              accept="application/pdf,.pdf"
              type="file"
              onChange={(e) => {
                const f = e.target.files?.[0]
                setPdfFile(f)
                if (f && !pdfTitle.trim()) setPdfTitle(f.name.replace(/\.pdf$/i, '').slice(0, 120))
              }}
            />
          </Field>
          <button
            type="button"
            className="pp-btn-pink w-fit"
            disabled={!pdfFile || !pdfTitle.trim() || busy || data.storagePending}
            onClick={() =>
              run(async () => {
                if (pdfFile!.size > 25 * 1024 * 1024) throw Error('Choose a PDF up to 25 MB.')
                await api(
                  'materials?' + new URLSearchParams({ batchId: batch.id, subject: pdfSubject, title: pdfTitle.trim() }),
                  'POST',
                  pdfFile,
                )
                setPdfFile(undefined)
                setPdfTitle('')
                if (pdfRef.current) pdfRef.current.value = ''
                refreshCatalog()
                notify('PDF published')
              })
            }
          >
            <FileUp size={15} /> Publish PDF
          </button>
          {batchPdfs.map((m) => (
            <div key={m.id} className="pair pt-3 border-t">
              <div>
                <div className="rowline !gap-2">
                  <FileText size={15} className="text-indigo-500" />
                  <b>{m.title}</b>
                  <span className="chip text-[10.5px]">{m.subject}</span>
                </div>
                <p className="text-xs">
                  {m.pages} pages · {Math.ceil(m.bytes / 1024)} KB · {new Date(m.createdAt).toLocaleDateString()}
                </p>
              </div>
              {isSuper && (
                <div className="rowline !gap-2">
                  <Button size="sm" variant="outline" onClick={() => setRenamePdf({ id: m.id, original: m.title, title: m.title })}>
                    Rename
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    onClick={async () => {
                      if (await confirm('Unpublish ' + m.title + '?', 'Paid offline copies may still open for up to 24 hours.', 'Unpublish')) {
                        run(async () => {
                          await api('materials/' + encodeURIComponent(m.id), 'DELETE')
                          refreshCatalog()
                          notify('PDF unpublished')
                        })
                      }
                    }}
                  >
                    Unpublish
                  </Button>
                </div>
              )}
            </div>
          ))}
          {!batchPdfs.length && <Empty title="No PDFs uploaded in this batch yet" />}
          {renamePdf && (
            <Modal
              title="Rename PDF"
              description="The batch, subject and student access stay the same."
              close={() => setRenamePdf(undefined)}
              footer={
                <Button
                  disabled={busy || !renamePdf.title.trim() || renamePdf.title.trim() === renamePdf.original}
                  onClick={() =>
                    run(async () => {
                      await api('materials/' + encodeURIComponent(renamePdf.id), 'PATCH', {
                        title: renamePdf.title,
                        original: renamePdf.original,
                      })
                      setRenamePdf(undefined)
                      refreshCatalog()
                      notify('PDF renamed')
                    })
                  }
                >
                  Save title
                </Button>
              }
            >
              <TextField label="PDF title" value={renamePdf.title} maxLength={120} change={(t) => setRenamePdf({ ...renamePdf, title: t })} />
            </Modal>
          )}
        </section>
      )}

      {/* 5. PLANS & PRICING (Exact Pen & Pencil step_53!) */}
      {tab === 'plans' && (
        <div className="stack">
          <div className="pair flex-wrap">
            <div className="rowline !gap-2 flex-wrap">
              {allBatches.length > 1 && isSuper && (
                <>
                  <select
                    aria-label="Copy plans from batch"
                    className="w-auto h-9 text-xs"
                    value={copyPlanFrom}
                    onChange={(e) => setCopyPlanFrom(e.target.value)}
                  >
                    <option value="">Copy plans from…</option>
                    {allBatches
                      .filter((b) => b.id !== batch.id && (b.plans?.length || 0) > 0)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} ({b.plans?.length})
                        </option>
                      ))}
                  </select>
                  {copyPlanFrom && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const src = allBatches.find((b) => b.id === copyPlanFrom)
                        if (!src?.plans?.length) return
                        const cloned = src.plans.map((p, i) => ({ ...p, id: `plan-${Date.now()}-${i}` }))
                        run(async () => {
                          await saveBatch({ plans: [...(batch.plans || []), ...cloned] }, `Copied ${cloned.length} plan(s)`)
                          setCopyPlanFrom('')
                        })
                      }}
                    >
                      Copy Plans
                    </Button>
                  )}
                </>
              )}
            </div>
            {isSuper && (
              <button type="button" className="pp-btn-pink !h-9 !px-4 !text-[13px]" onClick={() => setPlanModal('new')}>
                <Plus size={15} /> Add Plan
              </button>
            )}
          </div>
          <section className="pp-card-flat">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-12">S.No.</th>
                    <th>Title</th>
                    <th>Type</th>
                    <th>Price</th>
                    <th>Discount %</th>
                    <th>Effective</th>
                    <th>Duration</th>
                    <th>Duration Type</th>
                    <th>Max Reward Pts</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(batch.plans || []).length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-10 text-center text-muted-foreground text-xs">
                        No plans configured yet — base batch price ₹{batch.price || 0} applies. Click <strong>Add Plan</strong> to create multi-tier validity plans.
                      </td>
                    </tr>
                  ) : (
                    (batch.plans || []).map((p, i) => {
                      const eff = p.type === 'FREE' ? 0 : Math.round(p.price * (1 - p.discountPercent / 100))
                      return (
                        <tr key={p.id}>
                          <td className="text-muted-foreground tabular-nums">{i + 1}.</td>
                          <td>
                            <div className="font-semibold">{p.title}</div>
                            {p.description && <div className="text-xs text-muted-foreground truncate max-w-[200px]">{p.description}</div>}
                          </td>
                          <td>
                            <span className="chip text-[11px]">{p.type}</span>
                          </td>
                          <td className="tabular-nums">₹{p.price}</td>
                          <td className="tabular-nums">{p.discountPercent}%</td>
                          <td className="tabular-nums font-semibold text-emerald-700 dark:text-emerald-300">₹{eff}</td>
                          <td className="tabular-nums">{p.duration}</td>
                          <td>{p.durationType}</td>
                          <td className="tabular-nums">{p.maxRewardPoints}</td>
                          <td className="text-right whitespace-nowrap">
                            {isSuper && (
                              <div className="inline-flex gap-1">
                                <Button size="icon" variant="ghost" className="size-8" onClick={() => setPlanModal(p)}>
                                  <Pencil size={14} />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="size-8 text-destructive"
                                  onClick={() =>
                                    run(() =>
                                      saveBatch(
                                        { plans: (batch.plans || []).filter((x) => x.id !== p.id) },
                                        'Plan removed',
                                      ),
                                    )
                                  }
                                >
                                  <Trash2 size={14} />
                                </Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
          {planModal && (
            <PlanModal
              initial={planModal === 'new' ? null : planModal}
              close={() => setPlanModal(null)}
              onSave={(plan) =>
                run(async () => {
                  const list = batch.plans || []
                  const next = planModal === 'new' ? [...list, plan] : list.map((x) => (x.id === plan.id ? plan : x))
                  await saveBatch({ plans: next }, planModal === 'new' ? 'Plan added' : 'Plan updated')
                  setPlanModal(null)
                })
              }
            />
          )}
        </div>
      )}

      {/* 6. ATTACHED TESTS */}
      {tab === 'tests' && (
        <div className="stack">
          <div className="pp-filter-row !mb-0">
            <div className="pp-filter-box flex-1 max-w-[360px]">
              <Search size={15} className="text-muted-foreground shrink-0" />
              <input
                type="search"
                placeholder="Search published tests to attach or detach"
                value={testSearch}
                onChange={(e) => setTestSearch(e.target.value)}
              />
            </div>
            <span className="chip text-xs">{attachedIds.size} attached to this batch</span>
          </div>
          <section className="pp-card-flat">
            {!filteredTests.length ? (
              <div className="p-6">
                <Empty title="No published tests found" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="w-12">Attach</th>
                      <th>Test Title</th>
                      <th>Program</th>
                      <th>Type</th>
                      <th>Qs</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTests.map((t) => {
                      const on = attachedIds.has(t.id)
                      return (
                        <tr key={t.id}>
                          <td>
                            <input
                              type="checkbox"
                              className="pp-checkbox"
                              disabled={!isSuper || busy}
                              checked={on}
                              aria-label={`Attach ${t.title}`}
                              onChange={() =>
                                run(() => {
                                  const next = on
                                    ? (batch.attachedTestIds || []).filter((x) => x !== t.id)
                                    : [...(batch.attachedTestIds || []), t.id]
                                  return saveBatch({ attachedTestIds: next }, on ? 'Test detached' : 'Test attached')
                                })
                              }
                            />
                          </td>
                          <td className="font-semibold">{t.title}</td>
                          <td>
                            <span className="chip uppercase text-[11px]">{t.exam}</span>
                          </td>
                          <td className="capitalize text-xs">{t.cat}</td>
                          <td className="tabular-nums">{count(t)}</td>
                          <td className="tabular-nums text-xs">{t.durationMinutes ?? t.mins} min</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* 7. ANNOUNCEMENTS */}
      {tab === 'announcements' && (
        <div className="twopane">
          <section className="pp-card-flat">
            <div className="pp-table-toolbar">
              <strong className="text-sm flex items-center gap-2">
                <Megaphone size={16} className="text-indigo-500" /> Batch Announcements ({batch.announcements?.length || 0})
              </strong>
            </div>
            {(batch.announcements || []).length === 0 ? (
              <div className="p-6">
                <Empty title="No announcements posted yet" />
              </div>
            ) : (
              <div className="divide-y">
                {(batch.announcements || []).map((a) => (
                  <article key={a.id} className="p-4 space-y-1.5">
                    <div className="pair">
                      <div className="rowline !gap-2">
                        <strong className="text-sm">{a.title}</strong>
                        <span className="chip text-[10.5px]">{a.audience}</span>
                      </div>
                      <div className="rowline !gap-2">
                        <span className="text-[11px] text-muted-foreground">
                          {new Date(a.createdAt).toLocaleString('en-IN')}
                        </span>
                        {isSuper && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-destructive"
                            onClick={() =>
                              run(() =>
                                saveBatch(
                                  { announcements: (batch.announcements || []).filter((x) => x.id !== a.id) },
                                  'Announcement deleted',
                                ),
                              )
                            }
                          >
                            <Trash2 size={13} />
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{a.body}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
          {isSuper && (
            <form
              className="surface stack row-start-1 xl:row-auto"
              onSubmit={(e) => {
                e.preventDefault()
                if (!annTitle.trim() && !annBody.trim()) return
                const item: BatchAnnouncement = {
                  id: `ann-${Date.now()}`,
                  title: annTitle.trim() || 'Batch Update',
                  body: annBody.trim(),
                  audience: annAud,
                  notifyStudents: true,
                  createdAt: new Date().toISOString(),
                }
                run(async () => {
                  await saveBatch({ announcements: [item, ...(batch.announcements || [])] }, 'Announcement posted')
                  setAnnTitle('')
                  setAnnBody('')
                })
              }}
            >
              <h2>Post Announcement</h2>
              <TextField label="Title *" value={annTitle} change={setAnnTitle} required />
              <Pick
                label="Audience"
                value={annAud}
                options={{ ALL: 'All students', PAID: 'Paid buyers only', FREE: 'Free users only' }}
                change={(v) => setAnnAud(v as BatchAnnouncement['audience'])}
              />
              <Field label="Message *">
                <Textarea rows={4} value={annBody} onChange={(e) => setAnnBody(e.target.value)} required />
              </Field>
              <button type="submit" className="pp-btn-pink" disabled={busy}>
                <Megaphone size={15} /> Post Notice
              </button>
            </form>
          )}
        </div>
      )}

      {/* 8. STUDENTS / BUYERS */}
      {tab === 'buyers' && isSuper && (
        <div className="twopane">
          <section className="pp-card-flat">
            <div className="pp-table-toolbar">
              <strong className="text-sm flex items-center gap-2">
                <LockKeyhole size={16} className="text-indigo-500" /> Approved Buyers ({buyers?.length || 0})
              </strong>
              <span className="text-xs text-muted-foreground">{payInfo}</span>
            </div>
            {!buyers ? (
              <div className="p-8 grid place-items-center">
                <Spinner />
              </div>
            ) : !buyers.length ? (
              <div className="p-6">
                <Empty title="No approved purchases for this batch yet" />
              </div>
            ) : (
              <div className="divide-y">
                {buyers.map((b) => (
                  <div key={b.id} className="p-4 pair">
                    <div>
                      <strong className="text-sm">{b.email}</strong>
                      <p className="text-xs">
                        {b.gateway || 'Manual'} · {b.reference}
                      </p>
                    </div>
                    <div className="rowline !gap-2">
                      {!b.gateway && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            run(async () => {
                              const r = await api<{ code: string }>('materials/purchases/' + encodeURIComponent(b.id) + '/replace', 'POST')
                              setSecretCode({ email: b.email, code: r.code })
                            })
                          }
                        >
                          Replace code
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive"
                        onClick={async () => {
                          if (await confirm(`Revoke ${b.email}?`, 'Offline copies may open for another 24 hours.', 'Revoke')) {
                            run(async () => {
                              await api('materials/purchases/' + encodeURIComponent(b.id), 'DELETE')
                              setBuyers((prev) => (prev || []).filter((x) => x.id !== b.id))
                              notify('Access revoked')
                            })
                          }
                        }}
                      >
                        Revoke
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
          {(batch.price ?? 0) > 0 && batch.id !== 'sprint-free' && (
            <form
              className="surface stack row-start-1 xl:row-auto"
              onSubmit={(e) => {
                e.preventDefault()
                run(async () => {
                  const res = await api<{ id: string; code: string }>('materials/purchases', 'POST', {
                    batchId: batch.id,
                    email: buyerEmail.trim(),
                    reference: buyerRef.trim(),
                    confirmed: buyerCheck,
                  })
                  setSecretCode({ email: buyerEmail.trim(), code: res.code })
                  setBuyers((prev) => [{ id: res.id, email: buyerEmail.trim(), reference: buyerRef.trim() }, ...(prev || [])])
                  setBuyerEmail('')
                  setBuyerRef('')
                  setBuyerCheck(false)
                })
              }}
            >
              <h2>Approve Manual Payment</h2>
              <TextField label="Student email *" type="email" value={buyerEmail} change={setBuyerEmail} required />
              <TextField label="Payment reference *" value={buyerRef} change={setBuyerRef} required />
              <label className="rowline text-xs">
                <input type="checkbox" className="pp-checkbox" required checked={buyerCheck} onChange={(e) => setBuyerCheck(e.target.checked)} />I verified payment for this batch
              </label>
              <button type="submit" className="pp-btn-pink" disabled={busy || !buyerCheck}>
                Approve Access
              </button>
            </form>
          )}
          {secretCode && (
            <Modal
              title="Private access code"
              description={'Shown once. Share only with ' + secretCode.email}
              close={() => setSecretCode(null)}
            >
              <input className="well p-3 font-mono text-sm" readOnly value={secretCode.code} />
              <Button
                onClick={() => {
                  navigator.clipboard?.writeText(secretCode.code)
                  notify('Code copied')
                }}
              >
                <Copy size={14} /> Copy code
              </Button>
            </Modal>
          )}
        </div>
      )}

      {/* 9. BATCH CONFIG (Feature Flags, Tags, Highlights & FAQs) */}
      {tab === 'config' && (
        <section className="surface stack">
          <div className="pair border-b pb-3">
            <div>
              <h2 className="rowline !gap-2">
                <Settings2 size={17} /> Batch Config, Highlights &amp; FAQs
              </h2>
              <p className="text-xs mt-0.5">Configure student landing controls, FAQs, and merchandising flags.</p>
            </div>
            {isSuper && (
              <button
                type="button"
                className="pp-btn-pink !h-9 !px-4"
                disabled={busy}
                onClick={() =>
                  run(() =>
                    saveBatch(
                      {
                        config: cfgDraft,
                        highlights: highlightsDraft.split('\n').map((s) => s.trim()).filter(Boolean),
                        tags: tagsDraft.split(',').map((s) => s.trim()).filter(Boolean),
                        faqs: faqsDraft.filter((f) => f.q.trim()),
                      },
                      'Batch config saved',
                    ),
                  )
                }
              >
                <Check size={15} /> Save Config
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {CONFIG_FIELDS.map(([key, label, hint]) => (
              <div key={key} className="rounded-xl border p-3.5 bg-muted/20">
                <Toggle
                  label={label}
                  sub={hint}
                  checked={Boolean(cfgDraft[key])}
                  change={(v) => setCfgDraft((c) => ({ ...c, [key]: v }))}
                />
              </div>
            ))}
          </div>

          <div className="duo pt-2 border-t">
            <Field label="Landing Highlights (one per line)">
              <Textarea rows={4} value={highlightsDraft} onChange={(e) => setHighlightsDraft(e.target.value)} />
            </Field>
            <div className="space-y-3">
              <TextField
                label="Tags (comma separated)"
                value={tagsDraft}
                change={setTagsDraft}
                placeholder="new, trending, foundation"
              />
              <p className="text-xs text-muted-foreground rowline !gap-1.5">
                <Tag size={13} /> Used for search &amp; catalog badges.
              </p>
            </div>
          </div>

          <div className="border-t pt-4 space-y-3">
            <div className="pair">
              <strong className="text-sm rowline !gap-1.5">
                <HelpCircle size={15} /> Batch FAQs ({faqsDraft.length})
              </strong>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setFaqsDraft((f) => [...f, { id: `faq-${Date.now()}`, q: '', a: '' }])}
              >
                <Plus size={13} /> Add FAQ
              </Button>
            </div>
            {faqsDraft.map((f, i) => (
              <div key={f.id} className="rounded-xl border p-3 bg-muted/20 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">FAQ #{i + 1}</span>
                  <button
                    type="button"
                    aria-label="Remove FAQ"
                    onClick={() => setFaqsDraft((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X size={14} />
                  </button>
                </div>
                <TextField
                  label=""
                  placeholder="Question"
                  value={f.q}
                  change={(v) => setFaqsDraft((prev) => prev.map((x, idx) => (idx === i ? { ...x, q: v } : x)))}
                />
                <Textarea
                  rows={2}
                  placeholder="Answer"
                  value={f.a}
                  onChange={(e) => setFaqsDraft((prev) => prev.map((x, idx) => (idx === i ? { ...x, a: e.target.value } : x)))}
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function LectureModal({
  initial,
  subjects,
  close,
  onSave,
}: {
  initial: BatchLecture | null
  subjects: string[]
  close: () => void
  onSave: (l: BatchLecture) => void
}) {
  const [title, setTitle] = useState(initial?.title || '')
  const [subject, setSubject] = useState(initial?.subject || subjects[0] || 'General')
  const [chapter, setChapter] = useState(initial?.chapter || '')
  const [duration, setDuration] = useState(initial?.duration || '45m')
  const [url, setUrl] = useState(initial?.url || '')
  const [isDemo, setIsDemo] = useState(Boolean(initial?.isDemo))
  return (
    <Modal
      title={initial ? 'Edit Lecture' : 'Add Lecture'}
      description="Add live or recorded video class details."
      close={close}
      footer={
        <button
          type="button"
          className="pp-btn-pink !h-9 !px-4"
          disabled={!title.trim()}
          onClick={() =>
            onSave({
              id: initial?.id || `lec-${Date.now()}`,
              title: title.trim(),
              subject,
              chapter: chapter.trim(),
              duration: duration.trim(),
              url: url.trim(),
              isDemo,
            })
          }
        >
          Save Lecture
        </button>
      }
    >
      <div className="stack !gap-3">
        <TextField label="Lecture title *" value={title} change={setTitle} />
        <div className="duo">
          <Pick label="Subject" options={Object.fromEntries(subjects.map((s) => [s, s]))} value={subject} change={setSubject} />
          <TextField label="Chapter" value={chapter} change={setChapter} />
          <TextField label="Duration" placeholder="e.g. 52m" value={duration} change={setDuration} />
        </div>
        <TextField label="Video URL (https://...)" value={url} change={setUrl} />
        <Toggle label="Free demo lecture" checked={isDemo} change={setIsDemo} />
      </div>
    </Modal>
  )
}

function HomeworkModal({
  initial,
  subjects,
  close,
  onSave,
}: {
  initial: BatchHomework | null
  subjects: string[]
  close: () => void
  onSave: (h: BatchHomework) => void
}) {
  const [topic, setTopic] = useState(initial?.topic || '')
  const [subject, setSubject] = useState(initial?.subject || subjects[0] || 'General')
  const [type, setType] = useState<BatchHomework['type']>(initial?.type || 'DPP')
  const [note, setNote] = useState(initial?.note || '')
  const [submissionDate, setSubmissionDate] = useState(initial?.submissionDate || '')
  const [link, setLink] = useState(initial?.link || '')
  return (
    <Modal
      title={initial ? 'Edit Homework / DPP' : 'Add Homework / DPP'}
      description="Attach daily practice problem or assignment details."
      close={close}
      footer={
        <button
          type="button"
          className="pp-btn-pink !h-9 !px-4"
          disabled={!topic.trim()}
          onClick={() =>
            onSave({
              id: initial?.id || `hw-${Date.now()}`,
              topic: topic.trim(),
              subject,
              type,
              note: note.trim(),
              submissionDate,
              link: link.trim(),
            })
          }
        >
          Save DPP
        </button>
      }
    >
      <div className="stack !gap-3">
        <TextField label="Topic *" value={topic} change={setTopic} />
        <div className="duo">
          <Pick label="Subject" options={Object.fromEntries(subjects.map((s) => [s, s]))} value={subject} change={setSubject} />
          <Pick label="Type" options={{ DPP: 'DPP', Assignment: 'Assignment', Quiz: 'Quiz' }} value={type} change={(v) => setType(v as BatchHomework['type'])} />
        </div>
        <TextField label="Submission date" type="date" value={submissionDate} change={setSubmissionDate} />
        <TextField label="Attachment link (optional)" value={link} change={setLink} />
        <Field label="Note">
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}

function PlanModal({
  initial,
  close,
  onSave,
}: {
  initial: BatchPlan | null
  close: () => void
  onSave: (p: BatchPlan) => void
}) {
  const [title, setTitle] = useState(initial?.title || 'Full Batch Plan')
  const [type, setType] = useState<BatchPlan['type']>(initial?.type || 'PAID')
  const [price, setPrice] = useState(String(initial?.price ?? 1499))
  const [discountPercent, setDiscountPercent] = useState(String(initial?.discountPercent ?? 0))
  const [duration, setDuration] = useState(String(initial?.duration ?? 12))
  const [durationType, setDurationType] = useState<BatchPlan['durationType']>(initial?.durationType || 'Month')
  const [description, setDescription] = useState(initial?.description || '')
  const [maxRewardPoints, setMaxRewardPoints] = useState(String(initial?.maxRewardPoints ?? 0))
  const eff = type === 'FREE' ? 0 : Math.round((Number(price) || 0) * (1 - (Number(discountPercent) || 0) / 100))
  return (
    <Modal
      title={initial ? 'Edit Plan' : 'Add Pricing Plan'}
      description={`Effective student price: ₹${eff}`}
      close={close}
      footer={
        <button
          type="button"
          className="pp-btn-pink !h-9 !px-4"
          disabled={!title.trim()}
          onClick={() =>
            onSave({
              id: initial?.id || `plan-${Date.now()}`,
              title: title.trim(),
              type,
              price: type === 'FREE' ? 0 : Math.max(0, Number(price) || 0),
              discountPercent: Math.max(0, Math.min(99, Number(discountPercent) || 0)),
              duration: Math.max(1, Number(duration) || 12),
              durationType,
              description: description.trim(),
              maxRewardPoints: Math.max(0, Number(maxRewardPoints) || 0),
            })
          }
        >
          Save Plan
        </button>
      }
    >
      <div className="stack !gap-3">
        <TextField label="Plan Title *" value={title} change={setTitle} />
        <div className="duo">
          <Pick label="Type" options={{ PAID: 'PAID', FREE: 'FREE' }} value={type} change={(v) => setType(v as BatchPlan['type'])} />
          <TextField label="Price (₹)" type="number" min={0} disabled={type === 'FREE'} value={price} change={setPrice} />
          <TextField label="Discount %" type="number" min={0} max={99} disabled={type === 'FREE'} value={discountPercent} change={setDiscountPercent} />
          <TextField label="Max Reward Points" type="number" min={0} value={maxRewardPoints} change={setMaxRewardPoints} />
          <TextField label="Duration" type="number" min={1} value={duration} change={setDuration} />
          <Pick label="Duration Type" options={{ Day: 'Day', Month: 'Month', Year: 'Year' }} value={durationType} change={(v) => setDurationType(v as BatchPlan['durationType'])} />
        </div>
        <TextField label="Description" value={description} change={setDescription} />
      </div>
    </Modal>
  )
}
