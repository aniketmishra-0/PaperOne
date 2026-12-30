// Load only PaperOne's settings on a reused Space. Never inherit other apps' credentials.
const encoded = process.env.PAPERONE_CONFIG;
if (!encoded) throw Error('PaperOne Space configuration missing');
const settings = JSON.parse(encoded) as Record<string, string>;
for (const key of Object.keys(process.env)) {
  if (/^(GOOGLE_|TURSO_|RAZORPAY_|OPENROUTER_|PAPERONE_|ONEAI_|ADMIN_|FACULTY_|REVIEWER_|BACKUP_KEY$|RESEND_|BREVO_|AUTH_|MSG91_|FAST2SMS_|TWILIO_)/.test(key)) {
    delete process.env[key];
  }
}
for (const key of ['ADMIN_PIN','ADMIN_GOOGLE_EMAILS','ADMIN_ALLOW_PIN_FALLBACK','PAPERONE_REDIS_URL','FACULTY_PIN','FACULTY_GOOGLE_EMAILS','REVIEWER_PIN','REVIEWER_GOOGLE_EMAILS','BACKUP_KEY','TURSO_DATABASE_URL','TURSO_AUTH_TOKEN',
  'PAPERONE_STORAGE_PENDING','OPENROUTER_API_KEY','OPENROUTER_MODEL','OPENROUTER_VISION_MODEL','OPENROUTER_VERIFY_MODEL','ONEAI_WORKER_TOKEN','ONEAI_MATH_ENGINE',
  'GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','GOOGLE_REFRESH_TOKEN','GOOGLE_DRIVE_FOLDER_ID','GOOGLE_SECOND_REFRESH_TOKEN','GOOGLE_SECOND_FOLDER_ID',
  'GOOGLE_AUTH_CLIENT_ID','GOOGLE_OAUTH_WEB_CLIENT_ID','GOOGLE_IOS_CLIENT_ID','GOOGLE_ANDROID_CLIENT_ID',
  'RESEND_API_KEY','BREVO_API_KEY','AUTH_EMAIL_FROM','MSG91_AUTH_KEY','MSG91_TEMPLATE_ID','FAST2SMS_API_KEY','TWILIO_ACCOUNT_SID','TWILIO_AUTH_TOKEN','TWILIO_FROM']) {
  if (typeof settings[key] === 'string') process.env[key] = settings[key];
}
process.env.PAPERONE_CLOUD = '1';
export default (await import('./index')).default;
