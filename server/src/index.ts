import { readScans, ScanBusy } from './scanText';
import { approveQuestion, reviewProblem } from './questionReview';
import students, { adminPassRoutes, getStudentIdFromCookie, getStudentPass, hasStudentSession } from './students';
import { getOneAiUsed, incrementOneAiUsed } from './aiQuota';
import { layoutRoutes, studentLayout } from './layout';
import { cloud, storagePending } from './database';
import { scheduleBackups } from './backup';
import payments from './payments';
import { adminPin } from './studyAccess';
import { materialRoutes } from './materials';
import { readFile, storeFile } from './storage';
import boards from './standings';
import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import { exceedsLimit, htmlResponse, latency, requestAI, trace } from './operations';
import { basename, join, resolve, sep } from 'node:path';
import {
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_POLICY,
  db,
  getKv,
  getTaxonomy,
  setKv,
} from './db';

const app = new Hono();
const publicDir = join(import.meta.dir, '..', 'public');
const ALLOWED_CATS = new Set(['live', 'full', 'sectional', 'pyq']);
const ADMIN_PIN = adminPin();
if (cloud) {
  for (const model of [process.env.OPENROUTER_MODEL, process.env.OPENROUTER_VISION_MODEL, process.env.OPENROUTER_VERIFY_MODEL]) {
    if (model && model !== 'openrouter/free' && !model.endsWith(':free')) throw Error('Use a free OneAI model.');
  }
  if (!storagePending) scheduleBackups();
}

