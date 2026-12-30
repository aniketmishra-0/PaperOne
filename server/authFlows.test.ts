import { test, expect } from 'bun:test'
import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const dir = mkdtempSync(join(tmpdir(), 'paperone-auth-'))
process.env.DB_PATH = join(dir, 'auth.sqlite')
process.env.ADMIN_PIN = 'test-admin-secret-pin-123456'

const { default: server } = await import('./src/index')
const { normalizePhone } = await import('./src/authConfig')
const { db } = await import('./src/database')

const webHeaders = { 'content-type': 'application/json', 'x-paperone': 'web' }
const mobHeaders = { 'content-type': 'application/json', 'x-paperone': 'mobile' }

test('normalizePhone normalizes Indian & E.164 numbers consistently and rejects invalid', () => {
  expect(normalizePhone('9876543210')).toBe('+919876543210')
  expect(normalizePhone('09876543210')).toBe('+919876543210')
  expect(normalizePhone('+91 98765-43210')).toBe('+919876543210')
  expect(normalizePhone('919876543210')).toBe('+919876543210')
  expect(normalizePhone('123')).toBe('')
  expect(normalizePhone('abc@example.com')).toBe('')
})

test('student phone + password registration, normalization, duplicate guard, and login', async () => {
  const reg = await server.fetch(
    new Request('http://localhost/api/student/register', {
      method: 'POST',
      headers: mobHeaders,
      body: JSON.stringify({
        name: 'Aarav Sharma',
        phone: '9876543210',
        password: 'StrongPassword123!',
        exam: 'jee',
      }),
    }),
  )
  expect(reg.status).toBe(200)
  const regData = (await reg.json()) as any
  expect(regData.user.phone).toBe('+919876543210')
  expect(regData.token).toHaveLength(43)

  // Duplicate phone in different format must fail 409
  const dup = await server.fetch(
    new Request('http://localhost/api/student/register', {
      method: 'POST',
      headers: mobHeaders,
      body: JSON.stringify({
        name: 'Dup User',
        phone: '+91 98765 43210',
        password: 'StrongPassword123!',
        exam: 'neet',
      }),
    }),
  )
  expect(dup.status).toBe(409)

  // Login using leading-zero format
  const login = await server.fetch(
    new Request('http://localhost/api/student/login', {
      method: 'POST',
      headers: mobHeaders,
      body: JSON.stringify({
        identifier: '09876543210',
        password: 'StrongPassword123!',
      }),
    }),
  )
  expect(login.status).toBe(200)
  const loginData = (await login.json()) as any
  expect(loginData.user.id).toBe(regData.user.id)

  // Wrong password fails 401
  const bad = await server.fetch(
    new Request('http://localhost/api/student/login', {
      method: 'POST',
      headers: mobHeaders,
      body: JSON.stringify({ identifier: '9876543210', password: 'WrongPassword123!' }),
    }),
  )
  expect(bad.status).toBe(401)
})

test('unconfigured SMS OTP and email reset return honest 503', async () => {
  const otpRes = await server.fetch(
    new Request('http://localhost/api/student/otp/send', {
      method: 'POST',
      headers: webHeaders,
      body: JSON.stringify({ phone: '9876543210' }),
    }),
  )
  expect(otpRes.status).toBe(503)

  const resetRes = await server.fetch(
    new Request('http://localhost/api/student/forgot-password', {
      method: 'POST',
      headers: webHeaders,
      body: JSON.stringify({ identifier: 'missing@example.com' }),
    }),
  )
  expect(resetRes.status).toBe(503)
})

