/**
 * Persistent background Smart Import job queue, content-based OCR cache,
 * duplicate detection, and authenticated outbound-only Local Mac Worker coordination.
 *
 * Designed for 20, 100, 500, and 1,000+ questions on free CPU hosting with crash recovery.
 */
import { createHash } from 'node:crypto'
import { db } from './db'
import { readFile, storeFile } from './storage'
import { analyzeQuestionScans, hashScanKey, smartWorkerHealth, type SmartQuestionResult } from './smartPipeline'

const DRIVE_SCAN_PREFIX = 'drive:'
const SCAN_EXT_TO_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
}

async function saveScanToDrive(jobId: string, name: string, dataUrl: string): Promise<string | null> {
  if (!dataUrl) return null
  if (dataUrl.startsWith(DRIVE_SCAN_PREFIX)) return dataUrl
  const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/)
  if (!m) return null
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1]
  const bytes = Buffer.from(m[2], 'base64')
  const key = `import-scans/${jobId}/${name}.${ext}`
  await storeFile(key, SCAN_EXT_TO_MIME[ext] || 'image/png', bytes, ['Import Scans', jobId])
  return DRIVE_SCAN_PREFIX + key
}

async function loadScanFromDrive(stored: unknown): Promise<string> {
  if (!stored) return ''
  const raw = String(stored)
  if (!raw.startsWith(DRIVE_SCAN_PREFIX)) return raw
  const key = raw.slice(DRIVE_SCAN_PREFIX.length)
  const ext = key.split('.').pop()?.toLowerCase() || 'png'
  const mime = SCAN_EXT_TO_MIME[ext] || 'image/png'
  const body = await readFile(key)
  if (!body) return ''
  const bytes = new Uint8Array(await new Response(body).arrayBuffer())
  return `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`
}

// Backward-compatible schema additions (existing tables untouched).
await db.exec(`
  CREATE TABLE IF NOT EXISTS ocr_cache (
    cache_key TEXT PRIMARY KEY,
    result_json TEXT NOT NULL,
    engine TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS import_jobs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    mode TEXT NOT NULL DEFAULT 'auto',
    math_ocr INTEGER NOT NULL DEFAULT 1,
    language TEXT NOT NULL DEFAULT 'auto',
    status TEXT NOT NULL DEFAULT 'queued',
    total_items INTEGER NOT NULL DEFAULT 0,
    completed_items INTEGER NOT NULL DEFAULT 0,
    failed_items INTEGER NOT NULL DEFAULT 0,
    duplicate_items INTEGER NOT NULL DEFAULT 0,
    matched_items INTEGER NOT NULL DEFAULT 0,
    review_items INTEGER NOT NULL DEFAULT 0,
    avg_item_ms REAL,
    error_message TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    finished_at TEXT
  );

  CREATE TABLE IF NOT EXISTS import_job_items (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL,
    item_index INTEGER NOT NULL,
    source_order TEXT NOT NULL DEFAULT '',
    image_hash TEXT,
    question_scan TEXT,
    solution_scan TEXT,
    option_count INTEGER NOT NULL DEFAULT 4,
    status TEXT NOT NULL DEFAULT 'queued',
    verification_status TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    duplicate_of TEXT,
    result_json TEXT,
    error_message TEXT,
    processing_ms REAL,
    worker_id TEXT,
    updated_at TEXT NOT NULL,
    UNIQUE(job_id, item_index)
  );

  CREATE INDEX IF NOT EXISTS idx_import_items_job_status ON import_job_items(job_id, status);
  CREATE INDEX IF NOT EXISTS idx_import_items_hash ON import_job_items(image_hash);

  CREATE TABLE IF NOT EXISTS worker_heartbeats (
    worker_id TEXT PRIMARY KEY,
    platform TEXT NOT NULL DEFAULT '',
    capabilities_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'idle',
    last_seen_at TEXT NOT NULL
  );
`)

// Crash recovery: re-queue orphaned server items interrupted by restart.
await db
  .query("UPDATE import_job_items SET status = 'queued' WHERE status = 'processing' AND worker_id = 'server'")
  .run()