function slugifyId(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

function studioRole(c: Context) {
  const pin = c.req.header('x-admin-pin')?.trim();
  if (!pin || pin === '2027') return null;
  if (pin === ADMIN_PIN) return 'Super Admin';
  if (pin === process.env.FACULTY_PIN?.trim()) return 'Faculty';
  if (pin === process.env.REVIEWER_PIN?.trim()) return 'Reviewer';
  return null;
}

function isAuthorizedAdmin(c: Context): boolean {
  const role = studioRole(c);
  if (role === 'Super Admin') return true;
  if (role === 'Reviewer') return c.req.method === 'GET' && c.req.path === '/api/flags';
  if (role !== 'Faculty') return false;
  if (c.req.method === 'GET') return c.req.path === '/api/materials';
  return c.req.method === 'POST' && c.req.path === '/api/materials';
}

app.use('*', trace);
app.route('/api/student', students);
app.use('/api/*', cors());
app.use('/api/*', async (c, next) => {
  const invalidPin = c.req.header('x-admin-pin') && !studioRole(c);
  if ((invalidPin && exceedsLimit(c, 'pin', 15)) ||
      (c.req.path.startsWith('/api/ai/') && exceedsLimit(c, 'ai', 60))) {
    return c.json({error:'Please retry in a minute.'}, 429);
  }
  await next();
});
app.get('/api/admin/latency', c => isAuthorizedAdmin(c) ? c.json(latency()) : c.body(null,401));
if (storagePending) {
  app.use('*', async (c,next) => {
    const path=c.req.path;
    if (path==='/api/upload' || path.startsWith('/uploads/') ||
        (/^\/api\/materials(?:\/|$)/.test(path) && !path.startsWith('/api/materials/purchases') &&
          (c.req.method!=='GET' || path.endsWith('/file')))) {
      return c.json({error:'Google Drive setup pending. Uploads and PDF downloads are temporarily disabled.'},503);
    }
    await next();
  });
}
app.route('/api/admin/layout',layoutRoutes(isAuthorizedAdmin));
app.route('/api/admin/pass',adminPassRoutes(isAuthorizedAdmin));
app.get('/api/layout',async c=>{ c.header('Cache-Control','no-store'); return c.json(await studentLayout()); });
app.route('/',boards);
app.route('/api/payments',payments);
app.route('/api/materials',materialRoutes(isAuthorizedAdmin));
app.post('/api/admin/scan-text', async c => {
  if (!isAuthorizedAdmin(c)) return c.json({error:'Admin access required.'},401);
  const body = await parseJsonObject(c);
  const question = body?.question ?? '', solution = body?.solution ?? '', count = Number(body?.count);
  if (!Number.isInteger(count) || count < 2 || count > 6 || (!question && !solution) ||
      typeof question !== 'string' || typeof solution !== 'string' ||
      [question,solution].some(s=>s && (s.length>5600000 || !/^data:image\/(png|gif|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(s)))) {
    return c.json({error:'Expected local question or solution scans.'},400);
  }
  try { return c.json(await readScans(question,solution,count)); }
  catch (e) {
    if (e instanceof ScanBusy) {
      if (e.seconds) c.header('Retry-After', String(e.seconds));
      return c.json({error:e.seconds?'OneAI is busy.':'OneAI daily scan limit reached.',retrySeconds:e.seconds},429);
    }
    return c.json({error:'Scan reading unavailable. Original images retained.'},503);
  }
});

app.post('/api/admin/check', c => studioRole(c) ? c.json({ok:true,role:studioRole(c)}) : c.json({error:'Invalid PIN'},401));

app.onError((err, c) => {
  console.error('[PaperOne API Error]', cloud ? err.name : err);
  return c.json({ error: 'Internal server error' }, 500);
});

async function parseJsonObject(c: Context): Promise<Record<string, unknown> | null> {
  try {
    const body = await c.req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

function safeParsePayload(raw: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// ---------- HEALTH & BOOTSTRAP ----------
app.get('/api/health', (c) =>
  c.json({ ok: true, cloud, storagePending, runtime: 'bun', framework: 'hono', timestamp: new Date().toISOString() }),
);

app.get('/api/cohorts', async (c) => {
  const taxonomy = await getTaxonomy();
  return c.json({
    cohorts: taxonomy.map((t) => ({
      id: t.id,
      short: t.short,
      name: t.name,
      subtitle: t.subtitle,
      daysLeft: t.daysLeft,
      learners: t.learners,
    })),
    taxonomy,
  });
});

// ---------- DYNAMIC EXAM TAXONOMY (Admin extensible: SSC, Railway, Banking...) ----------
app.get('/api/taxonomy', async (c) => c.json({ taxonomy: await getTaxonomy() }));

app.post('/api/taxonomy', async (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);

  const id = slugifyId(String(body.id || body.short || body.name || ''));
  if (!id) return c.json({ error: 'Valid exam id/name is required' }, 400);
  const short = String(body.short || id.toUpperCase()).trim().slice(0, 16);
  const name = String(body.name || short).trim().slice(0, 60);
  const subtitle = String(body.subtitle || 'Competitive Exam').trim().slice(0, 80);
  const daysLeft = Math.min(999, Math.max(1, Number(body.daysLeft) || 90));
  const learners = String(body.learners || 'New').trim().slice(0, 20);
  const subExams = Array.isArray(body.subExams)
    ? body.subExams.map((x) => String(x).trim()).filter(Boolean).slice(0, 20)
    : String(body.subExams || '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 20);
  const stages = Array.isArray(body.stages)
    ? body.stages.map((x) => String(x).trim()).filter(Boolean).slice(0, 12)
    : String(body.stages || '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 12);
  const sortOrder = Math.min(999, Math.max(1, Number(body.sortOrder) || 50));

  await db.query(
    `INSERT INTO exam_taxonomy (id, short, name, subtitle, days_left, learners, sub_exams, stages, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       short = excluded.short,
       name = excluded.name,
       subtitle = excluded.subtitle,
       days_left = excluded.days_left,
       learners = excluded.learners,
       sub_exams = excluded.sub_exams,
       stages = excluded.stages,
       sort_order = excluded.sort_order`,
  ).run(id, short, name, subtitle, daysLeft, learners, JSON.stringify(subExams), JSON.stringify(stages), sortOrder);

  return c.json({ ok: true, taxonomy: await getTaxonomy() }, 201);
});

app.delete('/api/taxonomy/:id', async (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const id = slugifyId(c.req.param('id'));
  const result = await db.query('DELETE FROM exam_taxonomy WHERE id = ?').run(id);
  if (result.changes === 0) return c.json({ error: 'Exam family not found' }, 404);
  return c.json({ ok: true, deleted: id, taxonomy: await getTaxonomy() });
});

app.get('/api/bootstrap', async (c) => {
  const [taxonomy, testRows, announcement, policy, presentation] = await Promise.all([
    getTaxonomy(),
    db.query('SELECT payload FROM published_tests ORDER BY created_at DESC').all(),
    getKv<string>('announcement', DEFAULT_ANNOUNCEMENT),
    getKv('policy', DEFAULT_POLICY),
    studentLayout(),
  ]);
  const tests = testRows.map(r => safeParsePayload(String(r.payload))).filter(Boolean);
  const cohorts = taxonomy.map((t) => ({
    id: t.id,
    short: t.short,
    name: t.name,
    subtitle: t.subtitle,
    daysLeft: t.daysLeft,
    learners: t.learners,
  }));
  if(c.req.query('view')==='catalog'){
    const listings=tests.flatMap(test=>{
      if(!test)return [];
      const {
        id,title,description,cat,exam,examId,mins,durationMinutes,tag,unlockAt,isPro,
        seriesTitle,categorySection,template,mode,language,syllabus,displayOrder,optionalSections
      }=test;
      const questions=Array.isArray(test.questions)?test.questions:Array.isArray(test.qs)?test.qs:[];
      const topics=[...new Set(questions.flatMap(q=>[q?.subject||q?.subj,q?.chapter])
        .filter(v=>typeof v==='string'&&v.length>0))];
      const counts=new Map<string,number>();
      for(const q of questions){
        const name=String(q?.subject||q?.subj||'General');
        counts.set(name,(counts.get(name)||0)+1);
      }
      return [{id,title,description,cat,exam,examId,mins,durationMinutes,tag,unlockAt,isPro,topics,
        seriesTitle,categorySection,template,mode,language,syllabus,
        displayOrder:typeof displayOrder==='number'?displayOrder:Number(displayOrder)||0,
        optionalSections:Array.isArray(optionalSections)?optionalSections:[],
        marks:test.totalMarks??test.marks,diff:test.difficulty??test.level,
        subjectCounts:Object.fromEntries(counts),questionCount:questions.length}];
    });
    return c.json({taxonomy,announcement,tests:listings,presentation});
  }
  return c.json({ cohorts, taxonomy, announcement, policy, tests, presentation });
});

// ---------- IMAGE UPLOAD (for question diagrams & option photos) ----------
app.post('/api/upload', async (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const body = await parseJsonObject(c);
  if (!body || typeof body.dataUrl !== 'string') {
    return c.json({ error: 'Expected JSON { dataUrl, filename? }' }, 400);
  }
  const match = body.dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return c.json({ error: 'Only PNG/JPEG/WEBP/GIF base64 images are allowed' }, 400);
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length > 4 * 1024 * 1024) {
    return c.json({ error: 'Image too large (max 4 MB)' }, 413);
  }
  const safeName = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  await storeFile(safeName, 'image/'+(ext==='jpg'?'jpeg':ext), bytes, [body.purpose==='website'?'Website Images':'Question Images']);
  return c.json({ ok: true, filename: safeName, url: `/uploads/${safeName}` }, 201);
});

app.get('/uploads/:name', async (c) => {
  const safe = basename(c.req.param('name'));
  if (!/^img-[A-Za-z0-9._-]+$/.test(safe)) return c.text('Not found', 404);
  const ext = safe.split('.').pop();
  if (!ext || !['jpg','png','gif','webp'].includes(ext)) return c.notFound();
  const file = await readFile(safe);
  if (!file) return c.text('Not found', 404);
  return new Response(file, {
    headers: { 'Content-Type':'image/'+(ext==='jpg'?'jpeg':ext), 'X-Content-Type-Options':'nosniff', 'cache-control': 'public, max-age=31536000, immutable' },
  });
});

// ---------- PUBLISHED TESTS (synced PaperAdmin → Student App) ----------
app.get('/api/tests', async (c) => {
  const exam = c.req.query('exam')?.toLowerCase().trim();
  const subExam = c.req.query('subExam')?.trim();
  const tier = c.req.query('tier')?.trim();
  const clauses: string[] = [];
  const params: string[] = [];
  if (exam) {
    clauses.push('LOWER(exam) = ?');
    params.push(exam);
  }
  if (subExam) {
    clauses.push('LOWER(sub_exam) = ?');
    params.push(subExam.toLowerCase());
  }
  if (tier) {
    clauses.push('LOWER(tier) = ?');
    params.push(tier.toLowerCase());
  }
  const limit = c.req.query('limit');
  const offset = c.req.query('offset') ?? '0';
  if ((limit !== undefined && (!/^[1-9]\d*$/.test(limit) || Number(limit) > 100)) ||
      !/^\d{1,9}$/.test(offset)) return c.json({error:'Invalid page'},400);
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await db
    .query(`SELECT payload FROM published_tests ${where} ORDER BY created_at DESC, id LIMIT ? OFFSET ?`)
    .all(...params, Number(limit ?? -1), Number(offset)) as { payload: string }[];
  return c.json({ tests: rows.map((r) => safeParsePayload(r.payload)).filter(Boolean) });
});

app.post('/api/admin/approve-question', async c => {
  if (!isAuthorizedAdmin(c)) return c.json({error:'Admin access required.'},401);
  const body = await parseJsonObject(c);
  if (body?.confirmed !== true) return c.json({error:'Confirm the question and answer key first.'},400);
  const receipt = await approveQuestion(body.question);
  if (!receipt) return c.json({error:'Check the question, distinct choices, marks and answer key.'},400);
  return c.json({receipt});
});

app.post('/api/tests', async (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);

  const id = String(body.id || `adm-${Date.now()}`).trim().slice(0, 100);
  // Accept ANY valid slugified exam family ID (no silent fallback to jee!)
  const exam = slugifyId(String(body.exam || body.examId || 'general')) || 'general';
  const subExam = String(body.subExam || body.sub_exam || '').trim().slice(0, 40);
  const tier = String(body.tier || body.stage || '').trim().slice(0, 40);
  const level = String(body.level || body.difficulty || 'Moderate').trim().slice(0, 30);
  const seriesTitle = String(body.seriesTitle || body.series || '').trim().slice(0, 120);
  const seriesId = slugifyId(String(body.seriesId || seriesTitle));
  const shiftTag = String(body.shiftTag || '').trim().slice(0, 60);
  const yearTag = String(body.yearTag || '').trim().slice(0, 20);
  const isPro = Boolean(body.isPro);
  const unlockAt = String(body.unlockAt || body.schedule || '').trim().slice(0, 60);
  const rawCat = String(body.cat || body.category || 'full').toLowerCase();
  const cat = ALLOWED_CATS.has(rawCat) ? rawCat : rawCat === 'drill' ? 'sectional' : 'full';
  const title = String(body.title || '').trim().slice(0, 200);
  if (!title) return c.json({ error: 'Test title is required' }, 400);

  const description = body.description ?? body.desc ?? '';
  if (typeof description !== 'string' || description.length > 2000)
    return c.json({ error: 'Use up to 2,000 characters for the description.' }, 400);
  const version=body._editVersion;
  delete body._editVersion;
  const problem = await reviewProblem(body);
  if (problem) return c.json({error:problem},422);
  delete body._approvals;
  const payload = {
    ...body,
    description: description.trim(),
    desc: description.trim(),
    id,
    exam,
    examId: exam,
    subExam,
    tier,
    level,
    difficulty: level,
    seriesId,
    seriesTitle,
    shiftTag,
    yearTag,
    isPro,
    unlockAt,
    cat,
    category: cat,
    title,
    isCustom: true,
  };
  if(version!==undefined){
    const row=await db.query('SELECT payload FROM published_tests WHERE id=?').get(id);
    if(!row||typeof version!=='string'||Bun.CryptoHasher.hash('sha256',JSON.stringify(safeParsePayload(String(row.payload))),'hex')!==version)
      return c.json({error:'This test changed or was deleted. Refresh the catalog before editing.'},409);
    const result=await db.query('UPDATE published_tests SET exam=?,sub_exam=?,tier=?,level=?,series_id=?,series_title=?,shift_tag=?,year_tag=?,is_pro=?,unlock_at=?,cat=?,title=?,payload=? WHERE id=? AND payload=?')
      .run(exam,subExam,tier,level,seriesId,seriesTitle,shiftTag,yearTag,isPro?1:0,unlockAt,cat,title,JSON.stringify(payload),id,String(row.payload));
    if(!result.changes)return c.json({error:'Another editor published first. Refresh the catalog.'},409);
    return c.json({ok:true,test:payload});
  }
  await db.query(
    `INSERT INTO published_tests
       (id, exam, sub_exam, tier, level, series_id, series_title, shift_tag, year_tag, is_pro, unlock_at, cat, title, payload, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       exam = excluded.exam,
       sub_exam = excluded.sub_exam,
       tier = excluded.tier,
       level = excluded.level,
       series_id = excluded.series_id,
       series_title = excluded.series_title,
       shift_tag = excluded.shift_tag,
       year_tag = excluded.year_tag,
       is_pro = excluded.is_pro,
       unlock_at = excluded.unlock_at,
       cat = excluded.cat,
       title = excluded.title,
       payload = excluded.payload`,
  ).run(
    id,
    exam,
    subExam,
    tier,
    level,
    seriesId,
    seriesTitle,
    shiftTag,
    yearTag,
    isPro ? 1 : 0,
    unlockAt,
    cat,
    title,
    JSON.stringify(payload),
    new Date().toISOString(),
  );
  return c.json({ ok: true, test: payload }, 201);
});

// Only change the description. A stale editor must not overwrite a newer paper.
app.patch('/api/tests/:id/description', async c => {
  if (!isAuthorizedAdmin(c)) return c.json({error:'Admin login required.'},401);
  const body = await parseJsonObject(c);
  if (typeof body?.description !== 'string' || body.description.length > 2000 ||
      typeof body.original !== 'string') {
    return c.json({error:'Use up to 2,000 characters for the description.'},400);
  }
  const id = c.req.param('id');
  const row = await db.query('SELECT payload FROM published_tests WHERE id=?').get(id);
  if (!row) return c.json({error:'This test is no longer published.'},404);
  const payload = String(row.payload);
  const old = safeParsePayload(payload);
  const conflict = 'This test has changed. Refresh the library and edit again.';
  if (!old || (old.description ?? old.desc ?? '') !== body.original)
    return c.json({error:conflict},409);
  const description = body.description.trim();
  const test = {...old,description,desc:description};
  const result = await db.query('UPDATE published_tests SET payload=? WHERE id=? AND payload=?')
    .run(JSON.stringify(test),id,payload);
  if (!result.changes) return c.json({error:conflict},409);
  return c.json({test});
});

app.delete('/api/tests/:id', async (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const id = c.req.param('id');
  const result = await db.query('DELETE FROM published_tests WHERE id = ?').run(id);
  if (result.changes === 0) return c.json({ error: 'Test not found' }, 404);
  return c.json({ ok: true, deleted: id });
});

// ---------- LIVE ANNOUNCEMENT ----------
app.get('/api/announcement', async (c) =>
  c.json({ announcement: await getKv<string>('announcement', DEFAULT_ANNOUNCEMENT) }),
);

app.put('/api/announcement', async (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);
  const text = String(body.announcement ?? '').trim().slice(0, 500);
  await setKv('announcement', text);
  return c.json({ ok: true, announcement: text });
});

// ---------- PROCTORING POLICY ----------
app.get('/api/policy', async (c) => c.json({ policy: await getKv('policy', DEFAULT_POLICY) }));

app.put('/api/policy', async (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);
  const current = { ...DEFAULT_POLICY, ...await getKv('policy', DEFAULT_POLICY) };
  const merged = {
    autoFullscreen: typeof body.autoFullscreen === 'boolean' ? body.autoFullscreen : current.autoFullscreen,
    blockScreenshots: typeof body.blockScreenshots === 'boolean' ? body.blockScreenshots : current.blockScreenshots,
    tabSwitchLimit:
      typeof body.tabSwitchLimit === 'number' && Number.isFinite(body.tabSwitchLimit)
        ? Math.min(10, Math.max(1, Math.round(body.tabSwitchLimit)))
        : current.tabSwitchLimit,
    watermark: typeof body.watermark === 'boolean' ? body.watermark : current.watermark,
    disableCopy: typeof body.disableCopy === 'boolean' ? body.disableCopy : current.disableCopy,
    shuffleQuestions: typeof body.shuffleQuestions === 'boolean' ? body.shuffleQuestions : current.shuffleQuestions,
  };
  await setKv('policy', merged);
  return c.json({ ok: true, policy: merged });
});

// ---------- FLAGGED PROCTORING LOGS ----------
app.get('/api/flags', async (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({error:'Admin login required.'},401);
  c.header('Cache-Control','no-store');
  const rows = await db
    .query('SELECT id, name, email, test_title AS test, reason, created_at AS time FROM flagged_attempts ORDER BY id DESC')
    .all();
  return c.json({ flags: rows });
});

app.post('/api/flags', async (c) => {
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);
  const name = String(body.name || 'Student').trim().slice(0, 120);
  const email = String(body.email || 'unknown@softprep.in').trim().slice(0, 180);
  const testTitle = String(body.test || 'Proctored Mock').trim().slice(0, 200);
  const reason = String(body.reason || 'Tab switch violation').trim().slice(0, 300);
  const now = new Date().toISOString();
  await db.query(
    'INSERT INTO flagged_attempts (name, email, test_title, reason, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(name, email, testTitle, reason, now);
  return c.json({ ok: true }, 201);
});

// ---------- DOUBTS ----------
app.get('/api/doubts', async (c) => {
  const rows = await db
    .query('SELECT id, author, subject, question, answer, created_at FROM doubts ORDER BY created_at DESC')
    .all();
  return c.json({ doubts: rows });
});

app.post('/api/doubts', async (c) => {
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);
  const id = `d-${Date.now()}`;
  const author = String(body.author || 'Student').trim().slice(0, 120);
  const subject = String(body.subject || 'Physics').trim().slice(0, 60);
  const question = String(body.question || '').trim().slice(0, 1500);
  if (!question) return c.json({ error: 'Question is required' }, 400);
  const answer = `Assigned to ${subject} faculty mentor! Video breakdown will appear shortly.`;
  await db.query(
    'INSERT INTO doubts (id, author, subject, question, answer, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, author, subject, question, answer, new Date().toISOString());
  return c.json({ ok: true, id, answer }, 201);
});

// ---------- AI TUTOR (OpenRouter proxy — key stays safely on server) ----------
async function checkOneAiQuota(c: Context) {
  const studentId = await getStudentIdFromCookie(c);
  const pass = await getStudentPass(studentId);
  const limit = pass.oneAiDaily;
  const key =
    studentId || 'guest:' + (c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for') || 'local');
  const used = getOneAiUsed(key);
  return { pass, key, used, limit, exceeded: limit >= 0 && used >= limit };
}
function oneAiLimitResponse(c: Context, q: Awaited<ReturnType<typeof checkOneAiQuota>>) {
  return c.json({
    error: q.pass.plan === 'free'
      ? `Daily OneAI limit (${q.limit}/day) reached on Free Plan. Upgrade to Pass Pro (50/day) or Pass Pro Max (Unlimited).`
      : `Daily OneAI limit (${q.limit}/day) reached on Pass Pro. Upgrade to Pass Pro Max for Unlimited OneAI.`,
    upgradeRequired: true,
    plan: q.pass.plan,
    used: q.used,
    limit: q.limit,
  }, 429);
}
app.post('/api/ai/chat', async (c) => {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return c.json({ error: 'OPENROUTER_API_KEY is not configured on the server.' }, 503);
  }
  const quota = await checkOneAiQuota(c);
  if (quota.exceeded) return oneAiLimitResponse(c, quota);
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const exam = String(body.exam || 'JEE').trim().slice(0, 40);
  const messages = rawMessages
    .filter(
      (m): m is { role: string; content: string } =>
        Boolean(m) &&
        typeof m === 'object' &&
        typeof (m as Record<string, unknown>).role === 'string' &&
        typeof (m as Record<string, unknown>).content === 'string',
    )
    .slice(-12)
    .map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content.trim().slice(0, 2500),
    }))
    .filter((m) => m.content.length > 0);

  const images=body.images??[];
  if(!Array.isArray(images)||images.length>6||images.some(v=>typeof v!=='string'||v.length>5600000||!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(v))) {
    return c.json({error:'Unsupported question images.'},400);
  }
  if (messages.length === 0 && images.length > 0) {
    messages.push({ role: 'user', content: 'Solve this question image step-by-step with exact formulas.' });
  }
  if (messages.length === 0) {
    return c.json({ error: 'At least one message is required.' }, 400);
  }
  const finalMessage=messages[messages.length-1];
  const input=images.length?[
    ...messages.slice(0,-1),
    {role:'user', content:[{type:'text',text:finalMessage.content},
      ...images.map(url=>({type:'image_url',image_url:{url}}))]}
  ]:messages;
  const primaryModel =
    process.env.OPENROUTER_MODEL?.trim() ||
    'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free';
  const modelAttempts: { model: string; noReasoning: boolean; timeoutMs: number }[] = images.length?
    [{model:process.env.OPENROUTER_VISION_MODEL?.trim()||'openrouter/free', noReasoning:false,timeoutMs:22000}]:[
    { model: primaryModel, noReasoning: true, timeoutMs: 8500 },
    { model: 'nvidia/nemotron-3.5-lightning:free', noReasoning: false, timeoutMs: 9000 },
    { model: '~recursive/flint-latest:free', noReasoning: false, timeoutMs: 12000 },
  ].filter((v, idx, arr) => arr.findIndex((x) => x.model === v.model) === idx);

  const systemPrompt = `You are OneAI, the study assistant in PaperOne for Indian competitive exams (${exam}). Give clear, fast, concise step-by-step answers with exact formulas. Use short bullet points.`;

  let lastStatus = 502;
  for (const attempt of modelAttempts) {
    try {
      const payload: Record<string, unknown> = {
        model: attempt.model,
        temperature: 0.35,
        max_tokens: 480,
        messages: [{ role: 'system', content: systemPrompt }, ...input],
      };
      if (attempt.noReasoning) {
        payload.reasoning = { effort: 'none' };
      }

      const response = await requestAI(attempt.model, {
        method: 'POST',
        signal: AbortSignal.timeout(attempt.timeoutMs),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://softprep.in',
          'X-Title': 'PaperOne - OneAI',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: { message?: { content?: string } }[];
          model?: string;
        };
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (reply) {
          const nextUsed = incrementOneAiUsed(quota.key);
          return c.json({
            ok: true,
            reply,
            model: data.model || attempt.model,
            quota: { plan: quota.pass.plan, used: nextUsed, limit: quota.limit },
          });
        }
        continue;
      }

      lastStatus = response.status;
      console.error('[OpenRouter Error]', attempt.model, response.status);
    } catch (err) {
      console.error('[OpenRouter Timeout/Error]', attempt.model);
      lastStatus = 504;
    }
  }

  return c.json(
    { error: `OneAI provider error (${lastStatus}). Try again in a moment.` },
    502,
  );
});

