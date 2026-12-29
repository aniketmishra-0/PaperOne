import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { getCookie, setCookie } from 'hono/cookie'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { cloud, db } from './database'
import { getOneAiUsed } from './aiQuota'

await db.exec(`
  CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
    password TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0,
    progress TEXT NOT NULL DEFAULT '{}'
  );
  CREATE TABLE IF NOT EXISTS student_sessions (
    digest TEXT PRIMARY KEY, student TEXT NOT NULL REFERENCES students(id),
    expires INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS student_expiry ON student_sessions(expires);
  CREATE TABLE IF NOT EXISTS pass_entitlements (
    student_id TEXT PRIMARY KEY REFERENCES students(id),
    plan TEXT NOT NULL DEFAULT 'free',
    billing TEXT NOT NULL DEFAULT 'yearly',
    expires_at TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pass_requests (
    id TEXT PRIMARY KEY,
    ref_code TEXT NOT NULL,
    student_id TEXT NOT NULL REFERENCES students(id),
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    plan TEXT NOT NULL,
    billing TEXT NOT NULL,
    amount INTEGER NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL,
    decided_at TEXT
  );
  CREATE INDEX IF NOT EXISTS pass_req_student ON pass_requests(student_id, status);
`)
export type PassPlanId = 'free' | 'pro' | 'max'
export type BillingCycle = 'monthly' | 'yearly'
export const PASS_PLANS: Record<
  PassPlanId,
  { id: PassPlanId; label: string; monthly: number; yearly: number; oneAiDaily: number }
