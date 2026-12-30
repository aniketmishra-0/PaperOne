// Bun caches the server module across suites. Initialize its isolated DB and credentials once.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const tmp = mkdtempSync(join(tmpdir(), 'paperone-suite-'))
for (const key of Object.keys(process.env)) {
  if (/^(GOOGLE_|TURSO_|PAPERONE_|SPACE_ID|ADMIN_|REVIEWER_|FACULTY_|MSG91_|TWILIO_|FAST2SMS_|AUTH_|RESEND_|BREVO_|OPENROUTER_|RAZORPAY_)/.test(key))
    delete process.env[key]
}
Object.assign(process.env, {
  DB_PATH: join(tmp, 'qa.sqlite'), ADMIN_PIN: crypto.randomUUID(), OPENROUTER_API_KEY: 'mock',
  RAZORPAY_KEY_ID: 'rzp_test_localtests', RAZORPAY_KEY_SECRET: crypto.randomUUID(),
  RAZORPAY_WEBHOOK_SECRET: crypto.randomUUID(),
})
process.once('exit', () => rmSync(tmp, { recursive: true, force: true }))
