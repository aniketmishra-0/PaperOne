import { RESET_MINUTES } from './resetEmail'
import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { getCookie, setCookie } from 'hono/cookie'
import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto'
import { cloud, db } from './database'
import { exceedsLimit } from './operations'
import { getOneAiUsed } from './aiQuota'
import {
  emailProviderName,
  normalizeEmail,
  normalizePhone,
  publicStudentAuthConfig,
  safeEqualHex,
  sendResetEmail,
  sendSmsOtp,
  sha256Hex,
  smsProviderName,
  verifyGoogleIdToken,
} from './authConfig'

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
  CREATE TABLE IF NOT EXISTS password_resets (
    digest TEXT PRIMARY KEY,
    student_id TEXT NOT NULL REFERENCES students(id),
    channel TEXT NOT NULL,
    target TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires INTEGER NOT NULL,
    used_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS password_resets_student ON password_resets(student_id, expires);
  CREATE TABLE IF NOT EXISTS phone_otps (
    id TEXT PRIMARY KEY,
    phone TEXT NOT NULL,
    digest TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS phone_otps_phone ON phone_otps(phone, expires);
`)
// Backward-compatible schema migration for phone login & Google Sign-In.
{
  const cols = (await db.query('PRAGMA table_info(students)').all()) as Array<{ name: string }>
  const names = new Set(cols.map((c) => c.name))
  if (!names.has('phone')) await db.exec('ALTER TABLE students ADD COLUMN phone TEXT')
  if (!names.has('google_sub')) await db.exec('ALTER TABLE students ADD COLUMN google_sub TEXT')
  if (!names.has('auth_provider'))
    await db.exec("ALTER TABLE students ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'password'")
  await db.exec(
    `CREATE UNIQUE INDEX IF NOT EXISTS students_phone_unique ON students(phone) WHERE phone IS NOT NULL AND phone != '';
     CREATE UNIQUE INDEX IF NOT EXISTS students_google_sub_unique ON students(google_sub) WHERE google_sub IS NOT NULL AND google_sub != '';`,
  )
}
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
  const customOrigin = (process.env.PUBLIC_ORIGIN || '').replace(/\/+$/, '')
  const allowedOrigin =
    cloud &&
    (origin === 'https://punepcmc-vp.hf.space' ||
      origin === 'https://paperone.aniket.one' ||
      (customOrigin && origin === customOrigin))
  if (
    !['web', 'mobile'].includes(c.req.header('x-paperone') || '') ||
    (origin && (!web(c) || (origin !== expected && !allowedOrigin))) ||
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
type Profile = { id: string; email: string; name: string; phone?: string | null; authProvider?: string }
type Row = Profile & { revision: number; progress: string }
const profile = ({ id, email, name, phone, authProvider }: Profile) => ({
  id,
  email,
  name,
  ...(phone ? { phone } : {}),
  ...(authProvider ? { authProvider } : {}),
})
async function issueStudentSession(c: Context, user: Profile, verifiedHash?: string) {
  const token = randomBytes(32).toString('base64url')
  await db.query('DELETE FROM student_sessions WHERE expires<=?').run(Date.now())
  // A password reset can finish while password verification is in progress.
  // Issue the session only if the verified hash is still current at insert time.
  const issued = await db.query(`INSERT INTO student_sessions(digest,student,expires)
    SELECT ?,id,? FROM students WHERE id=? AND (? IS NULL OR password=?)`)
    .run(digest(token), Date.now() + lifetime * 1000, user.id, verifiedHash ?? null, verifiedHash ?? null)
  if (!issued.changes) return c.json({error: 'Please sign in again with your current password.'}, 401)
  if (web(c)) browserSession(c, token)
  return c.json({ user: profile(user), ...(web(c) ? {} : { token }) })
}

students.get('/auth-config', (c) => c.json(publicStudentAuthConfig()))

for (const route of ['register', 'login']) {
  students.post('/' + route, async (c) => {
    const body = await c.req.json().catch(() => null)
    const rawIdentifier =
      typeof body?.identifier === 'string'
        ? body.identifier.trim()
        : typeof body?.email === 'string'
          ? body.email.trim()
          : typeof body?.phone === 'string'
            ? body.phone.trim()
            : ''
    const email = normalizeEmail(typeof body?.email === 'string' ? body.email : rawIdentifier.includes('@') ? rawIdentifier : '')
    const phone = normalizePhone(typeof body?.phone === 'string' ? body.phone : !rawIdentifier.includes('@') ? rawIdentifier : '')
    if (route === 'register' && ((body?.phone && !phone) || (body?.email && !email)))
      return c.json({error:'Check your email and phone number. Include + and country code outside India.'},400)
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const password = body?.password
    if (
      typeof password !== 'string' ||
      password.length < 10 ||
      password.length > 128 ||
      !password.trim()
    )
      return c.json({ error: 'Use a valid email or phone number and a password of 10–128 characters.' }, 400)
    if (route === 'register') {
      if (!email && !phone)
        return c.json({ error: 'Enter a valid email address or phone number.' }, 400)
      const rateKey = email || phone
      if (limited(rateKey)) return c.json({ error: 'Please wait a minute before trying again.' }, 429)
      if (!name || name.length > 60 || /[<>\x00-\x1f]/.test(name))
        return c.json({ error: 'Enter your name (up to 60 characters).' }, 400)
      const storedEmail = email || `${phone.replace(/[^\d]/g, '')}@phone.paperone.local`
      const hash = await Bun.password.hash(password, {
        algorithm: 'argon2id',
        memoryCost: 19456,
        timeCost: 3,
      })
      const user: Profile = { id: randomUUID(), email: storedEmail, name, phone: phone || null, authProvider: 'password' }
      const exam = typeof body.exam === 'string' && /^[\w-]{1,40}$/.test(body.exam) ? body.exam : 'jee'
      const initialProgress: Record<string, string> = { exam }
      if (phone) initialProgress.phone = phone
      const saved = await db
        .query(
          'INSERT OR IGNORE INTO students(id,email,name,password,progress,phone,auth_provider) VALUES(?,?,?,?,?,?,?)',
        )
        .run(user.id, storedEmail, name, hash, JSON.stringify(initialProgress), phone || null, 'password')
      if (!saved.changes)
        return c.json({ error: 'This email or phone number is already registered. Sign in instead.' }, 409)
      return issueStudentSession(c, user, hash)
    }

    if (!email && !phone)
      return c.json({ error: 'Enter a valid email address or phone number.' }, 400)
    if (limited(email || phone)) return c.json({ error: 'Please wait a minute before trying again.' }, 429)

    let row: (Profile & { password: string; auth_provider?: string }) | null = null
    if (email) {
      row = (await db
        .query('SELECT id,email,name,password,phone,auth_provider FROM students WHERE email=?')
        .get(email)) as (Profile & { password: string; auth_provider?: string }) | null
    } else if (phone) {
      row = (await db
        .query('SELECT id,email,name,password,phone,auth_provider FROM students WHERE phone=?')
        .get(phone)) as (Profile & { password: string; auth_provider?: string }) | null
      // Backfill lookup for legacy accounts that saved phone inside progress JSON before migration.
      if (!row) {
        const legacy = (await db
          .query('SELECT id,email,name,password,phone,progress,auth_provider FROM students WHERE progress LIKE ? LIMIT 15')
          .all(`%${phone.slice(-10)}%`)) as Array<Profile & { password: string; progress: string; auth_provider?: string }>
        const matched = legacy.find((r) => {
          try {
            return normalizePhone(JSON.parse(r.progress || '{}').phone) === phone
          } catch {
            return false
          }
        })
        if (matched) {
          // A contact number saved in legacy progress is not proof of phone ownership.
          // Allow a legacy password login only after verifying the password, without binding an OTP target.
          if (!matched.phone) row = matched
        }
      }
    }
    if (!row || !(await Bun.password.verify(password, row.password)))
      return c.json({ error: 'Email/phone or password is incorrect.' }, 401)
    return issueStudentSession(c, {
      id: row.id,
      email: row.email,
      name: row.name,
      phone: row.phone,
      authProvider: row.auth_provider,
    }, row.password)
  })
}

students.post('/google', async (c) => {
  const body = await c.req.json().catch(() => null)
  const idToken = typeof body?.idToken === 'string' ? body.idToken.trim() : ''
  if (!idToken) return c.json({ error: 'Google token missing.' }, 400)
  if (exceedsLimit(c, 'student-google', 30)) return c.json({ error: 'Please wait a minute before trying again.' }, 429)
  let verified
  try {
    verified = await verifyGoogleIdToken(idToken, web(c))
  } catch (e) {
    return c.json({ error: e instanceof Error ? e.message : 'Google Sign-In failed.' }, 401)
  }
  const exam = typeof body?.exam === 'string' && /^[\w-]{1,40}$/.test(body.exam) ? body.exam : 'jee'
  let row = (await db
    .query('SELECT id,email,name,phone,auth_provider FROM students WHERE google_sub=?')
    .get(verified.sub)) as (Profile & { auth_provider?: string }) | null
  if (!row) {
    const byEmail = (await db
      .query('SELECT id,email,name,phone,auth_provider FROM students WHERE email=?')
      .get(verified.email)) as (Profile & { auth_provider?: string }) | null
    if (byEmail) {
      // Never replace a previously linked Google identity based only on the email address.
      const linked = await db.query('UPDATE students SET google_sub=? WHERE id=? AND google_sub IS NULL').run(verified.sub, byEmail.id)
      if (!linked.changes) return c.json({error:'This account is already linked. Use its original sign-in method.'},409)
      row = byEmail
    } else {
      const id = randomUUID()
      const unusable = await Bun.password.hash(randomBytes(32).toString('base64url'), {
        algorithm: 'argon2id',
        memoryCost: 19456,
        timeCost: 3,
      })
      await db
        .query(
          'INSERT INTO students(id,email,name,password,progress,google_sub,auth_provider) VALUES(?,?,?,?,?,?,?)',
        )
        .run(id, verified.email, verified.name, unusable, JSON.stringify({ exam }), verified.sub, 'google')
      row = { id, email: verified.email, name: verified.name, phone: null, auth_provider: 'google' }
    }
  }
  return issueStudentSession(c, {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    authProvider: row.auth_provider || 'google',
  })
})

const lastSend = new Map<string, number>()
function resendBlocked(c: Context, key: string) {
  const now = Date.now()
  for (const [k, expiry] of lastSend) if (expiry <= now) lastSend.delete(k)
  const remaining = (lastSend.get(key) || 0) - now
  if (remaining > 0) {
    c.header('Retry-After', String(Math.ceil(remaining / 1000)))
    return true
  }
  lastSend.set(key, now + 60000)
  return false
}

students.post('/otp/send', async (c) => {
  const body = await c.req.json().catch(() => null)
  const phone = normalizePhone(body?.phone)
  if (!phone) return c.json({ error: 'Enter a valid phone number.' }, 400)
  if (!smsProviderName()) {
    return c.json(
      { error: 'SMS OTP is not configured yet. Please sign in with your phone number and password.' },
      503,
    )
  }
  if (exceedsLimit(c,'sms-send',5) || limited('otp:' + phone) || resendBlocked(c,'otp:'+phone)) return c.json({ error: 'Please wait a minute before requesting another OTP.' }, 429)
  const code = String(randomInt(100000, 1000000))
  const id = randomUUID()
  await db.query('DELETE FROM phone_otps WHERE phone=? OR expires<=?').run(phone, Date.now())
  await db
    .query('INSERT INTO phone_otps (id, phone, digest, attempts, expires) VALUES (?, ?, ?, 0, ?)')
    .run(id, phone, sha256Hex(`${phone}:${code}`), Date.now() + 10 * 60 * 1000)
  try {
    await sendSmsOtp({ phone, code })
  } catch (e) {
    await db.query('DELETE FROM phone_otps WHERE id=?').run(id)
    return c.json({ error: e instanceof Error ? e.message : 'Could not send OTP.' }, 502)
  }
  return c.json({ ok: true, phone, expiresInSeconds: 600 })
})

students.post('/otp/verify', async (c) => {
  if (!smsProviderName()) return c.json({error:'SMS sign-in is currently unavailable.'},503)
  const body = await c.req.json().catch(() => null)
  const phone = normalizePhone(body?.phone)
  const code = typeof body?.code === 'string' ? body.code.trim() : ''
  if (!phone || !/^\d{6}$/.test(code)) return c.json({ error: 'Enter your phone number and 6-digit OTP.' }, 400)
  if (limited('otpv:' + phone)) return c.json({ error: 'Too many attempts. Wait a minute.' }, 429)
  const otp = (await db
    .query('SELECT id, digest, attempts, expires FROM phone_otps WHERE phone=? ORDER BY expires DESC LIMIT 1')
    .get(phone)) as { id: string; digest: string; attempts: number; expires: number } | null
  if (!otp || otp.expires <= Date.now() || otp.attempts >= 5) {
    return c.json({ error: 'OTP expired or invalid. Request a new code.' }, 400)
  }
  if (!safeEqualHex(otp.digest, sha256Hex(`${phone}:${code}`))) {
    await db.query('UPDATE phone_otps SET attempts=attempts+1 WHERE id=?').run(otp.id)
    return c.json({ error: 'Incorrect OTP code.' }, 401)
  }
  const used = await db.query('DELETE FROM phone_otps WHERE id=? AND attempts<5 AND expires>?').run(otp.id,Date.now())
  if (!used.changes) return c.json({error:'OTP expired or already used.'},400)
  let row = (await db
    .query('SELECT id,email,name,phone,auth_provider FROM students WHERE phone=?')
    .get(phone)) as (Profile & { auth_provider?: string }) | null
  if (!row) {
    const rawName = typeof body?.name === 'string' ? body.name.trim().replace(/[<>\x00-\x1f]/g, '').slice(0, 60) : ''
    const exam = typeof body?.exam === 'string' && /^[\w-]{1,40}$/.test(body.exam) ? body.exam : 'jee'
    const id = randomUUID()
    const synthEmail = `${phone.replace(/[^\d]/g, '')}@phone.paperone.local`
    const unusable = await Bun.password.hash(randomBytes(32).toString('base64url'), {
      algorithm: 'argon2id',
      memoryCost: 19456,
      timeCost: 3,
    })
    const displayName = rawName || `Student ${phone.slice(-4)}`
    await db
      .query(
        'INSERT INTO students(id,email,name,password,progress,phone,auth_provider) VALUES(?,?,?,?,?,?,?)',
      )
      .run(id, synthEmail, displayName, unusable, JSON.stringify({ exam, phone }), phone, 'phone_otp')
    row = { id, email: synthEmail, name: displayName, phone, auth_provider: 'phone_otp' }
  }
  return issueStudentSession(c, {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    authProvider: row.auth_provider || 'phone_otp',
  })
})

// One high-entropy recovery code per password account. Never store its plaintext.
students.post('/backup-code', async c => {
  const token = credential(c)
  if (!token) return c.json({ error: 'Sign in required.' }, 401)
  const session = digest(token)
  const row = await db.query(`SELECT id,password FROM students JOIN student_sessions ON student=id
    WHERE digest=? AND expires>? AND auth_provider='password'`).get(session,Date.now())
  if (!row) return c.json({ error:'Sign in with your password to use backup codes.' },401)
  if (limited('backup:'+row.id)) return c.json({error:'Please wait a minute and try again.'},429)
  const body = await c.req.json().catch(()=>null)
  if (typeof body?.password !== 'string' || body.password.length > 128 ||
      !(await Bun.password.verify(body.password,String(row.password))))
    return c.json({error:'Check your current password.'},403)
  const code = randomBytes(16).toString('hex')
  const expires = Date.now() + 365 * 86400000
  const saved = await db.transaction(async tx => {
    const stillActive = await tx.query(`SELECT 1 FROM student_sessions JOIN students ON student=id
        WHERE digest=? AND expires>? AND password=?`).get(session,Date.now(),String(row.password))
    if (!stillActive) return false
    await tx.query("DELETE FROM password_resets WHERE student_id=? AND channel='backup'").run(String(row.id))
    await tx.query("INSERT INTO password_resets(digest,student_id,channel,target,expires) VALUES (?,?,'backup',?,?)")
      .run(sha256Hex(row.id+':backup:'+code),String(row.id),String(row.id),expires)
    return true
  })
  if (!saved) return c.json({error:'Sign in again.'},401)
  return c.json({code:code.match(/.{4}/g)!.join('-'),expires})
})

students.post('/forgot-password', async (c) => {
  const body = await c.req.json().catch(() => null)
  const raw =
    typeof body?.identifier === 'string'
      ? body.identifier.trim()
      : typeof body?.email === 'string'
        ? body.email.trim()
        : typeof body?.phone === 'string'
          ? body.phone.trim()
          : ''
  const email = normalizeEmail(raw.includes('@') ? raw : '')
  const phone = normalizePhone(!raw.includes('@') ? raw : '')
  if (!email && !phone)
    return c.json({ error: 'Enter your registered email address or phone number.' }, 400)
  if (exceedsLimit(c,'recovery',8) || limited('reset:' + (email || phone)) || resendBlocked(c,'reset:'+(email || phone)))
    return c.json({ error: 'Please wait a minute before trying again.' }, 429)

  const channel: 'email' | 'sms' = email ? 'email' : 'sms'
  if (channel === 'email' && !emailProviderName()) {
    return c.json(
      {
        error:
          'Email recovery is unavailable. Contact your institute for help.',
      },
      503,
    )
  }
  if (channel === 'sms' && !smsProviderName()) {
    return c.json(
      {
        error:
          'SMS password reset is not configured yet. Try your registered email address or contact your PaperOne admin.',
      },
      503,
    )
  }

  const target = email || phone
  const row = (await db
    .query(`SELECT id, email, name, phone FROM students WHERE ${email ? 'email' : 'phone'}=?`)
    .get(target)) as Profile | null

  // Generic success response prevents account enumeration.
  if (!row) {
    return c.json({
      ok: true,
      channel,
      message:
        channel === 'email'
          ? 'If that email is registered, we have sent a 6-digit reset code.'
          : 'If that phone number is registered, we have sent a 6-digit reset code.',
    })
  }

  const code = String(randomInt(100000, 1000000))
  const tokenDigest = sha256Hex(`${row.id}:${channel}:${target}:${code}`)
  await db.query("DELETE FROM password_resets WHERE (student_id=? AND channel!='backup') OR expires<=?").run(row.id, Date.now())
  await db
    .query(
      'INSERT INTO password_resets (digest, student_id, channel, target, attempts, expires) VALUES (?, ?, ?, ?, 0, ?)',
    )
    .run(tokenDigest, row.id, channel, target, Date.now() + RESET_MINUTES * 60 * 1000)

  try {
    if (channel === 'email') await sendResetEmail({ to: row.email, name: row.name, code })
    else await sendSmsOtp({ phone: target, code })
  } catch (e) {
    await db.query('DELETE FROM password_resets WHERE digest=?').run(tokenDigest)
    return c.json({ error: e instanceof Error ? e.message : 'Could not send reset code.' }, 502)
  }

  return c.json({
    ok: true,
    channel,
    message:
      channel === 'email'
        ? 'If that email is registered, we have sent a 6-digit reset code.'
        : 'If that phone number is registered, we have sent a 6-digit reset code.',
  })
})

students.post('/reset-password', async (c) => {
  const body = await c.req.json().catch(() => null)
  const raw =
    typeof body?.identifier === 'string'
      ? body.identifier.trim()
      : typeof body?.email === 'string'
        ? body.email.trim()
        : typeof body?.phone === 'string' ? body.phone.trim() : ''
  const code = typeof body?.code === 'string' ? body.code.trim() : ''
  const newPassword = body?.newPassword ?? body?.password
  const email = normalizeEmail(raw.includes('@') ? raw : '')
  const phone = normalizePhone(!raw.includes('@') ? raw : '')
  const compact = code.replace(/[\s-]/g,'').toLowerCase()
  const backup = /^[a-f0-9]{32}$/.test(compact)
  if ((!email && !phone) || (!backup && !/^\d{6}$/.test(code))) {
    return c.json({ error: 'Enter your registered phone or email and a valid recovery code.' }, 400)
  }
  if (
    typeof newPassword !== 'string' ||
    newPassword.length < 10 ||
    newPassword.length > 128 ||
    !newPassword.trim()
  ) {
    return c.json({ error: 'Choose a new password of 10–128 characters.' }, 400)
  }
  if (limited('rpw:' + (email || phone)))
    return c.json({ error: 'Please wait a minute before trying again.' }, 429)

  const target = email || phone
  const row = (await db
    .query(`SELECT id, email, name, phone FROM students WHERE ${email ? 'email' : 'phone'}=?`)
    .get(target)) as Profile | null
  if (!row) return c.json({ error: 'Invalid or expired reset code.' }, 400)

  const channel = backup ? 'backup' : email ? 'email' : 'sms'
  const reset = (await db
    .query(
      'SELECT digest, attempts, expires, used_at FROM password_resets WHERE student_id=? AND channel=? AND target=? ORDER BY expires DESC LIMIT 1',
    )
    .get(row.id, channel, backup ? row.id : target)) as { digest: string; attempts: number; expires: number; used_at: number | null } | null
  if (!reset || reset.used_at || reset.expires <= Date.now() || reset.attempts >= 5) {
    return c.json({ error: 'Reset code expired or invalid. Request a new code.' }, 400)
  }
  if (channel === 'sms' && !smsProviderName()) return c.json({error:'SMS recovery unavailable.'},503)
  const expectedDigest = backup ? sha256Hex(row.id+':backup:'+compact) : sha256Hex(`${row.id}:${channel}:${target}:${code}`)
  if (!safeEqualHex(reset.digest, expectedDigest)) {
    if (!backup) await db.query('UPDATE password_resets SET attempts=attempts+1 WHERE digest=?').run(reset.digest)
    return c.json({ error: 'Incorrect reset code.' }, 401)
  }

  const hash = await Bun.password.hash(newPassword, {
    algorithm: 'argon2id',
    memoryCost: 19456,
    timeCost: 3,
  })
  const changed = await db.transaction(async tx => {
    const now = Date.now()
    const claim = await tx.query('UPDATE password_resets SET used_at=? WHERE digest=? AND used_at IS NULL AND attempts<5 AND expires>?')
      .run(now, reset.digest, now)
    if (!claim.changes) return false
    await tx.query("UPDATE students SET password=?, auth_provider='password' WHERE id=?").run(hash, row.id)
    await tx.query('DELETE FROM student_sessions WHERE student=?').run(row.id)
    await tx.query('DELETE FROM password_resets WHERE student_id=? AND used_at IS NULL').run(row.id)
    if (row.phone) await tx.query('DELETE FROM phone_otps WHERE phone=?').run(row.phone)
    return true
  })
  if (!changed) return c.json({error:'Reset code expired or already used.'},400)
  return c.json({ ok: true, message: 'Password updated. Please sign in with your new password.' })
})
students.post('/logout-others', async c => {
  const token = credential(c)
  if (!token) return c.json({error:'Sign in required.'},401)
  const current = digest(token)
  const result = await db.transaction(async tx => {
    const row = await tx.query('SELECT student FROM student_sessions WHERE digest=? AND expires>?').get(current,Date.now())
    if (!row) return null
    return tx.query('DELETE FROM student_sessions WHERE student=? AND digest<>?').run(String(row.student),current)
  })
  if (!result) return c.json({error:'Your session expired. Please sign in again.'},401)
  return c.json({ok:true, removed:result.changes})
})

students.get('/me', async (c) => {
  const token = credential(c)
  if (!token) return c.json({ error: 'Not signed in.' }, 401)
  const row = (await db
    .query(
      `SELECT s.id, s.email, s.name, s.phone, s.auth_provider
       FROM students s
       JOIN student_sessions ss ON ss.student = s.id
       WHERE ss.digest=? AND ss.expires>?`,
    )
    .get(digest(token), Date.now())) as {
    id: string
    email: string
    name: string
    phone: string | null
    auth_provider: string | null
  } | null
  if (!row) return c.json({ error: 'Session expired.' }, 401)
  return c.json({
    user: profile({
      id: row.id,
      email: row.email,
      name: row.name,
      phone: row.phone,
      authProvider: row.auth_provider || 'password',
    }),
  })
})

students.post('/logout', async (c) => {
  const token = credential(c)
  if (token) await db.query('DELETE FROM student_sessions WHERE digest=?').run(digest(token))
  if (web(c)) browserSession(c, '')
  return c.json({ ok: true })
})

students.post('/delete-account', async (c) => {
  const token = credential(c)
  if (!token) return c.json({ error: 'Sign in required to delete your account.' }, 401)
  const body = await c.req.json().catch(() => null)
  if (!object(body) || String(body.confirm || '').trim().toUpperCase() !== 'DELETE') {
    return c.json({ error: 'Type DELETE to confirm permanent account deletion.' }, 400)
  }
  const sessionDigest = digest(token)
  const row = (await db
    .query(
      `SELECT s.id, s.email, s.phone, s.password, s.auth_provider
       FROM students s
       JOIN student_sessions ss ON ss.student = s.id
       WHERE ss.digest=? AND ss.expires>?`,
    )
    .get(sessionDigest, Date.now())) as {
    id: string
    email: string
    phone: string | null
    password: string
    auth_provider: string | null
  } | null
  if (!row) return c.json({ error: 'Your session expired. Please sign in again.' }, 401)
  if (limited('delete:' + row.id))
    return c.json({ error: 'Please wait a minute before trying again.' }, 429)
  if ((row.auth_provider || 'password') === 'password') {
    const password = typeof body.password === 'string' ? body.password : ''
    if (!password) {
      return c.json({ error: 'Enter your current password to delete your account.' }, 400)
    }
    const ok = await Bun.password.verify(password, row.password)
    if (!ok) {
      return c.json({ error: 'Incorrect password.' }, 401)
    }
  }
  await db.transaction(async (tx) => {
    await tx.query('DELETE FROM student_sessions WHERE student=?').run(row.id)
    await tx.query('DELETE FROM password_resets WHERE student_id=?').run(row.id)
    await tx.query('DELETE FROM pass_requests WHERE student_id=?').run(row.id)
    await tx.query('DELETE FROM pass_entitlements WHERE student_id=?').run(row.id)
    if (row.phone) {
      await tx.query('DELETE FROM phone_otps WHERE phone=?').run(row.phone)
    }
    await tx.query('DELETE FROM students WHERE id=?').run(row.id)
  })
  if (web(c)) browserSession(c, '')
  return c.json({ ok: true, deleted: true })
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
            'SELECT id,email,name,phone,auth_provider AS authProvider,progress FROM students JOIN student_sessions ON student=id WHERE digest=? AND expires>?',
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
        `SELECT id,email,name,phone,auth_provider AS authProvider,revision,progress FROM students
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
      `SELECT id,email,name,phone,auth_provider AS authProvider,revision,progress FROM students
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
  return c.json({ user: profile({...row,name}), phone: progress.phone || '' })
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
  r.get('/students', async (c) => {
    const rows = await db
      .query(
        `SELECT s.id, s.email, s.name, s.phone, s.auth_provider as authProvider, s.revision,
                e.plan, e.billing, e.expires_at as expiresAt, e.updated_at as updatedAt
         FROM students s
         LEFT JOIN pass_entitlements e ON e.student_id = s.id
         ORDER BY s.rowid DESC LIMIT 250`,
      )
      .all()
    return c.json({ students: rows })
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
