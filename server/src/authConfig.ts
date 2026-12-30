import { createRemoteJWKSet, jwtVerify, customFetch } from 'jose'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { db } from './database'

await db.exec(`
  CREATE TABLE IF NOT EXISTS admin_sessions (
    digest TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    role TEXT NOT NULL,
    name TEXT NOT NULL,
    expires INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS admin_sessions_expiry ON admin_sessions(expires);
`)

export type AdminRole = 'Super Admin' | 'Faculty' | 'Reviewer'

export const sha256Hex = (value: string) => createHash('sha256').update(value).digest('hex')

export function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  try {
    return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))
  } catch {
    return false
  }
}

export function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const email = raw.trim().toLowerCase()
  if (email.endsWith('@phone.paperone.local') || email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) return ''
  return email
}

/**
 * Normalizes Indian 10-digit numbers (to +91XXXXXXXXXX) and international E.164 phone numbers.
 * Returns empty string if input is not a valid 7-15 digit phone number.
 */
export function normalizePhone(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const cleaned = raw.trim().replace(/[\s\-().]/g, '')
  if (/^\+91[6-9]\d{9}$/.test(cleaned)) return cleaned
  if (cleaned.startsWith('+91')) return ''
  if (/^\+[1-9]\d{6,14}$/.test(cleaned)) return cleaned
  const india = /^(?:0|91)?([6-9]\d{9})$/.exec(cleaned)
  if (india) return '+91' + india[1]
  return ''
}