await db
  .query("UPDATE import_jobs SET status = 'queued' WHERE status = 'processing' AND mode != 'local_mac'")
  .run()

export type ImportMode = 'auto' | 'server_ocr' | 'local_mac'
export type JobStatus = 'queued' | 'processing' | 'paused' | 'completed' | 'completed_with_errors' | 'cancelled'

const MAX_ITEMS_PER_JOB = 2000
const MAX_ITEM_ATTEMPTS = 3
let serverLoopActive = false
let serverStopRequested = false

function nowIso() {
  return new Date().toISOString()
}

export function hashWorkerToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export function isAuthorizedWorker(provided: string | undefined | null): boolean {
  const configured = process.env.ONEAI_WORKER_TOKEN?.trim()
  if (!configured || configured.length < 16 || !provided) return false
  const a = Buffer.from(hashWorkerToken(configured), 'hex')
  const b = Buffer.from(hashWorkerToken(provided.trim()), 'hex')
  return a.length === b.length && Buffer.compare(a, b) === 0
}

export async function getCachedOcr(key: string): Promise<SmartQuestionResult | null> {
  const row = (await db.query('SELECT result_json FROM ocr_cache WHERE cache_key = ?').get(key)) as {
    result_json: string
  } | null
  if (!row) return null
  try {
    return JSON.parse(row.result_json) as SmartQuestionResult
  } catch {
    return null
  }
}

export async function setCachedOcr(key: string, engine: string, result: SmartQuestionResult): Promise<void> {
  // Never cache failed processing attempts.
  if (!result.ok || result.verificationStatus === 'processing_failed') return
  await db
    .query(
      'INSERT INTO ocr_cache (cache_key, result_json, engine, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(cache_key) DO UPDATE SET result_json = excluded.result_json, engine = excluded.engine, created_at = excluded.created_at',
    )
    .run(key, JSON.stringify(result), engine.slice(0, 120), nowIso())
}

export async function createImportJob(input: {
  title: string
  mode: ImportMode
  mathOcr: boolean
  language: string
  items: Array<{
    sourceOrder?: string | number
    questionScan?: string
    solutionScan?: string
    optionCount?: number
  }>
}) {
  if (!input.items.length || input.items.length > MAX_ITEMS_PER_JOB) {
    throw new Error(`Batch size must be between 1 and ${MAX_ITEMS_PER_JOB} questions.`)
  }
  const jobId = 'job-' + crypto.randomUUID()
  const ts = nowIso()
  const seenHashes = new Map<string, string>()
  let dupCount = 0

  // Upload scans straight to Google Drive before opening DB transaction (no base64 blobs in DB).
  const preparedItems: Array<{
    index: number
    sourceOrder: string
    imgHash: string | null
    qRef: string | null
    sRef: string | null
    optionCount: number
    dupOf: string | null
  }> = []
  for (let i = 0; i < input.items.length; i++) {
    const it = input.items[i]
    const qScan = it.questionScan || ''
    const sScan = it.solutionScan || ''
    const imgHash = qScan || sScan ? hashScanKey([qScan, sScan]) : null
    let dupOf: string | null = null
    if (imgHash) {
      if (seenHashes.has(imgHash)) {
        dupOf = seenHashes.get(imgHash)!
        dupCount++
      } else {
        seenHashes.set(imgHash, String(it.sourceOrder ?? i + 1))
      }
    }
    const [qRef, sRef] = await Promise.all([
      saveScanToDrive(jobId, `q${i}`, qScan),
      saveScanToDrive(jobId, `s${i}`, sScan),
    ])
    preparedItems.push({
      index: i,
      sourceOrder: String(it.sourceOrder ?? i + 1),
      imgHash,
      qRef,
      sRef,
      optionCount: Math.max(2, Math.min(6, Number(it.optionCount) || 4)),
      dupOf,
    })
  }

  await db.transaction(async (tx) => {
    await tx
      .query(
        'INSERT INTO import_jobs (id, title, mode, math_ocr, language, status, total_items, duplicate_items, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        jobId,
        input.title.trim().slice(0, 180) || 'Smart Import Job',
        input.mode,
        input.mathOcr ? 1 : 0,
        input.language || 'auto',
        'queued',
        input.items.length,
        0,
        ts,
        ts,
      )
    for (const p of preparedItems) {
      await tx
        .query(
          'INSERT INTO import_job_items (id, job_id, item_index, source_order, image_hash, question_scan, solution_scan, option_count, status, duplicate_of, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(
          `${jobId}-${p.index}`,
          jobId,
          p.index,
          p.sourceOrder,
          p.imgHash,
          p.qRef,
          p.sRef,
          p.optionCount,
          'queued',
          p.dupOf,
          ts,
        )
    }
    if (dupCount > 0) {
      await tx.query('UPDATE import_jobs SET duplicate_items = ? WHERE id = ?').run(dupCount, jobId)
    }
  })

  if (input.mode !== 'local_mac') {
    kickServerQueue()
  }
  return getImportJob(jobId)
}