// ---------- AI TUTOR STREAMING (SSE token-by-token) ----------
app.post('/api/ai/stream', async (c) => {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return c.json({ error: 'OPENROUTER_API_KEY not configured.' }, 503);
  const quota = await checkOneAiQuota(c);
  if (quota.exceeded) return oneAiLimitResponse(c, quota);
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);
  incrementOneAiUsed(quota.key);

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const exam = String(body.exam || 'JEE').trim().slice(0, 40);
  const messages = rawMessages
    .filter(
      (m): m is { role: string; content: string } =>
        Boolean(m) &&
        typeof m === 'object' &&
        typeof (m as Record<string, unknown>).role === 'string' &&
        typeof (m as Record<string, unknown>).content === 'string',
    )
    .slice(-12)
    .map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content.trim().slice(0, 2500),
    }))
    .filter((m) => m.content.length > 0);
  if (messages.length === 0) return c.json({ error: 'At least one message is required.' }, 400);

  const model =
    process.env.OPENROUTER_MODEL?.trim() ||
    'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free';
  const systemPrompt = `You are OneAI, the study assistant in PaperOne for Indian competitive exams (${exam}). Give clear, fast, concise step-by-step answers with exact formulas. Use short bullet points.`;

  const upstream = await requestAI(model, {
    method: 'POST',
    signal: AbortSignal.timeout(20000),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://softprep.in',
      'X-Title': 'PaperOne - OneAI',
    },
    body: JSON.stringify({
      model,
      stream: true,
      temperature: 0.35,
      max_tokens: 480,
      reasoning: { effort: 'none' },
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
    }),
  });

  if (!upstream.ok || !upstream.body) {
    return c.json({ error: `OneAI stream error (${upstream.status})` }, 502);
  }

  return new Response(upstream.body, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
    },
  });
});