function splitList(raw: string | undefined): string[] {
  return (raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function emailList(raw: string | undefined): string[] {
  return splitList(raw)
    .map((e) => normalizeEmail(e))
    .filter(Boolean)
}

export function googleWebClientId(): string {
  return (process.env.GOOGLE_AUTH_CLIENT_ID || process.env.GOOGLE_OAUTH_WEB_CLIENT_ID || '').trim()
}

export function allowedGoogleClientIds(): Set<string> {
  const ids = [
    ...splitList(googleWebClientId()),
    ...splitList(process.env.GOOGLE_IOS_CLIENT_ID),
    ...splitList(process.env.GOOGLE_ANDROID_CLIENT_ID),
  ].filter(Boolean)
  return new Set(ids)
}

export function adminGoogleAllowlist(): {
  superAdmins: Set<string>
  faculty: Set<string>
  reviewers: Set<string>
} {
  return {
    superAdmins: new Set(emailList(process.env.ADMIN_GOOGLE_EMAILS)),
    faculty: new Set(emailList(process.env.FACULTY_GOOGLE_EMAILS)),
    reviewers: new Set(emailList(process.env.REVIEWER_GOOGLE_EMAILS)),
  }
}

export function resolveAdminGoogleRole(email: string): AdminRole | null {
  const normalized = normalizeEmail(email)
  if (!normalized) return null
  const list = adminGoogleAllowlist()
  if (list.superAdmins.has(normalized)) return 'Super Admin'
  if (list.faculty.has(normalized)) return 'Faculty'
  if (list.reviewers.has(normalized)) return 'Reviewer'
  return null
}

export function smsProviderName(): 'msg91' | 'fast2sms' | 'twilio' | null {
  if (process.env.AUTH_SMS_ENABLED !== '1') return null
  if (process.env.MSG91_AUTH_KEY?.trim() && process.env.MSG91_TEMPLATE_ID?.trim()) return 'msg91'
  if (process.env.FAST2SMS_API_KEY?.trim()) return 'fast2sms'
  if (
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
    process.env.TWILIO_AUTH_TOKEN?.trim() &&
    process.env.TWILIO_FROM?.trim()
  )
    return 'twilio'
  return null
}

export function emailProviderName(): 'resend' | 'brevo' | null {
  if (!normalizeEmail(process.env.AUTH_EMAIL_FROM)) return null
  if (process.env.RESEND_API_KEY?.trim()) return 'resend'
  if (process.env.BREVO_API_KEY?.trim()) return 'brevo'
  return null
}

export function publicStudentAuthConfig() {
  const webId = googleWebClientId()
  const iosId = (process.env.GOOGLE_IOS_CLIENT_ID || '').trim()
  return {
    phonePassword: true,
    backupRecovery: true,
    phoneOtp: smsProviderName() !== null,
    google: Boolean(webId),
    googleClientId: webId || null,
    googleIosClientId: iosId || null,
    googleAndroid: Boolean(webId && process.env.GOOGLE_ANDROID_CLIENT_ID?.trim()),
    emailReset: emailProviderName() !== null,
    smsReset: smsProviderName() !== null,
  }
}

export function publicAdminAuthConfig() {
  const webId = googleWebClientId()
  const { superAdmins, faculty, reviewers } = adminGoogleAllowlist()
  const hasAllowlist = superAdmins.size > 0 || faculty.size > 0 || reviewers.size > 0
  const googleEnabled = Boolean(webId && hasAllowlist)
  const pinFallback = !googleEnabled || !superAdmins.size || process.env.ADMIN_ALLOW_PIN_FALLBACK === '1'
  return {
    googleEnabled,
    googleClientId: googleEnabled ? webId : null,
    googleOnly: googleEnabled && !pinFallback,
    pinEnabled: pinFallback,
  }
}

export type VerifiedGoogleIdentity = {
  sub: string
  email: string
  name: string
  picture?: string
}

// Cache Google's public signing keys. Never put a student's ID token in a query string.
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'), {
  timeoutDuration: 8000, [customFetch]: (url, init) => fetch(url, init),
})
export async function verifyGoogleIdToken(idToken: string, browserOnly = false): Promise<VerifiedGoogleIdentity> {
  const audience = browserOnly ? [googleWebClientId()].filter(Boolean) : [...allowedGoogleClientIds()]
  if (!googleWebClientId() || !audience.length || idToken.length > 8192) throw Error('Google sign-in unavailable.')
  const { payload } = await jwtVerify(idToken, googleKeys, {
    algorithms: ['RS256'], issuer: ['accounts.google.com', 'https://accounts.google.com'],
    audience, requiredClaims: ['exp', 'sub', 'email', 'email_verified'],
  }).catch(() => { throw Error('Could not verify Google sign-in. Please try again.') })
  const emailVerified = payload.email_verified === true || payload.email_verified === 'true'
  const email = normalizeEmail(payload.email)
  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : ''
  if (!emailVerified || !email || !sub) {
    throw new Error('Use a verified Google email address.')
  }
  // Third-party addresses without a Workspace claim require separate proof of ownership.
  if (!email.endsWith('@gmail.com') && !(typeof payload.hd === 'string' && payload.hd.trim()))
    throw Error('Use a Gmail or Google Workspace account, or sign in with a password.')
  const rawName = typeof payload.name === 'string' ? payload.name.trim() : email.split('@')[0]
  const name = rawName.replace(/[<>\x00-\x1f]/g, '').slice(0, 60) || 'Student'
  const picture = typeof payload.picture === 'string' && /^https:\/\//.test(payload.picture) ? payload.picture : undefined
  return { sub, email, name, picture }
}

const ADMIN_SESSION_MS = 7 * 86400 * 1000