> = {
  free: { id: 'free', label: 'Free', monthly: 0, yearly: 0, oneAiDaily: 5 },
  pro: { id: 'pro', label: 'Pass Pro', monthly: 199, yearly: 999, oneAiDaily: 50 },
  max: { id: 'max', label: 'Pass Pro Max', monthly: 399, yearly: 1999, oneAiDaily: -1 },
}
const lifetime = 30 * 86400
const cookie = cloud ? '__Host-paperone' : 'paperone_local'
const digest = (s: string) => createHash('sha256').update(s).digest('hex')
const web = (c: Context) => c.req.header('x-paperone') === 'web'
function browserSession(c: Context, token: string) {
  setCookie(c, cookie, token, {
    path: '/',
    httpOnly: true,
    secure: cloud || c.req.url.startsWith('https:'),
    sameSite: 'Lax',
    maxAge: token ? lifetime : 0,
  })
}
function credential(c: Context) {
  return web(c) ? getCookie(c, cookie) : c.req.header('authorization')?.match(/^Bearer ([\w-]{43})$/)?.[1]
}
export async function getStudentIdFromCookie(c: Context): Promise<string | null> {
  const token = getCookie(c, cookie)
  if (!token) return null
  const row = (await db
    .query('SELECT student FROM student_sessions WHERE digest=? AND expires>?')
    .get(digest(token), Date.now())) as { student: string } | null
  return row?.student ?? null
}
export async function hasStudentSession(c: Context) {
  return !!(await getStudentIdFromCookie(c))
}
export async function getStudentPass(studentId: string | null) {
  if (!studentId) {
    return {
      plan: 'free' as PassPlanId,
      billing: 'yearly' as BillingCycle,
      expiresAt: null as string | null,
      oneAiDaily: PASS_PLANS.free.oneAiDaily,
    }
  }
  const row = (await db
    .query('SELECT plan, billing, expires_at FROM pass_entitlements WHERE student_id=?')
    .get(studentId)) as { plan: string; billing: string; expires_at: string | null } | null
  if (!row) {
    return {
      plan: 'free' as PassPlanId,
      billing: 'yearly' as BillingCycle,
      expiresAt: null as string | null,
      oneAiDaily: PASS_PLANS.free.oneAiDaily,
    }
  }
  const expired = row.expires_at ? Date.parse(row.expires_at) <= Date.now() : false
  const plan: PassPlanId = !expired && (row.plan === 'pro' || row.plan === 'max') ? row.plan : 'free'
  const billing: BillingCycle = row.billing === 'monthly' ? 'monthly' : 'yearly'
  return {
    plan,
    billing,
    expiresAt: plan === 'free' ? null : row.expires_at,
    oneAiDaily: PASS_PLANS[plan].oneAiDaily,
  }
}
const students = new Hono()
students.use('*', bodyLimit({ maxSize: 512 * 1024 }), async (c, next) => {
  c.header('Cache-Control', 'private, no-store')
  // Native clients use their own bearer session. Browser requests require a same-origin custom header.
  const origin = c.req.header('origin')
  const expected = cloud ? 'https://' + c.req.header('host') : new URL(c.req.url).origin
  // The Space proxy can rewrite Host before forwarding to Bun.
  const spaceOrigin = cloud && origin === 'https://punepcmc-vp.hf.space'
  if (
    !['web', 'mobile'].includes(c.req.header('x-paperone') || '') ||
    (origin && (!web(c) || (origin !== expected && !spaceOrigin))) ||
    (c.req.header('sec-fetch-site') && c.req.header('sec-fetch-site') !== 'same-origin') ||
    (c.req.method !== 'GET' &&
      c.req.method !== 'HEAD' &&
      !c.req.header('content-type')?.startsWith('application/json'))
  )
    return c.json({ error: 'Invalid student request.' }, 403)
  await next()
})
const limits = new Map<string, { count: number; until: number }>()
function limited(email: string) {
  const now = Date.now()
  for (const [key, l] of limits) if (l.until <= now) limits.delete(key)
  for (const [key, cap] of [
    ['all', 100],
    [email, 8],
  ] as const) {
    const counter = limits.get(key) || { count: 0, until: now + 60000 }
    limits.set(key, counter)
    if (++counter.count > cap) return true
  }
  return false
}
type Profile = { id: string; email: string; name: string }
type Row = Profile & { revision: number; progress: string }
const profile = ({ id, email, name }: Profile) => ({ id, email, name })
for (const route of ['register', 'login']) {
  students.post('/' + route, async (c) => {
    const body = await c.req.json().catch(() => null)
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const password = body?.password
    if (
      !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email) ||
      email.length > 254 ||
      typeof password !== 'string' ||
      password.length < 10 ||
      password.length > 128 ||
      !password.trim()
    )
      return c.json({ error: 'Use a valid email and a password of 10–128 characters.' }, 400)
    if (limited(email)) return c.json({ error: 'Please wait a minute before trying again.' }, 429)
    let user: Profile
    if (route === 'register') {
      if (!name || name.length > 60 || /[<>\x00-\x1f]/.test(name))
        return c.json({ error: 'Enter your name (up to 60 characters).' }, 400)
      const hash = await Bun.password.hash(password, {
        algorithm: 'argon2id',
        memoryCost: 19456,
        timeCost: 3,
      })
      user = { id: randomUUID(), email, name }
      const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : ''
      const digits = rawPhone.replace(/[^\d]/g, '')
      if (rawPhone && (digits.length < 7 || digits.length > 15))
        return c.json({ error: 'Enter a valid phone number (7–15 digits).' }, 400)
      const exam = typeof body.exam === 'string' && /^[\w-]{1,40}$/.test(body.exam) ? body.exam : 'jee'
      const initialProgress: Record<string, string> = { exam }
      if (rawPhone) initialProgress.phone = rawPhone.slice(0, 20)
      const saved = await db
        .query('INSERT OR IGNORE INTO students(id,email,name,password,progress) VALUES(?,?,?,?,?)')
        .run(user.id, email, name, hash, JSON.stringify(initialProgress))
      if (!saved.changes)
        return c.json({ error: 'This address is already registered. Sign in instead.' }, 409)
    } else {
      const row = (await db
        .query('SELECT id,email,name,password FROM students WHERE email=?')
        .get(email)) as (Profile & { password: string }) | null
      if (!row || !(await Bun.password.verify(password, row.password)))
        return c.json({ error: 'Email or password is incorrect.' }, 401)
      user = profile(row)
    }
    const token = randomBytes(32).toString('base64url')
    await db.query('DELETE FROM student_sessions WHERE expires<=?').run(Date.now())
    await db
      .query('INSERT INTO student_sessions VALUES(?,?,?)')
      .run(digest(token), user.id, Date.now() + lifetime * 1000)
    if (web(c)) browserSession(c, token)
    return c.json({ user, ...(web(c) ? {} : { token }) })
  })
}
students.post('/logout', async (c) => {
  const token = credential(c)
  if (token) await db.query('DELETE FROM student_sessions WHERE digest=?').run(digest(token))
  if (web(c)) browserSession(c, '')
  return c.json({ ok: true })
})
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const integer = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1e7
const list = (v: unknown) => Array.isArray(v) && v.length <= 1000 && v.every(integer)
function attempt(v: unknown) {
  if (
    !object(v) ||
    typeof v.testId !== 'string' ||
    !v.testId ||
    v.testId.length > 160 ||
    typeof v.testTitle !== 'string' ||
    v.testTitle.length > 240 ||
    typeof v.completedAt !== 'string' ||
    !/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v.completedAt) ||
    !Number.isFinite(Date.parse(v.completedAt)) ||
    !Number.isFinite(v.score) ||
    !Number.isFinite(v.totalMarks) ||
    Number(v.totalMarks) <= 0 ||
    ![v.correct, v.incorrect, v.unanswered, v.timeTakenSeconds, v.violations].every(integer) ||
    !list(v.marked)
  )
    return false
  for (const key of ['answers', 'numericAnswers', 'multiAnswers', 'questionSeconds']) {
    const map = v[key]
    if (
      !object(map) ||
      !Object.entries(map).every(
        ([i, a]) =>
          /^\d{1,4}$/.test(i) &&
          (key === 'multiAnswers'
            ? list(a)
            : key === 'numericAnswers'
              ? typeof a === 'string' && a.length <= 64 && Number.isFinite(Number(a))
              : integer(a)),
      )
    )
      return false
  }
  const allowed = [
    'testId',
    'testTitle',
    'completedAt',
    'score',
    'totalMarks',
    'correct',
    'incorrect',
    'unanswered',
    'timeTakenSeconds',
    'violations',
    'marked',
    'answers',
    'numericAnswers',
    'multiAnswers',
    'questionSeconds',
    'mode',
    'negative',
    'timed',
    'sectionTimers',
  ]
  return (
    Object.keys(v).every((k) => allowed.includes(k)) &&
    ['practice', 'exam', 'legacy'].includes(String(v.mode)) &&
    [v.negative, v.timed, v.sectionTimers].every((x) => typeof x === 'boolean')
  )
}
function valid(key: string, v: unknown) {
  if (key === 'exam' || /^last:[\w-]{1,40}$/.test(key))
    return typeof v === 'string' && /^[\w-]{1,100}$/.test(v)
  if (/^position:[\w-]{1,100}$/.test(key)) return typeof v === 'number' && v >= 0 && v <= 1
  if (/^(done|dpp|note):[\w-]{1,100}$/.test(key) || /^task:\d{4}-\d\d-\d\d:[\w-]{1,40}:[012]$/.test(key))
    return typeof v === 'boolean'
  if (/^day:\d{4}-\d\d-\d\d$/.test(key)) return v === true
  if (key === 'notifRead')
    return Array.isArray(v) && v.length <= 100 && v.every((s) => typeof s === 'string' && s.length <= 120)
  return /^attempt:[\w-]{8,80}$/.test(key) && attempt(v)
}
function trim(progress: Record<string, unknown>) {
  const recent = Object.keys(progress)
    .filter((k) => k.startsWith('attempt:'))
    .sort(
      (a, b) => Date.parse((progress[b] as any).completedAt) - Date.parse((progress[a] as any).completedAt),
    )
  for (const k of recent.slice(50)) delete progress[k]
  for (const k of Object.keys(progress)) {
    if (k.startsWith('task:') || k.startsWith('day:')) {
      const age = Date.now() - Date.parse(k.split(':')[1])
      if (!Number.isFinite(age) || age > (k.startsWith('task:') ? 8 : 366) * 86400000) delete progress[k]
    }
  }
}
students.post('/sync', async (c) => {
  const token = credential(c)
  const body = await c.req.json().catch(() => null)
  if (!object(body)) return c.json({ error: 'Invalid request.' }, 400)
  if (web(c) && body.profileOnly === true) {
    const row = token
      ? ((await db
          .query(
            'SELECT id,email,name,progress FROM students JOIN student_sessions ON student=id WHERE digest=? AND expires>?',
          )
          .get(digest(token), Date.now())) as Row | null)
      : null
    let exam = ''
    if (row?.progress) {
      try {
        const parsed = JSON.parse(String(row.progress))
        if (typeof parsed?.exam === 'string') exam = parsed.exam
      } catch {}
    }
    return c.json({ user: row ? profile(row) : null, exam })
  }
  if (!token) return c.json({ error: 'Sign in to sync.' }, 401)
  const changes = body.changes ?? {}
  if (
    !object(changes) ||
    Object.keys(changes).length > 600 ||
    !Object.entries(changes).every(([k, v]) => valid(k, v))
  )
    return c.json({ error: 'Invalid progress data.' }, 400)
  // Compare and swap protects independent updates from two devices, including retries.
  for (let i = 0; i < 5; i++) {
    const row = (await db
      .query(
        `SELECT id,email,name,revision,progress FROM students
      JOIN student_sessions ON student=id WHERE digest=? AND expires>?`,
      )
      .get(digest(token), Date.now())) as Row | null
    if (!row) return c.json({ error: 'Session expired. Please sign in again.' }, 401)
    if (body.userId !== row.id && (body.userId || Object.keys(changes).length))
      return c.json({ error: 'Account changed. Sign in again.' }, 401)
    if (body.profileOnly === true) return c.json({ user: profile(row) })
    if (!Object.keys(changes).length && body.revision === row.revision)
      return c.json({ user: profile(row), revision: row.revision })
    const progress = JSON.parse(row.progress)
    if (Object.keys(changes).length) {
      Object.assign(progress, changes)
      trim(progress)
      const text = JSON.stringify(progress)
      if (text.length > 2500000 || Object.keys(progress).length > 4000)
        return c.json({ error: 'Progress storage limit reached.' }, 413)
      const result = await db
        .query('UPDATE students SET progress=?,revision=revision+1 WHERE id=? AND revision=?')
        .run(text, row.id, row.revision)
      if (!result.changes) continue
      row.revision++
    }
    return c.json({ user: profile(row), revision: row.revision, progress })
  }
  return c.json({ error: 'Progress changed. Retry shortly.' }, 409)
})
students.post('/profile', async (c) => {
  const token = credential(c)
  if (!token) return c.json({ error: 'Sign in required.' }, 401)
  const body = await c.req.json().catch(() => null)
  if (!object(body)) return c.json({ error: 'Invalid request.' }, 400)
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : ''
  const digits = rawPhone.replace(/[^\d]/g, '')
  if (!name || name.length > 60 || /[<>\x00-\x1f]/.test(name))
    return c.json({ error: 'Enter a valid name (up to 60 characters).' }, 400)
  if (rawPhone && (digits.length < 7 || digits.length > 15))
    return c.json({ error: 'Enter a valid phone number (7–15 digits).' }, 400)
  const row = (await db
    .query(
      `SELECT id,email,name,revision,progress FROM students
       JOIN student_sessions ON student=id WHERE digest=? AND expires>?`,
    )
    .get(digest(token), Date.now())) as Row | null
  if (!row) return c.json({ error: 'Session expired. Please sign in again.' }, 401)
  const progress = JSON.parse(row.progress || '{}')
  if (rawPhone) progress.phone = rawPhone.slice(0, 20)
  else delete progress.phone
  await db
    .query('UPDATE students SET name=?, progress=?, revision=revision+1 WHERE id=?')
    .run(name, JSON.stringify(progress), row.id)
  return c.json({ user: { id: row.id, email: row.email, name }, phone: progress.phone || '' })
})