test('forgot-password & reset-password hash code, revoke old sessions, and block replay', async () => {
  // Register email student
  const reg = await server.fetch(
    new Request('http://localhost/api/student/register', {
      method: 'POST',
      headers: mobHeaders,
      body: JSON.stringify({
        name: 'Priya Verma',
        email: 'priya@example.com',
        password: 'OldPassword123!',
        exam: 'neet',
      }),
    }),
  )
  const { token: oldToken } = (await reg.json()) as any
  expect(oldToken).toHaveLength(43)

  let sentCode = ''
  const origFetch = globalThis.fetch
  process.env.RESEND_API_KEY = 're_test_key'
  globalThis.fetch = (async (url, init) => {
    if (String(url).includes('api.resend.com')) {
      const payload = JSON.parse(String(init?.body))
      sentCode = payload.text.match(/\b(\d{6})\b/)?.[1] || ''
      return Response.json({ id: 'email_123' })
    }
    return origFetch(url, init)
  }) as typeof fetch

  try {
    const forgot = await server.fetch(
      new Request('http://localhost/api/student/forgot-password', {
        method: 'POST',
        headers: mobHeaders,
        body: JSON.stringify({ identifier: 'priya@example.com' }),
      }),
    )
    expect(forgot.status).toBe(200)
    expect(sentCode).toMatch(/^\d{6}$/)

    // Wrong code returns 401
    const wrong = await server.fetch(
      new Request('http://localhost/api/student/reset-password', {
        method: 'POST',
        headers: mobHeaders,
        body: JSON.stringify({
          identifier: 'priya@example.com',
          code: sentCode === '000000' ? '111111' : '000000',
          newPassword: 'NewPassword456!',
        }),
      }),
    )
    expect(wrong.status).toBe(401)

    // Valid code resets password
    const reset = await server.fetch(
      new Request('http://localhost/api/student/reset-password', {
        method: 'POST',
        headers: mobHeaders,
        body: JSON.stringify({
          identifier: 'priya@example.com',
          code: sentCode,
          newPassword: 'NewPassword456!',
        }),
      }),
    )
    expect(reset.status).toBe(200)

    // Replay must fail 400
    const replay = await server.fetch(
      new Request('http://localhost/api/student/reset-password', {
        method: 'POST',
        headers: mobHeaders,
        body: JSON.stringify({
          identifier: 'priya@example.com',
          code: sentCode,
          newPassword: 'AnotherPassword789!',
        }),
      }),
    )
    expect(replay.status).toBe(400)

    // Old session revoked
    const syncOld = await server.fetch(
      new Request('http://localhost/api/student/sync', {
        method: 'POST',
        headers: { ...mobHeaders, authorization: 'Bearer ' + oldToken },
        body: JSON.stringify({}),
      }),
    )
    expect(syncOld.status).toBe(401)

    // Old password fails, new password succeeds
    const oldLogin = await server.fetch(
      new Request('http://localhost/api/student/login', {
        method: 'POST',
        headers: mobHeaders,
        body: JSON.stringify({ identifier: 'priya@example.com', password: 'OldPassword123!' }),
      }),
    )
    expect(oldLogin.status).toBe(401)

    const newLogin = await server.fetch(
      new Request('http://localhost/api/student/login', {
        method: 'POST',
        headers: mobHeaders,
        body: JSON.stringify({ identifier: 'priya@example.com', password: 'NewPassword456!' }),
      }),
    )
    expect(newLogin.status).toBe(200)
  } finally {
    globalThis.fetch = origFetch
    delete process.env.RESEND_API_KEY
  }
})