export async function recomputeJobStats(jobId: string) {
  const rows = (await db
    .query('SELECT status, verification_status, processing_ms FROM import_job_items WHERE job_id = ?')
    .all(jobId)) as Array<{ status: string; verification_status: string | null; processing_ms: number | null }>
  const job = (await db.query('SELECT status FROM import_jobs WHERE id = ?').get(jobId)) as { status: string } | null
  if (!job || !rows.length) return
  const completed = rows.filter((r) => r.status === 'done' || r.status === 'failed').length
  const failed = rows.filter((r) => r.status === 'failed').length
  const matched = rows.filter((r) => r.verification_status === 'matched').length
  const review = rows.filter(
    (r) =>
      r.status === 'done' &&
      r.verification_status &&
      !['matched', 'manually_verified'].includes(r.verification_status),
  ).length
  const msSamples = rows.map((r) => Number(r.processing_ms)).filter((v) => Number.isFinite(v) && v > 0)
  const avgMs = msSamples.length ? Math.round(msSamples.reduce((a, b) => a + b, 0) / msSamples.length) : null

  let nextStatus = job.status
  let finishedAt: string | null = null
  if (job.status !== 'paused' && job.status !== 'cancelled') {
    if (completed === rows.length) {
      nextStatus = failed > 0 ? 'completed_with_errors' : 'completed'
      finishedAt = nowIso()
    } else if (rows.some((r) => r.status === 'processing')) {
      nextStatus = 'processing'
    } else {
      nextStatus = 'queued'
    }
  }
  await db
    .query(
      'UPDATE import_jobs SET completed_items = ?, failed_items = ?, matched_items = ?, review_items = ?, avg_item_ms = ?, status = ?, updated_at = ?, finished_at = COALESCE(finished_at, ?) WHERE id = ?',
    )
    .run(completed, failed, matched, review, avgMs, nextStatus, nowIso(), finishedAt, jobId)
}

export async function listImportJobs(limit = 30) {
  const rows = await db
    .query('SELECT * FROM import_jobs ORDER BY created_at DESC LIMIT ?')
    .all(Math.max(1, Math.min(100, limit)))
  return rows.map(formatJobRow)
}

function formatJobRow(r: Record<string, unknown>) {
  const total = Number(r.total_items) || 0
  const completed = Number(r.completed_items) || 0
  const avgMs = r.avg_item_ms != null ? Number(r.avg_item_ms) : null
  const remaining = Math.max(0, total - completed)
  // Real measurable ETA only when we have actual timing samples.
  const etaSeconds = avgMs !== null && remaining > 0 && r.status === 'processing' ? Math.ceil((avgMs * remaining) / 1000) : null
  return {
    id: String(r.id),
    title: String(r.title),
    mode: String(r.mode) as ImportMode,
    mathOcr: Boolean(r.math_ocr),
    language: String(r.language),
    status: String(r.status) as JobStatus,
    totalItems: total,
    completedItems: completed,
    failedItems: Number(r.failed_items) || 0,
    duplicateItems: Number(r.duplicate_items) || 0,
    matchedItems: Number(r.matched_items) || 0,
    reviewItems: Number(r.review_items) || 0,
    avgItemMs: avgMs,
    etaSeconds,
    errorMessage: r.error_message ? String(r.error_message) : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    finishedAt: r.finished_at ? String(r.finished_at) : null,
  }
}