students.get('/standings/:testId', async (c) => {
  const testId = c.req.param('testId')
  if (!testId || testId.length > 160) return c.json({ error: 'Invalid test ID.' }, 400)
  const token = credential(c)
  let meId = ''
  if (token) {
    const me = (await db
      .query('SELECT student FROM student_sessions WHERE digest=? AND expires>?')
      .get(digest(token), Date.now())) as { student: string } | null
    if (me) meId = me.student
  }
  const rows = (await db
    .query('SELECT id, name, progress FROM students')
    .all()) as { id: string; name: string; progress: string }[]
  const board: { id: string; label: string; score: number; total: number; timeSec: number }[] = []
  for (const r of rows) {
    let prog: Record<string, any> = {}
    try {
      prog = JSON.parse(r.progress || '{}')
    } catch {
      continue
    }
    let best: { score: number; total: number; timeSec: number } | null = null
    for (const [k, v] of Object.entries(prog)) {
      if (!k.startsWith('attempt:') || !v || v.testId !== testId) continue
      const score = Number(v.score)
      const total = Number(v.totalMarks)
      const timeSec = Number(v.timeTakenSeconds || 0)
      if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0) continue
      if (!best || score > best.score || (score === best.score && timeSec < best.timeSec)) {
        best = { score, total, timeSec }
      }
    }
    if (!best) continue
    const parts = r.name.trim().split(/\s+/)
    const label = parts.length > 1 ? `${parts[0]} ${parts[1][0].toUpperCase()}.` : parts[0]
    board.push({ id: r.id, label, ...best })
  }
  board.sort((a, b) => b.score - a.score || a.timeSec - b.timeSec)
  const total = board.length
  const idx = meId ? board.findIndex((b) => b.id === meId) : -1
  const rank = idx >= 0 ? idx + 1 : null
  const percentile =
    rank != null && total > 1 ? Number((((total - rank) / (total - 1)) * 100).toFixed(1)) : rank === 1 ? 100 : null
  return c.json({
    total,
    rank,
    best: idx >= 0 ? board[idx].score : null,
    percentile,
    top: board.slice(0, 10).map((b, i) => ({
      rank: i + 1,
      label: b.label,
      score: b.score,
      total: b.total,
      mine: b.id === meId,
    })),
  })
})

