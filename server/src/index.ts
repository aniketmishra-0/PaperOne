import payments from './payments';
import { adminPin } from './studyAccess';
import { materialRoutes } from './materials';
import boards from './standings';
import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import { exceedsLimit, htmlResponse, latency, requestAI, trace } from './operations';
import { basename, join } from 'node:path';
import {
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_POLICY,
  db,
  getKv,
  getTaxonomy,
  setKv,
  uploadsDir,
} from './db';

const app = new Hono();
const publicDir = join(import.meta.dir, '..', 'public');
const ALLOWED_CATS = new Set(['live', 'full', 'sectional', 'pyq']);
const ADMIN_PIN = adminPin();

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
  if (!pin) return null;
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
  return c.req.method === 'POST' && ['/api/tests','/api/upload','/api/materials'].includes(c.req.path);
}

app.use('*', trace);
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
app.route('/',boards);
app.route('/api/payments',payments);
app.route('/api/materials',materialRoutes(isAuthorizedAdmin));
app.post('/api/admin/check', c => studioRole(c) ? c.json({ok:true,role:studioRole(c)}) : c.json({error:'Invalid PIN'},401));

app.onError((err, c) => {
  console.error('[PaperOne API Error]', err);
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
  c.json({ ok: true, runtime: 'bun', framework: 'hono', timestamp: new Date().toISOString() }),
);

app.get('/api/cohorts', (c) => {
  const taxonomy = getTaxonomy();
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
app.get('/api/taxonomy', (c) => c.json({ taxonomy: getTaxonomy() }));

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

  db.query(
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

  return c.json({ ok: true, taxonomy: getTaxonomy() }, 201);
});

app.delete('/api/taxonomy/:id', (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const id = slugifyId(c.req.param('id'));
  const result = db.query('DELETE FROM exam_taxonomy WHERE id = ?').run(id);
  if (result.changes === 0) return c.json({ error: 'Exam family not found' }, 404);
  return c.json({ ok: true, deleted: id, taxonomy: getTaxonomy() });
});

app.get('/api/bootstrap', (c) => {
  const taxonomy = getTaxonomy();
  const testRows = db
    .query('SELECT payload FROM published_tests ORDER BY created_at DESC')
    .all() as { payload: string }[];
  const tests = testRows.map((r) => safeParsePayload(r.payload)).filter(Boolean);
  const announcement = getKv<string>('announcement', DEFAULT_ANNOUNCEMENT);
  const policy = getKv('policy', DEFAULT_POLICY);
  const cohorts = taxonomy.map((t) => ({
    id: t.id,
    short: t.short,
    name: t.name,
    subtitle: t.subtitle,
    daysLeft: t.daysLeft,
    learners: t.learners,
  }));
  return c.json({ cohorts, taxonomy, announcement, policy, tests });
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
  await Bun.write(join(uploadsDir, safeName), bytes);
  return c.json({ ok: true, filename: safeName, url: `/uploads/${safeName}` }, 201);
});

app.get('/uploads/:name', async (c) => {
  const safe = basename(c.req.param('name'));
  if (!/^img-[A-Za-z0-9._-]+$/.test(safe)) return c.text('Not found', 404);
  const file = Bun.file(join(uploadsDir, safe));
  if (!(await file.exists())) return c.text('Not found', 404);
  return new Response(file, {
    headers: { 'cache-control': 'public, max-age=31536000, immutable' },
  });
});

// ---------- PUBLISHED TESTS (synced PaperOne Studio → Student App) ----------
app.get('/api/tests', (c) => {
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
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const limit = c.req.query('limit');
  const offset = c.req.query('offset') ?? '0';
  if ((limit !== undefined && (!/^[1-9]\d*$/.test(limit) || Number(limit) > 100)) ||
      !/^\d{1,9}$/.test(offset)) return c.json({error:'Invalid page'},400);
  const rows = db
    .query(`SELECT payload FROM published_tests ${where} ORDER BY created_at DESC, id LIMIT ? OFFSET ?`)
    .all(...params, Number(limit ?? -1), Number(offset)) as { payload: string }[];
  return c.json({ tests: rows.map((r) => safeParsePayload(r.payload)).filter(Boolean) });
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

  const payload = {
    ...body,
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
  db.query(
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

app.delete('/api/tests/:id', (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const id = c.req.param('id');
  const result = db.query('DELETE FROM published_tests WHERE id = ?').run(id);
  if (result.changes === 0) return c.json({ error: 'Test not found' }, 404);
  return c.json({ ok: true, deleted: id });
});

// ---------- LIVE ANNOUNCEMENT ----------
app.get('/api/announcement', (c) =>
  c.json({ announcement: getKv<string>('announcement', DEFAULT_ANNOUNCEMENT) }),
);

app.put('/api/announcement', async (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);
  const text = String(body.announcement ?? '').trim().slice(0, 500);
  setKv('announcement', text);
  return c.json({ ok: true, announcement: text });
});

// ---------- PROCTORING POLICY ----------
app.get('/api/policy', (c) => c.json({ policy: getKv('policy', DEFAULT_POLICY) }));

app.put('/api/policy', async (c) => {
  if (!isAuthorizedAdmin(c)) return c.json({ error: 'Unauthorized: invalid admin PIN' }, 401);
  const body = await parseJsonObject(c);
  if (!body) return c.json({ error: 'Invalid JSON body' }, 400);
  const current = { ...DEFAULT_POLICY, ...getKv('policy', DEFAULT_POLICY) };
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
  setKv('policy', merged);
  return c.json({ ok: true, policy: merged });
});

// ---------- FLAGGED PROCTORING LOGS ----------
app.get('/api/flags', (c) => {
  c.header('Cache-Control','private, no-store');
  if (!isAuthorizedAdmin(c)) return c.json({error:'Admin login required.'},401);
  const rows = db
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
  db.query(
    'INSERT INTO flagged_attempts (name, email, test_title, reason, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(name, email, testTitle, reason, now);
  return c.json({ ok: true }, 201);
});

// ---------- DOUBTS ----------
app.get('/api/doubts', (c) => {
  const rows = db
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
  db.query(
    'INSERT INTO doubts (id, author, subject, question, answer, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, author, subject, question, answer, new Date().toISOString());
  return c.json({ ok: true, id, answer }, 201);
});

// ---------- AI TUTOR (OpenRouter proxy — key stays safely on server) ----------
app.post('/api/ai/chat', async (c) => {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return c.json({ error: 'OPENROUTER_API_KEY is not configured on the server.' }, 503);
  }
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

  if (messages.length === 0) {
    return c.json({ error: 'At least one message is required.' }, 400);
  }

  const images=body.images??[];
  if(!Array.isArray(images)||images.length>6||images.some(v=>typeof v!=='string'||v.length>5600000||!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(v))) {
    return c.json({error:'Unsupported question images.'},400);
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

      const response = await requestAI({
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
          return c.json({ ok: true, reply, model: data.model || attempt.model });
        }
        continue;
      }

      lastStatus = response.status;
      console.error('[OpenRouter Error]', attempt.model, response.status);
    } catch (err) {
      console.error('[OpenRouter Timeout/Error]', attempt.model, String(err));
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
  if (messages.length === 0) return c.json({ error: 'At least one message is required.' }, 400);

  const model =
    process.env.OPENROUTER_MODEL?.trim() ||
    'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free';
  const systemPrompt = `You are OneAI, the study assistant in PaperOne for Indian competitive exams (${exam}). Give clear, fast, concise step-by-step answers with exact formulas. Use short bullet points.`;

  const upstream = await requestAI({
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
    const response = await requestAI({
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
      const response = await requestAI({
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
app.get('/reader-sw.js', () => new Response(Bun.file(join(publicDir,'reader-sw.js')),
  {headers:{'content-type':'text/javascript','cache-control':'no-cache'}}));
for (const name of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
  app.get('/reader/'+name, () => new Response(
    Bun.file(join(import.meta.dir,'..','node_modules','pdfjs-dist','legacy','build',name)),
    { headers: {'content-type':'text/javascript; charset=utf-8'} }
  ));
}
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
app.get('/notes/:name', c => {
  const name=c.req.param('name');
  if (!/^n-[1-4]\.pdf$/.test(name)) return c.notFound();
  return new Response(Bun.file(join(publicDir,'notes',name)),{
    headers:{'content-type':'application/pdf','content-disposition':'inline'}
  });
});

for (const image of ['students.webp', 'exams.webp']) {
  app.get('/' + image, () => new Response(Bun.file(join(publicDir, image)), {
    headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=86400' },
  }));
}
app.get('/oneai.png', () => new Response(Bun.file(join(publicDir, 'oneai.png')), {
  headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' },
}));
app.get('/paperone.png', () => new Response(Bun.file(join(publicDir, 'paperone.png')), {
  headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' },
}));
app.get('/', c => htmlResponse(c, join(publicDir, 'index.html')));
app.get('/admin', c => htmlResponse(c, join(publicDir, 'admin.html')));
app.get('/admin/', (c) => c.redirect('/admin'));

const port = Number(process.env.PORT || 3000);
console.log(`PaperOne (Bun + Hono) running on http://localhost:${port}`);
console.log(`  • Student Web App : http://localhost:${port}/`);
console.log(`  • PaperOne Studio : http://localhost:${port}/admin`);
console.log(`  • API Health      : http://localhost:${port}/api/health`);

export default {
  hostname: '0.0.0.0',
  port,
  fetch: app.fetch,
};