export async function getImportJob(jobId: string, includeResults = false) {
  const row = await db.query('SELECT * FROM import_jobs WHERE id = ?').get(jobId)
  if (!row) return null
  const items = await db
    .query(
      includeResults
        ? 'SELECT id, item_index, source_order, status, verification_status, attempts, duplicate_of, error_message, processing_ms, worker_id, result_json, updated_at FROM import_job_items WHERE job_id = ? ORDER BY item_index ASC'
        : 'SELECT id, item_index, source_order, status, verification_status, attempts, duplicate_of, error_message, processing_ms, worker_id, updated_at FROM import_job_items WHERE job_id = ? ORDER BY item_index ASC',
    )
    .all(jobId)
  return {
    ...formatJobRow(row),
    items: items.map((it) => ({
      id: String(it.id),
      itemIndex: Number(it.item_index),
      sourceOrder: String(it.source_order),
      status: String(it.status),
      verificationStatus: it.verification_status ? String(it.verification_status) : null,
      attempts: Number(it.attempts) || 0,
      duplicateOf: it.duplicate_of ? String(it.duplicate_of) : null,
      errorMessage: it.error_message ? String(it.error_message) : null,
      processingMs: it.processing_ms != null ? Number(it.processing_ms) : null,
      workerId: it.worker_id ? String(it.worker_id) : null,
      updatedAt: String(it.updated_at),
      ...(includeResults && it.result_json
        ? { result: JSON.parse(String(it.result_json)) as SmartQuestionResult }
        : {}),
    })),
  }
}

export async function controlImportJob(jobId: string, action: 'pause' | 'resume' | 'cancel' | 'retry_failed') {
  const job = (await db.query('SELECT mode, status FROM import_jobs WHERE id = ?').get(jobId)) as {
    mode: string
    status: string
  } | null
  if (!job) return null
  const ts = nowIso()
  if (action === 'pause') {
    await db.query("UPDATE import_jobs SET status = 'paused', updated_at = ? WHERE id = ?").run(ts, jobId)
  } else if (action === 'resume') {
    await db.query("UPDATE import_jobs SET status = 'queued', updated_at = ? WHERE id = ?").run(ts, jobId)
    if (job.mode !== 'local_mac') kickServerQueue()
  } else if (action === 'cancel') {
    await db.query("UPDATE import_jobs SET status = 'cancelled', updated_at = ?, finished_at = ? WHERE id = ?").run(ts, ts, jobId)
    await db
      .query("UPDATE import_job_items SET status = 'cancelled', updated_at = ? WHERE job_id = ? AND status = 'queued'")
      .run(ts, jobId)
  } else if (action === 'retry_failed') {
    await db
      .query(
        "UPDATE import_job_items SET status = 'queued', attempts = 0, error_message = NULL, updated_at = ? WHERE job_id = ? AND status = 'failed'",
      )
      .run(ts, jobId)
    await db.query("UPDATE import_jobs SET status = 'queued', finished_at = NULL, updated_at = ? WHERE id = ?").run(ts, jobId)
    if (job.mode !== 'local_mac') kickServerQueue()
  }
  await recomputeJobStats(jobId)
  return getImportJob(jobId)
}

export async function retryJobItem(jobId: string, itemIndex: number) {
  const ts = nowIso()
  const res = await db
    .query(
      "UPDATE import_job_items SET status = 'queued', attempts = 0, error_message = NULL, updated_at = ? WHERE job_id = ? AND item_index = ?",
    )
    .run(ts, jobId, itemIndex)
  if (!res.changes) return null
  await db.query("UPDATE import_jobs SET status = 'queued', finished_at = NULL, updated_at = ? WHERE id = ?").run(ts, jobId)
  const job = (await db.query('SELECT mode FROM import_jobs WHERE id = ?').get(jobId)) as { mode: string } | null
  if (job && job.mode !== 'local_mac') kickServerQueue()
  return getImportJob(jobId)
}

