import './testSetup'
import { test, expect } from 'bun:test'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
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
  process.env.AUTH_EMAIL_FROM = 'account@paperone.test'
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
    delete process.env.AUTH_EMAIL_FROM
    delete process.env.RESEND_API_KEY
  }
})

test('Google Sign-In works for students and enforces strict allowlist Google-only for PaperAdmin', async () => {
  const clientId = '12345-test.apps.googleusercontent.com'
  process.env.GOOGLE_AUTH_CLIENT_ID = clientId
  process.env.ADMIN_GOOGLE_EMAILS = 'owner@paperone.app'
  const origFetch = globalThis.fetch
  const keys = await generateKeyPair('RS256')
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
      email: 'owner@paperone.app', hd: 'paperone.app',
      sub: 'gsub-admin-1',
      name: 'PaperOne Owner',
    },
    'bad-aud': {
      iss: 'https://accounts.google.com',
      aud: 'evil-client.apps.googleusercontent.com',
      exp: String(Math.floor(Date.now() / 1000) + 3600),
      email_verified: 'true',
      email: 'owner@paperone.app', hd: 'paperone.app',
      sub: 'gsub-evil',
      name: 'Evil',
    },
  }
  const jwk = { ...await exportJWK(keys.publicKey), kid:'fixture', alg:'RS256' }
  async function signed(key: string) {
    const payload = fakePayload[key]
    return new SignJWT({...payload, exp:Number(payload.exp)})
      .setProtectedHeader({alg:'RS256', kid:'fixture'}).sign(keys.privateKey)
  }
  globalThis.fetch = (async (url, init) => {
    if (String(url) === 'https://www.googleapis.com/oauth2/v3/certs')
      return Response.json({keys:[jwk]})
    return origFetch(url, init)
  }) as typeof fetch

  try {
    // Student Google login creates account
    const gStudent = await server.fetch(
      new Request('http://localhost/api/student/google', {
        method: 'POST',
        headers: mobHeaders,
        body: JSON.stringify({ idToken: await signed('valid-student'), exam: 'ssc' }),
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
        body: JSON.stringify({ idToken: await signed('bad-aud') }),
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
        body: JSON.stringify({ idToken: await signed('valid-student') }),
      }),
    )
    expect(nonAdmin.status).toBe(403)

    // Allowlisted Gmail succeeds and bearer session authorizes admin API
    const adminLogin = await server.fetch(
      new Request('http://localhost/api/admin/google-login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ idToken: await signed('valid-admin') }),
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

async function studentCall(path:string, body: Record<string,unknown>, token?:string){
  return server.fetch(new Request('http://localhost/api/student/'+path,{
    method:'POST', headers:{...mobHeaders,...(token?{authorization:'Bearer '+token}:{})},
    body:JSON.stringify(body),
  }))
}

test('Backup code is password protected, replaceable, single-use and revokes mobile and web access',async()=>{
  const email='recovery@example.test', password=crypto.randomUUID()
  const reg=await studentCall('register',{email,password,name:'Test Student'})
  const {token}=await reg.json() as {token:string}
  const other=await studentCall('login',{email,password})
  const second=(await other.json() as {token:string}).token
  expect((await studentCall('logout-others',{},token)).status).toBe(200)
  expect((await studentCall('sync',{},second)).status).toBe(401)
  expect((await studentCall('sync',{},token)).status).toBe(200)
  expect((await studentCall('backup-code',{password})).status).toBe(401)
  expect((await studentCall('backup-code',{password:'old password'},token)).status).toBe(403)
  async function issue(){
    const response=await studentCall('backup-code',{password},token)
    expect(response.status).toBe(200)
    const data=await response.json() as {code:string}
    expect(data.code).toMatch(/^([0-9a-f]{4}-){7}[0-9a-f]{4}$/)
    return data.code
  }
  const first=await issue(), code=await issue()
  const stored=await db.query("SELECT * FROM password_resets WHERE channel='backup'").all()
  expect(JSON.stringify(stored)).not.toContain(code.replaceAll('-',''))
  const newPassword=crypto.randomUUID()
  const reset=(value:string)=>studentCall('reset-password',{identifier:email,newPassword,code:value})
  expect((await reset(first)).status).toBe(401)
  expect((await reset(code.toUpperCase())).status).toBe(200)
  expect((await reset(code)).status).toBe(400)
  expect((await studentCall('sync',{},token)).status).toBe(401)
  expect((await studentCall('login',{email,password:newPassword})).status).toBe(200)
})

test('Free mode keeps SMS disabled even when provider keys are present', async()=>{
  const {publicStudentAuthConfig,normalizeEmail}=await import('./src/authConfig')
  process.env.FAST2SMS_API_KEY='test-no-network'
  try {
    expect(publicStudentAuthConfig()).toMatchObject({smsReset:false,phoneOtp:false,backupRecovery:true})
    expect((await studentCall('otp/send',{phone:'9876543210'})).status).toBe(503)
    expect((await studentCall('otp/verify',{phone:'9876543210',code:'111111'})).status).toBe(503)
    expect(normalizePhone('invalid9876543210')).toBe('')
    expect(normalizeEmail('919876543210@phone.paperone.local')).toBe('')
    expect((await studentCall('register',{name:'Test User',email:'test@example.org',phone:'bad',password:crypto.randomUUID()})).status).toBe(400)
  } finally { delete process.env.FAST2SMS_API_KEY }
})

test('Brevo reset requires a sender, enforces resend cooldown and rejects a reused code',async()=>{
  const email='brevo@paperone.test', password=crypto.randomUUID()
  const original=globalThis.fetch
  process.env.BREVO_API_KEY='test'
  let sent='', sends=0
  const {publicStudentAuthConfig}=await import('./src/authConfig')
  try {
    expect(publicStudentAuthConfig().emailReset).toBe(false)
    process.env.AUTH_EMAIL_FROM='login@paperone.test'
    expect(publicStudentAuthConfig().emailReset).toBe(true)
    expect((await studentCall('register',{email,password,name:'Student'})).status).toBe(200)
    globalThis.fetch=(async (url,options)=>{
      expect(String(url)).toBe('https://api.brevo.com/v3/smtp/email')
      const body=JSON.parse(String(options?.body))
      expect(body.to[0].email).toBe(email)
      sent=body.textContent.match(/\b\d{6}\b/)[0]
      sends++
      return Response.json({messageId:'fixture'})
    }) as typeof fetch
    expect((await studentCall('forgot-password',{email})).status).toBe(200)
    expect((await studentCall('forgot-password',{email})).status).toBe(429)
    expect(sends).toBe(1)
    const redeem=()=>studentCall('reset-password',{email,code:sent,newPassword:crypto.randomUUID()})
    const results=await Promise.all([redeem(),redeem()])
    expect(results.map(r=>r.status).sort()).toEqual([200,400])
  }finally{
    globalThis.fetch=original
    delete process.env.BREVO_API_KEY
    delete process.env.AUTH_EMAIL_FROM
  }
})

test('An in-flight password login cannot create a session after a reset', async () => {
  const email = 'during-reset@example.test'
  const password = crypto.randomUUID()
  const reg = await studentCall('register', { email, password, name: 'Test Student' })
  const { token } = await reg.json() as {token: string}
  const recovery = await studentCall('backup-code', { password }, token)
  const { code } = await recovery.json() as {code: string}
  const verify = Bun.password.verify
  let resetStatus = 0
  try {
    Bun.password.verify = async (...args) => {
      const valid = await verify(...args)
      const reset = await studentCall('reset-password', {email, code, newPassword: crypto.randomUUID()})
      resetStatus = reset.status
      return valid
    }
    const login = await studentCall('login', {email, password})
    expect(resetStatus).toBe(200)
    expect(login.status).toBe(401)
    expect((await studentCall('sync', {}, token)).status).toBe(401)
  } finally {
    Bun.password.verify = verify
  }
})