// ---------- AI FLASHCARD GENERATOR ----------
app.post('/api/ai/generate-flashcards', async (c) => {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return c.json({ error: 'OPENROUTER_API_KEY not configured.' }, 503);
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);

  const topic = String(body.topic || 'Physics Formulas').trim().slice(0, 100);
  const exam = String(body.exam || 'JEE').trim().slice(0, 30);
  const count = Math.min(6, Math.max(2, Number(body.count) || 4));
  const model =
    process.env.OPENROUTER_MODEL?.trim() ||
    'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free';

  const prompt = `Create exactly ${count} concise revision flashcards for ${exam.toUpperCase()} on "${topic}".
Output ONLY a raw JSON array (no markdown fences) where each item has:
{"subject":"string","topic":"string","front":"short question","formula":"key formula/rule","back":"1-sentence intuition"}`;

  try {
    const response = await requestAI(model, {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://softprep.in',
        'X-Title': 'OneAI Flashcards',
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 900,
        reasoning: { effort: 'none' },
        messages: [
          { role: 'system', content: 'Output strictly a raw JSON array of flashcards.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!response.ok) return c.json({ error: `OneAI error (${response.status})` }, 502);
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = (data.choices?.[0]?.message?.content ?? '').trim();
    const start = raw.indexOf('[');
    const end = raw.lastIndexOf(']');
    if (start === -1 || end <= start) {
      return c.json({ error: 'Invalid OneAI flashcard format.' }, 502);
    }
    const parsed = JSON.parse(raw.slice(start, end + 1));
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return c.json({ error: 'No flashcards generated.' }, 502);
    }
    const cards = parsed
      .filter((x) => x && typeof x.front === 'string')
      .slice(0, count)
      .map((x, i) => ({
        id: `ai-fc-${Date.now()}-${i}`,
        subject: String(x.subject || topic).slice(0, 32),
        topic: String(x.topic || topic).slice(0, 32),
        front: String(x.front).trim(),
        formula: String(x.formula || 'Key Concept').trim(),
        back: String(x.back || '').trim(),
      }));
    return c.json({ ok: true, cards });
  } catch (err) {
    console.error('[Flashcard Gen Error]', err);
    return c.json({ error: 'Could not generate flashcards right now.' }, 502);
  }
});

// ---------- AI MOCK TEST GENERATOR ----------
app.post('/api/ai/generate-test', async (c) => {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return c.json({ error: 'OPENROUTER_API_KEY not configured.' }, 503);
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);

  const topic = String(body.topic || 'General Physics').trim().slice(0, 120);
  const focus = String(body.focus ?? '').trim().slice(0,1800);
  const rawExam = String(body.exam || 'jee').toLowerCase();
  const exam = slugifyId(rawExam) || 'jee';
  const count = Math.min(8, Math.max(2, Number(body.count) || 4));
  const difficulty = String(body.difficulty || 'Moderate').trim().slice(0, 30);

  const prompt = `Generate exactly ${count} ${difficulty} multiple-choice questions for ${exam.toUpperCase()} on the topic "${topic}".
${focus ? 'Create new problems that target these mistakes: ' + focus : ''}
Return ONLY a valid JSON array (no markdown fences, no commentary) where each item has:
{"subject":"string","text":"string","options":["A","B","C","D"],"correctIndex":0,"explanation":"string"}`;

  const models = [
    {
      model: process.env.OPENROUTER_MODEL?.trim() || 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
      noReasoning: true,
    },
    { model: '~recursive/flint-latest:free', noReasoning: false },
  ];

  for (const attempt of models) {
    try {
      const payload: Record<string, unknown> = {
        model: attempt.model,
        temperature: 0.4,
        max_tokens: 1100,
        messages: [
          { role: 'system', content: 'You are an expert exam paper setter. Output strictly raw JSON array only.' },
          { role: 'user', content: prompt },
        ],
      };
      if (attempt.noReasoning) payload.reasoning = { effort: 'none' };
      const response = await requestAI(attempt.model, {
        method: 'POST',
        signal: AbortSignal.timeout(14000),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://softprep.in',
          'X-Title': 'OneAI Test Generator',
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) continue;
      const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      const raw = (data.choices?.[0]?.message?.content ?? '').trim();
      const start = raw.indexOf('[');
      const end = raw.lastIndexOf(']');
      if (start === -1 || end <= start) continue;
      const parsed = JSON.parse(raw.slice(start, end + 1));
      if (!Array.isArray(parsed) || parsed.length === 0) continue;
      const questions = parsed
        .filter((q) => q && typeof q.text === 'string' && Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.correctIndex) && q.correctIndex>=0 && q.correctIndex<4)
        .slice(0, count)
        .map((q, i) => ({
          id: `ai-q-${Date.now()}-${i}`,
          subject: String(q.subject || topic).slice(0, 40),
          text: String(q.text).trim(),
          options: q.options.slice(0, 4).map((o: unknown) => String(o).trim()),
          correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
          explanation: String(q.explanation || 'Solved by OneAI.').trim(),
          marks: 4,
          negativeMarks: 1,
        }));
      if (questions.length > 0) {
        return c.json({
          ok: true,
          test: {
            id: `ai-test-${Date.now()}`,
            title: `OneAI · ${topic} (${questions.length} Qs)`,
            examId: exam,
            category: 'sectional',
            durationMinutes: questions.length * 2,
            totalMarks: questions.length * 4,
            difficulty,
            attemptsLabel: 'Created by OneAI',
            syllabusTag: topic,
            questions,
            isCustom: true,
          },
        });
      }
    } catch {
      continue;
    }
  }
  return c.json({ error: 'Could not generate test right now. Try again in a moment.' }, 502);
});

// ---------- SERVE SAME APP FOR DESKTOP & MOBILE WEBSITE ----------
// Serve only the font, character map and decoder files used by PDF.js.
for (const folder of ['cmaps', 'standard_fonts', 'wasm']) {
  app.get('/reader/' + folder + '/:file', async c => {
    const file = c.req.param('file') ?? '';
    if (!/^[\w.-]+\.(bcmap|pfb|ttf|wasm|js)$/.test(file)) return c.notFound();
    const asset = Bun.file(join(import.meta.dir, '..', 'node_modules', 'pdfjs-dist', folder, file));
    if (!await asset.exists()) return c.notFound();
    return new Response(asset, {headers: {'cache-control': 'public, max-age=86400'}});
  });
}
// Replace the previous root service worker when returning students revisit the same host.
for (const route of ['/sw.js','/reader-sw.js']) {
  app.get(route, () => new Response(Bun.file(join(publicDir,'reader-sw.js')),
    {headers:{'content-type':'text/javascript','cache-control':'no-cache'}}));
}
for (const name of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
  app.get('/reader/'+name, () => new Response(
    Bun.file(join(import.meta.dir,'..','node_modules','pdfjs-dist','legacy','build',name)),
    { headers: {'content-type':'text/javascript; charset=utf-8'} }
  ));
}
app.get('/notes/:name', c => {
  const name=c.req.param('name');
  if (!/^n-[1-4]\.pdf$/.test(name)) return c.notFound();
  return new Response(Bun.file(join(publicDir,'notes',name)),{
    headers:{'content-type':'application/pdf','content-disposition':'inline'}
  });
});

app.get('/oneai.png', () => new Response(Bun.file(join(publicDir, 'oneai.png')), {
  headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' },
}));
for (const [asset, type] of Object.entries({
  'students.webp':'image/webp', 'exams.webp':'image/webp',
  'manrope.woff2':'font/woff2', 'manrope-license.txt':'text/plain; charset=utf-8',
})) {
  app.get('/'+asset, () => new Response(Bun.file(join(publicDir,asset)), {
    headers:{'content-type':type,'cache-control':'public, max-age=86400'},
  }));
}
app.get('/paperone.png', () => new Response(Bun.file(join(publicDir, 'paperone.png')), {
  headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' },
}));
// Serve the Next export on the same origin as login, study sync and the reader.
const siteDir=join(publicDir,'site');
const nextFiles=new Set(new Bun.Glob('**/*').scanSync({cwd:siteDir,onlyFiles:true}));
for(const file of nextFiles){
  if(!file.endsWith('.html')||file==='404.html'||file==='500.html')continue;
  const route=file==='index.html'?'/':'/'+file.slice(0,-5);
  app.get(route,async c=>{
    const tab = c.req.query('tab') || (route === '/study' ? 'home' : route.split('/')[2]);
    const personal = (route === '/study' || route.startsWith('/study/')) &&
      (route === '/study/home' || route === '/study/profile' || tab === 'home' || tab === 'profile' || c.req.query('cohort') === '1');
    if (personal || !c.req.query('preview')) {
      const signedIn = await hasStudentSession(c);
      if (personal && !signedIn) {
        c.header('Cache-Control', 'private, no-store');
        return c.redirect('/study/account', 302);
      }
      if (!signedIn || c.req.query('preview')) return htmlResponse(c, join(siteDir,file));
      if(route==='/'||route==='/exams'||route.startsWith('/exams/'))return c.redirect('/study/home',302);
      if(route==='/batches'||route.startsWith('/batches/'))return c.redirect('/study/batches',302);
      if(route==='/test-series'||route.startsWith('/test-series/')||route==='/free-tests'||route==='/previous-papers')return c.redirect('/study/tests',302);
    }
    return htmlResponse(c,join(siteDir,file));
  });
}
app.get('/client-assets.js',()=>new Response(Bun.file(join(siteDir,'client-assets.js')),
  {headers:{'Content-Type':'text/javascript','Cache-Control':'no-cache'}}));
const siteNextDir=resolve(siteDir,'_next');
app.get('/_next/*',async c=>{
  let file:string;
  try {file=decodeURIComponent(c.req.path.slice(1))}catch{return c.notFound()}
  if(!file.startsWith('_next/')||!/\.(js|json|css|woff2)$/.test(file))return c.notFound();
  const full=resolve(siteDir,file);
  if(!full.startsWith(siteNextDir+sep))return c.notFound();
  const asset=Bun.file(full);
  if(!(await asset.exists()))return c.notFound();
  return new Response(asset,{headers:{'Cache-Control':'public,max-age=31536000,immutable'}});
});
app.get('/milestone/:name', c => {
  const name=c.req.param('name');
  if(!/^[qs](?:0[1-9]|1[0-9]|20)\.png$/.test(name))return c.notFound();
  return new Response(Bun.file(join(publicDir,'milestone',name)),{headers:{
    'Content-Type':'image/png','Cache-Control':'public,max-age=86400'
  }});
});
// Legacy /study/oneai route removed in favor of the floating OneAI assistant.
app.get('/study/oneai', (c) => {
  const exam = c.req.query('exam');
  const params = new URLSearchParams({ open: 'oneai' });
  if (exam) params.set('exam', exam);
  return c.redirect('/study/home?' + params.toString(), 302);
});
// Redirect /practice on the public website to /library (keeping optional ?tab=... params).
app.get('/practice', (c) => {
  const url = new URL(c.req.url);
  return c.redirect('/library' + url.search, 302);
});
for (const asset of ['studio.css','studio.js','student-sync.js','student-layout.js','study-data.js','study-engine.js','study.css','oneai-widget.js','oneai-widget.css','explore.css','study-utilities.css']) {
  app.get('/'+asset, () => new Response(Bun.file(join(publicDir,asset)), {headers:{
    'Content-Type': asset.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8',
    'Cache-Control': 'no-cache',
  }}));
}
app.get('/admin', c => htmlResponse(c, join(publicDir, 'admin.html')));
app.get('/admin/', async (c) => c.redirect('/admin'));

const port = Number(process.env.PORT || 3000);
console.log(`PaperOne (Bun + Hono) running on http://localhost:${port}`);
console.log(`  • Student Web App : http://localhost:${port}/`);
console.log(`  • PaperAdmin : http://localhost:${port}/admin`);
console.log(`  • API Health      : http://localhost:${port}/api/health`);

export default {
  hostname: '0.0.0.0',
  port,
  // Scan comparison can wait up to 12s in the queue and 90s for both models.
  idleTimeout: 120,
  fetch: app.fetch,
};