export function kickServerQueue() {
  if (serverLoopActive) return
  serverLoopActive = true
  serverStopRequested = false
  queueMicrotask(async () => {
    try {
      while (!serverStopRequested) {
        const next = (await db
          .query(
            `SELECT i.id, i.job_id, i.question_scan, i.solution_scan, i.option_count, i.attempts,
                    j.mode, j.math_ocr, j.language
             FROM import_job_items i
             JOIN import_jobs j ON j.id = i.job_id
             WHERE i.status = 'queued' AND j.status IN ('queued', 'processing') AND j.mode != 'local_mac'
             ORDER BY j.created_at ASC, i.item_index ASC
             LIMIT 1`,
          )
          .get()) as Record<string, unknown> | null
        if (!next) break
        const itemId = String(next.id)
        const jobId = String(next.job_id)
        const claimed = await db
          .query(
            "UPDATE import_job_items SET status = 'processing', worker_id = 'server', attempts = attempts + 1, updated_at = ? WHERE id = ? AND status = 'queued'",
          )
          .run(nowIso(), itemId)
        if (!claimed.changes) continue
        await db.query("UPDATE import_jobs SET status = 'processing', updated_at = ? WHERE id = ? AND status = 'queued'").run(nowIso(), jobId)

        const [qScan, sScan] = await Promise.all([
          loadScanFromDrive(next.question_scan),
          loadScanFromDrive(next.solution_scan),
        ])
        const optCount = Number(next.option_count) || 4
        const mathOcr = Boolean(next.math_ocr)
        const language = String(next.language || 'auto')
        const mode = String(next.mode || 'auto')
        const cacheKey = 'smart-v1:' + hashScanKey([qScan, sScan, optCount, mathOcr, language, mode])
        const started = performance.now()
        try {
          let result = await getCachedOcr(cacheKey)
          if (!result) {
            result = await analyzeQuestionScans({
              questionScan: qScan,
              solutionScan: sScan,
              optionCount: optCount,
              mathOcr,
              language,
              engineMode: mode,
            })
            await setCachedOcr(cacheKey, result.verificationMeta.engines.join('+'), result)
          }
          const elapsed = Math.round(performance.now() - started)
          await db
            .query(
              "UPDATE import_job_items SET status = ?, verification_status = ?, result_json = ?, error_message = NULL, processing_ms = ?, updated_at = ? WHERE id = ?",
            )
            .run(
              result.ok ? 'done' : 'failed',
              result.verificationStatus,
              JSON.stringify(result),
              elapsed,
              nowIso(),
              itemId,
            )
        } catch (err) {
          const attempts = Number(next.attempts) + 1
          const msg = err instanceof Error ? err.message.slice(0, 240) : 'Processing failed'
          const retryable = attempts < MAX_ITEM_ATTEMPTS
          await db
            .query(
              'UPDATE import_job_items SET status = ?, verification_status = ?, error_message = ?, processing_ms = ?, updated_at = ? WHERE id = ?',
            )
            .run(retryable ? 'queued' : 'failed', 'processing_failed', msg, Math.round(performance.now() - started), nowIso(), itemId)
        }
        await recomputeJobStats(jobId)
        // Yield briefly so HTTP requests from students stay snappy during big batches.
        await Bun.sleep(10)
      }
    } finally {
      serverLoopActive = false
    }
  })
}

export function stopServerQueue() {
  serverStopRequested = true
}

// --- Outbound-only authenticated Local Mac Worker endpoints ---
export async function recordWorkerHeartbeat(workerId: string, platform: string, capabilities: Record<string, unknown>, status = 'idle') {
  await db
    .query(
      'INSERT INTO worker_heartbeats (worker_id, platform, capabilities_json, status, last_seen_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(worker_id) DO UPDATE SET platform = excluded.platform, capabilities_json = excluded.capabilities_json, status = excluded.status, last_seen_at = excluded.last_seen_at',
    )
    .run(workerId.slice(0, 80), platform.slice(0, 40), JSON.stringify(capabilities), status.slice(0, 24), nowIso())
}