students.get('/pass', async (c) => {
  const token = credential(c)
  let studentId: string | null = null
  if (token) {
    const me = (await db
      .query('SELECT student FROM student_sessions WHERE digest=? AND expires>?')
      .get(digest(token), Date.now())) as { student: string } | null
    if (me) studentId = me.student
  }
  const pass = await getStudentPass(studentId)
  let pendingRequest: Record<string, unknown> | null = null
  if (studentId) {
    const reqRow = (await db
      .query(
        `SELECT id, ref_code, plan, billing, amount, note, status, created_at
         FROM pass_requests WHERE student_id=? AND status='pending'
         ORDER BY created_at DESC LIMIT 1`,
      )
      .get(studentId)) as {
      id: string
      ref_code: string
      plan: string
      billing: string
      amount: number
      note: string
      status: string
      created_at: string
    } | null
    if (reqRow) {
      pendingRequest = {
        id: reqRow.id,
        refCode: reqRow.ref_code,
        plan: reqRow.plan,
        billing: reqRow.billing,
        amount: reqRow.amount,
        note: reqRow.note,
        status: reqRow.status,
        createdAt: reqRow.created_at,
      }
    }
  }
  return c.json({
    ...pass,
    aiUsedToday: getOneAiUsed(studentId || 'guest:local'),
    plans: PASS_PLANS,
    pendingRequest,
  })
})