test('Google Sign-In works for students and enforces strict allowlist Google-only for PaperAdmin', async () => {
  const clientId = '12345-test.apps.googleusercontent.com'
  process.env.GOOGLE_AUTH_CLIENT_ID = clientId
  process.env.ADMIN_GOOGLE_EMAILS = 'owner@paperone.app'
  const origFetch = globalThis.fetch
  const fakeToken = 'x'.repeat(60)
  const fakePayload: Record<string, Record<string, unknown>> = {
    'valid-student': {
      iss: 'https://accounts.google.com',
      aud: clientId,
      exp: String(Math.floor(Date.now() / 1000) + 3600),
      email_verified: 'true',
      email: 'student.gmail@gmail.com',
      sub: 'gsub-student-1',
      name: 'Rohit Kumar',
    },
    'valid-admin': {
      iss: 'accounts.google.com',
      aud: clientId,
      exp: String(Math.floor(Date.now() / 1000) + 3600),
      email_verified: 'true',
      email: 'owner@paperone.app',
      sub: 'gsub-admin-1',
      name: 'PaperOne Owner',
    },
    'bad-aud': {
      iss: 'https://accounts.google.com',
      aud: 'evil-client.apps.googleusercontent.com',
      exp: String(Math.floor(Date.now() / 1000) + 3600),
      email_verified: 'true',
      email: 'owner@paperone.app',
      sub: 'gsub-evil',
      name: 'Evil',
    },
  }
  globalThis.fetch = (async (url, init) => {
    const s = String(url)
    if (s.includes('oauth2.googleapis.com/tokeninfo')) {
      const tok = new URL(s).searchParams.get('id_token') || ''
      const key = tok.startsWith(fakeToken) ? tok.slice(fakeToken.length) : ''
      if (fakePayload[key]) return Response.json(fakePayload[key])
      return new Response('invalid', { status: 400 })
    }
    return origFetch(url, init)
  }) as typeof fetch

  try {
    // Student Google login creates account
    const gStudent = await server.fetch(
      new Request('http://localhost/api/student/google', {
        method: 'POST',
        headers: mobHeaders,
        body: JSON.stringify({ idToken: fakeToken + 'valid-student', exam: 'ssc' }),
      }),
    )
    expect(gStudent.status).toBe(200)
    const gsData = (await gStudent.json()) as any
    expect(gsData.user.email).toBe('student.gmail@gmail.com')

    // Wrong audience rejected
    const gBadAud = await server.fetch(
      new Request('http://localhost/api/student/google', {
        method: 'POST',
        headers: mobHeaders,
        body: JSON.stringify({ idToken: fakeToken + 'bad-aud' }),
      }),
    )
    expect(gBadAud.status).toBe(401)

    // Admin auth config reports googleOnly === true, pinEnabled === false
    const acfg = await (await server.fetch(new Request('http://localhost/api/admin/auth-config'))).json() as any
    expect(acfg).toEqual({
      googleEnabled: true,
      googleClientId: clientId,
      googleOnly: true,
      pinEnabled: false,
    })

    // PIN is rejected when Google-only is active!
    const pinBlocked = await server.fetch(
      new Request('http://localhost/api/admin/check', {
        method: 'POST',
        headers: { 'x-admin-pin': process.env.ADMIN_PIN! },
      }),
    )
    expect(pinBlocked.status).toBe(401)

    // Non-allowlisted Gmail rejected with 403
    const nonAdmin = await server.fetch(
      new Request('http://localhost/api/admin/google-login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ idToken: fakeToken + 'valid-student' }),
      }),
    )
    expect(nonAdmin.status).toBe(403)

    // Allowlisted Gmail succeeds and bearer session authorizes admin API
    const adminLogin = await server.fetch(
      new Request('http://localhost/api/admin/google-login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ idToken: fakeToken + 'valid-admin' }),
      }),
    )
    expect(adminLogin.status).toBe(200)
    const adminData = (await adminLogin.json()) as any
    expect(adminData.role).toBe('Super Admin')
    expect(adminData.token).toHaveLength(43)

    const check = await server.fetch(
      new Request('http://localhost/api/admin/check', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + adminData.token },
      }),
    )
    expect(check.status).toBe(200)
    expect((await check.json() as any).email).toBe('owner@paperone.app')

    // Logout revokes bearer session
    await server.fetch(
      new Request('http://localhost/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + adminData.token },
      }),
    )
    const afterLogout = await server.fetch(
      new Request('http://localhost/api/admin/check', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + adminData.token },
      }),
    )
    expect(afterLogout.status).toBe(401)

    // Also confirm SMS OTP table stays clean & no plaintext code stored
    const resetRows = (await db.query('SELECT digest FROM password_resets').all()) as any[]
    expect(resetRows.every((r) => /^[a-f0-9]{64}$/.test(r.digest))).toBe(true)
  } finally {
    globalThis.fetch = origFetch
    delete process.env.GOOGLE_AUTH_CLIENT_ID
    delete process.env.ADMIN_GOOGLE_EMAILS
  }
})