export async function getWorkerStatus() {
  const rows = (await db.query('SELECT * FROM worker_heartbeats ORDER BY last_seen_at DESC LIMIT 10').all()) as Array<
    Record<string, unknown>
  >
  const now = Date.now()
  const workers = rows.map((r) => {
    const lastSeen = Date.parse(String(r.last_seen_at))
    const online = Number.isFinite(lastSeen) && now - lastSeen < 45000
    let capabilities = {}
    try {
      capabilities = JSON.parse(String(r.capabilities_json || '{}'))
    } catch {}
    return {
      workerId: String(r.worker_id),
      platform: String(r.platform),
      status: online ? String(r.status) : 'offline',
      online,
      lastSeenAt: String(r.last_seen_at),
      capabilities,
    }
  })
  const serverHealth = await smartWorkerHealth(false)
  return {
    localWorkers: workers,
    localWorkerOnline: workers.some((w) => w.online),
    tokenConfigured: Boolean(process.env.ONEAI_WORKER_TOKEN && process.env.ONEAI_WORKER_TOKEN.trim().length >= 16),
    serverOcr: serverHealth,
  }
}

export async function claimLocalWorkerItem(workerId: string) {
  const next = (await db
    .query(
      `SELECT i.id, i.job_id, i.item_index, i.source_order, i.question_scan, i.solution_scan, i.option_count,
              j.math_ocr, j.language
       FROM import_job_items i
       JOIN import_jobs j ON j.id = i.job_id
       WHERE i.status = 'queued' AND j.status IN ('queued', 'processing') AND j.mode = 'local_mac'
       ORDER BY j.created_at ASC, i.item_index ASC
       LIMIT 1`,
    )
    .get()) as Record<string, unknown> | null
  if (!next) return null
  const ts = nowIso()
  const claimed = await db
    .query(
      "UPDATE import_job_items SET status = 'processing', worker_id = ?, attempts = attempts + 1, updated_at = ? WHERE id = ? AND status = 'queued'",
    )
    .run(workerId.slice(0, 80), ts, String(next.id))
  if (!claimed.changes) return null
  await db.query("UPDATE import_jobs SET status = 'processing', updated_at = ? WHERE id = ?").run(ts, String(next.job_id))
  const [questionScan, solutionScan] = await Promise.all([
    loadScanFromDrive(next.question_scan),
    loadScanFromDrive(next.solution_scan),
  ])
  return {
    itemId: String(next.id),
    jobId: String(next.job_id),
    itemIndex: Number(next.item_index),
    sourceOrder: String(next.source_order),
    questionScan,
    solutionScan,
    optionCount: Number(next.option_count) || 4,
    mathOcr: Boolean(next.math_ocr),
    language: String(next.language || 'auto'),
  }
}

export async function completeLocalWorkerItem(
  workerId: string,
  itemId: string,
  payload: { ok: boolean; result?: SmartQuestionResult; error?: string; processingMs?: number },
) {
  const item = (await db
    .query('SELECT job_id, question_scan, solution_scan, option_count FROM import_job_items WHERE id = ? AND worker_id = ?')
    .get(itemId, workerId.slice(0, 80))) as Record<string, unknown> | null
  if (!item) return false
  const jobId = String(item.job_id)
  if (payload.ok && payload.result) {
    await db
      .query(
        "UPDATE import_job_items SET status = 'done', verification_status = ?, result_json = ?, error_message = NULL, processing_ms = ?, updated_at = ? WHERE id = ?",
      )
      .run(
        payload.result.verificationStatus,
        JSON.stringify(payload.result),
        payload.processingMs ?? payload.result.verificationMeta?.processingMs ?? null,
        nowIso(),
        itemId,
      )
    const [qScan, sScan] = await Promise.all([
      loadScanFromDrive(item.question_scan),
      loadScanFromDrive(item.solution_scan),
    ])
    const cacheKey = 'smart-v1:' + hashScanKey([qScan, sScan, item.option_count, true, 'auto', 'local_mac'])
    await setCachedOcr(cacheKey, payload.result.verificationMeta?.engines?.join('+') || 'local_mac', payload.result)
  } else {
    await db
      .query(
        "UPDATE import_job_items SET status = 'failed', verification_status = 'processing_failed', error_message = ?, processing_ms = ?, updated_at = ? WHERE id = ?",
      )
      .run((payload.error || 'Worker processing failed').slice(0, 240), payload.processingMs ?? null, nowIso(), itemId)
  }
  await recomputeJobStats(jobId)
  return true
}