students.post('/upgrade-request', async (c) => {
  const token = credential(c)
  if (!token) return c.json({ error: 'Sign in required to upgrade.' }, 401)
  const me = (await db
    .query(
      `SELECT id, email, name FROM students
       JOIN student_sessions ON student=id WHERE digest=? AND expires>?`,
    )
    .get(digest(token), Date.now())) as Profile | null
  if (!me) return c.json({ error: 'Session expired. Please sign in again.' }, 401)
  const body = await c.req.json().catch(() => null)
  if (!object(body)) return c.json({ error: 'Invalid request.' }, 400)
  const plan = body.plan === 'pro' || body.plan === 'max' ? (body.plan as 'pro' | 'max') : null
  const billing: BillingCycle = body.billing === 'monthly' ? 'monthly' : 'yearly'
  const note = typeof body.note === 'string' ? body.note.trim().replace(/[<>\x00-\x1f]/g, '').slice(0, 140) : ''
  if (!plan) return c.json({ error: 'Select Pass Pro or Pass Pro Max.' }, 400)
  const amount = PASS_PLANS[plan][billing]
  const id = randomUUID()
  const refCode = 'PO-' + randomBytes(3).toString('hex').toUpperCase()
  const now = new Date().toISOString()
  await db
    .query(`UPDATE pass_requests SET status='replaced', decided_at=? WHERE student_id=? AND status='pending'`)
    .run(now, me.id)
  await db
    .query(
      `INSERT INTO pass_requests (id, ref_code, student_id, email, name, plan, billing, amount, note, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
    )
    .run(id, refCode, me.id, me.email, me.name, plan, billing, amount, note, now)
  const pass = await getStudentPass(me.id)
  return c.json(
    {
      ...pass,
      plans: PASS_PLANS,
      pendingRequest: { id, refCode, plan, billing, amount, note, status: 'pending', createdAt: now },
    },
    201,
  )
})

students.delete('/upgrade-request', async (c) => {
  const token = credential(c)
  if (!token) return c.json({ error: 'Sign in required.' }, 401)
  const me = (await db
    .query('SELECT student FROM student_sessions WHERE digest=? AND expires>?')
    .get(digest(token), Date.now())) as { student: string } | null
  if (!me) return c.json({ error: 'Session expired. Please sign in again.' }, 401)
  await db
    .query(`UPDATE pass_requests SET status='cancelled', decided_at=? WHERE student_id=? AND status='pending'`)
    .run(new Date().toISOString(), me.student)
  const pass = await getStudentPass(me.student)
  return c.json({ ...pass, plans: PASS_PLANS, pendingRequest: null })
})

export function adminPassRoutes(isAuthorized: (c: Context) => boolean) {
  const r = new Hono()
  r.use('*', async (c, next) => {
    if (!isAuthorized(c)) return c.json({ error: 'Unauthorized' }, 401)
    c.header('Cache-Control', 'no-store')
    await next()
  })
  r.get('/requests', async (c) => {
    const requests = await db
      .query(
        `SELECT id, ref_code as refCode, student_id as studentId, email, name, plan, billing, amount, note, status, created_at as createdAt, decided_at as decidedAt
         FROM pass_requests ORDER BY created_at DESC LIMIT 200`,
      )
      .all()
    const entitlements = await db
      .query(
        `SELECT e.student_id as studentId, s.email, s.name, e.plan, e.billing, e.expires_at as expiresAt, e.updated_at as updatedAt
         FROM pass_entitlements e JOIN students s ON s.id = e.student_id ORDER BY e.updated_at DESC LIMIT 200`,
      )
      .all()
    return c.json({ requests, entitlements, plans: PASS_PLANS })
  })
  r.post('/requests/:id/decision', async (c) => {
    const id = c.req.param('id')
    const body = await c.req.json().catch(() => null)
    const action = body && typeof body === 'object' ? (body as any).action : ''
    if (action !== 'approve' && action !== 'reject') {
      return c.json({ error: 'action must be approve or reject' }, 400)
    }
    const reqRow = (await db
      .query('SELECT id, student_id, plan, billing, status FROM pass_requests WHERE id=?')
      .get(id)) as { id: string; student_id: string; plan: string; billing: string; status: string } | null
    if (!reqRow) return c.json({ error: 'Request not found' }, 404)
    const now = new Date()
    const nowIso = now.toISOString()
    if (action === 'approve') {
      const days = reqRow.billing === 'monthly' ? 30 : 365
      const expiresAt = new Date(now.getTime() + days * 86400000).toISOString()
      await db
        .query(
          `INSERT INTO pass_entitlements (student_id, plan, billing, expires_at, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(student_id) DO UPDATE SET plan=excluded.plan, billing=excluded.billing, expires_at=excluded.expires_at, updated_at=excluded.updated_at`,
        )
        .run(reqRow.student_id, reqRow.plan, reqRow.billing, expiresAt, nowIso)
      await db.query(`UPDATE pass_requests SET status='approved', decided_at=? WHERE id=?`).run(nowIso, id)
      return c.json({ ok: true, status: 'approved', plan: reqRow.plan, expiresAt })
    }
    await db.query(`UPDATE pass_requests SET status='rejected', decided_at=? WHERE id=?`).run(nowIso, id)
    return c.json({ ok: true, status: 'rejected' })
  })
  return r
}

export default students
