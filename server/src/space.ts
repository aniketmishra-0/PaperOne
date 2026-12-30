// Load only PaperOne's settings on a reused Space. Never inherit other apps' credentials.
const encoded = process.env.PAPERONE_CONFIG;
if (!encoded) throw Error('PaperOne Space configuration missing');
const settings = JSON.parse(encoded) as Record<string, string>;
for (const key of Object.keys(process.env)) {
  if (/^(GOOGLE_|TURSO_|RAZORPAY_|OPENROUTER_|PAPERONE_|ONEAI_|ADMIN_PIN$|FACULTY_PIN$|REVIEWER_PIN$|BACKUP_KEY$)/.test(key)) {
    delete process.env[key];
  }
}
for (const key of ['ADMIN_PIN','PAPERONE_REDIS_URL','FACULTY_PIN','REVIEWER_PIN','BACKUP_KEY','TURSO_DATABASE_URL','TURSO_AUTH_TOKEN',
  'PAPERONE_STORAGE_PENDING','OPENROUTER_API_KEY','OPENROUTER_MODEL','OPENROUTER_VISION_MODEL','OPENROUTER_VERIFY_MODEL','ONEAI_WORKER_TOKEN','ONEAI_MATH_ENGINE','GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET','GOOGLE_REFRESH_TOKEN','GOOGLE_DRIVE_FOLDER_ID',
  'GOOGLE_SECOND_REFRESH_TOKEN','GOOGLE_SECOND_FOLDER_ID']) {
  if (typeof settings[key] === 'string') process.env[key] = settings[key];
}
process.env.PAPERONE_CLOUD = '1';
export default (await import('./index')).default;