export async function createAdminSession(identity: { email: string; name: string; role: AdminRole }) {
  const token = randomBytes(32).toString('base64url')
  const now = Date.now()
  await db.query('DELETE FROM admin_sessions WHERE expires<=?').run(now)
  await db
    .query('INSERT INTO admin_sessions (digest, email, role, name, expires, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(sha256Hex(token), identity.email, identity.role, identity.name, now + ADMIN_SESSION_MS, now)
  return token
}

export async function lookupAdminSession(token: string | undefined): Promise<{
  email: string
  role: AdminRole
  name: string
} | null> {
  if (!token || !/^[\w-]{43}$/.test(token)) return null
  const row = (await db
    .query('SELECT email, role, name FROM admin_sessions WHERE digest=? AND expires>?')
    .get(sha256Hex(token), Date.now())) as { email: string; role: AdminRole; name: string } | null
  if (!row) return null
  // Re-check allowlist in case an admin was revoked after signing in.
  if (!publicAdminAuthConfig().googleEnabled || resolveAdminGoogleRole(row.email) !== row.role) return null
  return row
}

export async function revokeAdminSession(token: string | undefined) {
  if (!token || !/^[\w-]{43}$/.test(token)) return
  await db.query('DELETE FROM admin_sessions WHERE digest=?').run(sha256Hex(token))
}

export async function sendResetEmail(opts: {
  to: string
  name: string
  code: string
}): Promise<{ sent: boolean; provider?: string }> {
  const provider = emailProviderName()
  if (!provider) return { sent: false }
  const fromEmail = (process.env.AUTH_EMAIL_FROM || 'noreply@paperone.app').trim()
  const subject = 'PaperOne password reset code'
  const text = `Hi ${opts.name},\n\nYour PaperOne password reset code is: ${opts.code}\n\nThis code expires in 15 minutes. If you did not request this, you can safely ignore this email.\n`
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
    <h2 style="margin:0 0 8px;">Reset your PaperOne password</h2>
    <p style="color:#4b5563;font-size:14px;">Hi ${opts.name.replace(/[<>&]/g, '')}, use this 6-digit verification code to set a new password:</p>
    <div style="font-size:28px;font-weight:800;letter-spacing:6px;padding:14px 20px;background:#f3f4f6;border-radius:10px;text-align:center;margin:18px 0;">${opts.code}</div>
    <p style="color:#6b7280;font-size:12px;">Expires in 15 minutes. If you didn’t request this, ignore this email.</p>
  </div>`

  if (provider === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: 'Bearer ' + process.env.RESEND_API_KEY!.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: fromEmail, to: [opts.to], subject, text, html }),
    })
    if (!res.ok) throw new Error('Could not send reset email via Resend.')
    return { sent: true, provider: 'resend' }
  }

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
    headers: {
      'api-key': process.env.BREVO_API_KEY!.trim(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender: { email: fromEmail, name: 'PaperOne' },
      to: [{ email: opts.to, name: opts.name }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  })
  if (!res.ok) throw new Error('Could not send reset email via Brevo.')
  return { sent: true, provider: 'brevo' }
}

export async function sendSmsOtp(opts: {
  phone: string
  code: string
}): Promise<{ sent: boolean; provider?: string }> {
  const provider = smsProviderName()
  if (!provider) return { sent: false }
  const digits = opts.phone.replace(/[^\d]/g, '')

  if (provider === 'msg91') {
    const res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        authkey: process.env.MSG91_AUTH_KEY!.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: process.env.MSG91_TEMPLATE_ID!.trim(),
        mobile: digits,
        otp: opts.code,
      }),
    })
    if (!res.ok || (await res.json() as {type?: string}).type !== 'success') throw new Error('Could not send OTP via MSG91.')
    return { sent: true, provider: 'msg91' }
  }

  if (provider === 'fast2sms') {
    const local10 = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        authorization: process.env.FAST2SMS_API_KEY!.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'otp',
        variables_values: opts.code,
        numbers: local10,
      }),
    })
    if (!res.ok || (await res.json() as {return?: boolean}).return !== true) throw new Error('Could not send OTP via Fast2SMS.')
    return { sent: true, provider: 'fast2sms' }
  }

  const sid = process.env.TWILIO_ACCOUNT_SID!.trim()
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN!.trim()}`).toString('base64')
  const form = new URLSearchParams({
    From: process.env.TWILIO_FROM!.trim(),
    To: opts.phone,
    Body: `Your PaperOne verification code is ${opts.code}. Valid for 10 minutes.`,
  })
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: 'Basic ' + auth,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  })
  if (!res.ok) throw new Error('Could not send OTP via Twilio.')
  return { sent: true, provider: 'twilio' }
}
