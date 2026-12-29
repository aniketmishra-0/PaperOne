import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { getCookie, setCookie } from 'hono/cookie'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { cloud, db } from './database'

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
`)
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
    !c.req.header('content-type')?.startsWith('application/json')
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
      const exam = typeof body.exam === 'string' && /^[\w-]{1,40}$/.test(body.exam) ? body.exam : 'jee'
      const saved = await db
        .query('INSERT OR IGNORE INTO students(id,email,name,password,progress) VALUES(?,?,?,?,?)')
        .run(user.id, email, name, hash, JSON.stringify({ exam }))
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
    const user = token
      ? await db
          .query(
            'SELECT id,email,name FROM students JOIN student_sessions ON student=id WHERE digest=? AND expires>?',
          )
          .get(digest(token), Date.now())
      : null
    return c.json({ user })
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
export default students
