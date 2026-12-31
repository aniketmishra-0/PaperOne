import { db } from './db';

export type BatchLecture = {
  id: string;
  subject: string;
  chapter: string;
  title: string;
  duration: string;
  url?: string;
  scheduledAt?: string;
  isDemo?: boolean;
};

export type BatchPlan = {
  id: string;
  title: string;
  type: 'PAID' | 'FREE';
  price: number;
  discountPercent: number;
  duration: number;
  durationType: 'Day' | 'Month' | 'Year';
  description: string;
  maxRewardPoints: number;
};

export type BatchHomework = {
  id: string;
  subject: string;
  topic: string;
  type: 'DPP' | 'Assignment' | 'Quiz';
  note: string;
  submissionDate: string;
  link?: string;
};

export type BatchAnnouncement = {
  id: string;
  title: string;
  body: string;
  audience: 'ALL' | 'PAID' | 'FREE';
  notifyStudents: boolean;
  createdAt: string;
};

export type BatchFaq = {
  id: string;
  q: string;
  a: string;
};

export type BatchConfig = {
  showNotes: boolean;
  showDpp: boolean;
  showDppVideos: boolean;
  enableDoubt: boolean;
  enableAnnouncement: boolean;
  enableTests: boolean;
  enableExpiry: boolean;
  markNew: boolean;
  markTrending: boolean;
  buyNowCta: boolean;
};

export type ManagedBatch = {
  id: string;
  batchCode: string;
  title: string;
  subName: string;
  examId: string;
  category: string;
  batchType: 'REGULAR' | 'E_BATCH' | 'CRASH_COURSE' | 'WEBINAR' | 'MENTORSHIP' | 'OLYMPIAD_BATCH';
  batchMode: 'ONLINE' | 'OFFLINE' | 'HYBRID';
  courseType: string;
  subtitle: string;
  faculty: string;
  language: string;
  price: number;
  startDate: string;
  endDate: string;
  classEndDate: string;
  regStartDate: string;
  regEndDate: string;
  thumbnailUrl: string;
  subjects: string[];
  tags: string[];
  highlights: string[];
  attachedTestIds: string[];
  lectures: BatchLecture[];
  plans: BatchPlan[];
  homework: BatchHomework[];
  announcements: BatchAnnouncement[];
  faqs: BatchFaq[];
  config: BatchConfig;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: string;
};

export const DEFAULT_BATCH_CONFIG: BatchConfig = {
  showNotes: true,
  showDpp: true,
  showDppVideos: false,
  enableDoubt: true,
  enableAnnouncement: true,
  enableTests: true,
  enableExpiry: true,
  markNew: false,
  markTrending: false,
  buyNowCta: false,
};

// Same stable IDs as MockData.batches. A subject alone cannot identify a batch.
export const batches = [
  { id: 'jee-core-2027', price: 4200, title: 'JEE Main & Adv 2027', subjects: ['Physics', 'Chemistry', 'Maths'] },
  { id: 'neet-core-2027', price: 3800, title: 'NEET UG 2027', subjects: ['Biology', 'Physics', 'Chemistry'] },
  { id: 'revision-free', price: 0, title: 'Open Revision Sprint', subjects: ['Physics', 'Chemistry', 'Maths'] },
  { id: 'ssc-core-2027', price: 1499, title: 'SSC CGL Complete Batch', subjects: ['Quant', 'Reasoning', 'English', 'GK'] },
  { id: 'upsc-core-2027', price: 6999, title: 'UPSC GS Foundation', subjects: ['Polity', 'Economy', 'History', 'CSAT'] },
];

const DEFAULT_META: Record<
  string,
  { examId: string; code: string; category: string; subName: string; subtitle: string; faculty: string; language: string; sortOrder: number; startDate: string; endDate: string }
> = {
  'jee-core-2027': {
    examId: 'jee',
    code: 'JEE27CORE',
    category: 'JEE Core',
    subName: 'Class 12 + JEE Main & Adv',
    subtitle: 'Structured Class 12 + JEE Main & Advanced preparation cohort',
    faculty: 'PaperOne Faculty',
    language: 'Hinglish',
    sortOrder: 1,
    startDate: '2026-04-01',
    endDate: '2027-03-31',
  },
  'neet-core-2027': {
    examId: 'neet',
    code: 'NEET27CORE',
    category: 'NEET Core',
    subName: 'NCERT Line-by-Line',
    subtitle: 'NCERT-focused NEET UG foundation and practice batch',
    faculty: 'PaperOne Faculty',
    language: 'Hinglish',
    sortOrder: 2,
    startDate: '2026-04-15',
    endDate: '2027-05-05',
  },
  'revision-free': {
    examId: 'jee',
    code: 'REV26FREE',
    category: 'Open Revision',
    subName: 'Revision Sprint',
    subtitle: 'Free high-yield revision classes and practice sets',
    faculty: 'PaperOne Faculty',
    language: 'Bilingual',
    sortOrder: 3,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
  },
  'ssc-core-2027': {
    examId: 'ssc',
    code: 'SSC27CORE',
    category: 'SSC Core',
    subName: 'Tier 1 + Tier 2',
    subtitle: 'Tier 1 + Tier 2 Quant, Reasoning, English & GK mastery',
    faculty: 'PaperOne Faculty',
    language: 'Bilingual',
    sortOrder: 4,
    startDate: '2026-02-01',
    endDate: '2027-01-31',
  },
  'upsc-core-2027': {
    examId: 'upsc',
    code: 'UPSC27CORE',
    category: 'UPSC Core',
    subName: 'Prelims + CSAT + Mains',
    subtitle: 'Prelims GS, CSAT & Mains structured foundation',
    faculty: 'PaperOne Faculty',
    language: 'English',
    sortOrder: 5,
    startDate: '2026-03-01',
    endDate: '2027-06-30',
  },
};

const LEGACY_BATCH_RENAMES = [
  {
    oldId: 'lakshya-jee',
    newId: 'jee-core-2027',
    oldTitles: ['Lakshya JEE 2027'],
    oldCodes: ['LAK2701JEE'],
    oldFaculties: ['Alakh Verma & Team', 'Alakh Verma'],
    oldCategories: ['JEE Foundation'],
  },
  {
    oldId: 'arjuna-neet',
    newId: 'neet-core-2027',
    oldTitles: ['Arjuna NEET 2027'],
    oldCodes: ['ARJ2701NET'],
    oldFaculties: ['Dr. Kavita Rao & Team', 'Dr. Kavya Nair'],
    oldCategories: ['NEET Foundation'],
  },
  {
    oldId: 'sprint-free',
    newId: 'revision-free',
    oldTitles: ['One-Shot Revision Sprint'],
    oldCodes: ['SPR2601FRE'],
    oldFaculties: ['PaperOne Mentors'],
    oldCategories: ['Free Revision'],
  },
  {
    oldId: 'ssc-master',
    newId: 'ssc-core-2027',
    oldTitles: ['SSC CGL Officer Batch'],
    oldCodes: ['SSC2601CGL'],
    oldFaculties: ['Rohit Sharma & Team', 'Pranav Sharma'],
    oldCategories: ['SSC Officer'],
  },
  {
    oldId: 'upsc-parakram',
    newId: 'upsc-core-2027',
    oldTitles: ['Parakram UPSC Foundation'],
    oldCodes: ['UPS2701GS1'],
    oldFaculties: ['Ananya Deshmukh & Team', 'Ananya Deshmukh'],
    oldCategories: ['UPSC Foundation'],
  },
];

await db.exec(`
  CREATE TABLE IF NOT EXISTS managed_batches (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    exam_id TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    faculty TEXT NOT NULL DEFAULT '',
    language TEXT NOT NULL DEFAULT 'Bilingual',
    price INTEGER NOT NULL DEFAULT 0,
    subjects TEXT NOT NULL DEFAULT '[]',
    lectures TEXT NOT NULL DEFAULT '[]',
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 50,
    updated_at TEXT NOT NULL
  );
`);

// Backward-compatible column additions for structured batch schema.
{
  const cols = (await db.query('PRAGMA table_info(managed_batches)').all()) as Array<{ name: string }>;
  const names = new Set(cols.map((c) => c.name));
  const addCol = async (name: string, def: string) => {
    if (!names.has(name)) await db.exec(`ALTER TABLE managed_batches ADD COLUMN ${name} ${def}`);
  };
  await addCol('batch_code', "TEXT NOT NULL DEFAULT ''");
  await addCol('sub_name', "TEXT NOT NULL DEFAULT ''");
  await addCol('category', "TEXT NOT NULL DEFAULT 'Academic'");
  await addCol('batch_type', "TEXT NOT NULL DEFAULT 'REGULAR'");
  await addCol('batch_mode', "TEXT NOT NULL DEFAULT 'ONLINE'");
  await addCol('course_type', "TEXT NOT NULL DEFAULT 'Regular'");
  await addCol('start_date', "TEXT NOT NULL DEFAULT ''");
  await addCol('end_date', "TEXT NOT NULL DEFAULT ''");
  await addCol('class_end_date', "TEXT NOT NULL DEFAULT ''");
  await addCol('reg_start_date', "TEXT NOT NULL DEFAULT ''");
  await addCol('reg_end_date', "TEXT NOT NULL DEFAULT ''");
  await addCol('thumbnail_url', "TEXT NOT NULL DEFAULT ''");
  await addCol('tags', "TEXT NOT NULL DEFAULT '[]'");
  await addCol('highlights', "TEXT NOT NULL DEFAULT '[]'");
  await addCol('attached_test_ids', "TEXT NOT NULL DEFAULT '[]'");
  await addCol('plans', "TEXT NOT NULL DEFAULT '[]'");
  await addCol('homework', "TEXT NOT NULL DEFAULT '[]'");
  await addCol('announcements', "TEXT NOT NULL DEFAULT '[]'");
  await addCol('faqs', "TEXT NOT NULL DEFAULT '[]'");
  await addCol('config', "TEXT NOT NULL DEFAULT '{}'");
}

function defaultPlans(id: string, price: number): BatchPlan[] {
  return [
    {
      id: `plan-${id}-std`,
      title: price > 0 ? 'Full Batch Plan' : 'Free Access Plan',
      type: price > 0 ? 'PAID' : 'FREE',
      price,
      discountPercent: 0,
      duration: 12,
      durationType: 'Month',
      description: price > 0 ? 'Full access to classes, DPPs & PDF notes.' : 'Free student access.',
      maxRewardPoints: 0,
    },
  ];
}

// Migrate any legacy seeded batch IDs/names/faculty & seed default PaperOne batches.
{
  const now = new Date().toISOString();
  const hasTable = async (name: string) =>
    Boolean(await db.query("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(name));

  for (const r of LEGACY_BATCH_RENAMES) {
    const oldRow = await db.query('SELECT id FROM managed_batches WHERE id = ?').get(r.oldId);
    const newRow = await db.query('SELECT id FROM managed_batches WHERE id = ?').get(r.newId);
    if (oldRow && !newRow) {
      await db.query('UPDATE managed_batches SET id = ?, updated_at = ? WHERE id = ?').run(r.newId, now, r.oldId);
    }
    for (const tbl of ['batch_pdfs', 'study_purchases', 'payment_orders']) {
      if (await hasTable(tbl)) {
        await db.query(`UPDATE ${tbl} SET batchId = ? WHERE batchId = ?`).run(r.newId, r.oldId);
      }
    }
    const meta = DEFAULT_META[r.newId];
    const target = batches.find((b) => b.id === r.newId);
    if (meta && target) {
      for (const t of r.oldTitles) {
        await db.query('UPDATE managed_batches SET title = ?, updated_at = ? WHERE id = ? AND title = ?').run(target.title, now, r.newId, t);
      }
      for (const code of r.oldCodes) {
        await db.query('UPDATE managed_batches SET batch_code = ?, updated_at = ? WHERE id = ? AND batch_code = ?').run(meta.code, now, r.newId, code);
      }
      for (const fac of r.oldFaculties) {
        await db.query('UPDATE managed_batches SET faculty = ?, updated_at = ? WHERE id = ? AND faculty = ?').run(meta.faculty, now, r.newId, fac);
      }
      for (const cat of r.oldCategories) {
        await db.query('UPDATE managed_batches SET category = ?, updated_at = ? WHERE id = ? AND category = ?').run(meta.category, now, r.newId, cat);
      }
    }
  }

  const countRow = (await db.query('SELECT COUNT(*) as c FROM managed_batches').get()) as { c: number } | null;
  if (!countRow || Number(countRow.c) === 0) {
    for (const b of batches) {
      const m = DEFAULT_META[b.id];
      await db
        .query(
          `INSERT OR IGNORE INTO managed_batches
           (id, batch_code, title, sub_name, exam_id, category, batch_type, batch_mode, course_type,
            subtitle, faculty, language, price, start_date, end_date, subjects, plans, lectures, is_active, sort_order, config, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'REGULAR', 'ONLINE', 'Regular', ?, ?, ?, ?, ?, ?, ?, ?, '[]', 1, ?, ?, ?)`,
        )
        .run(
          b.id,
          m.code,
          b.title,
          m.subName,
          m.examId,
          m.category,
          m.subtitle,
          m.faculty,
          m.language,
          b.price,
          m.startDate,
          m.endDate,
          JSON.stringify(b.subjects),
          JSON.stringify(defaultPlans(b.id, b.price)),
          m.sortOrder,
          JSON.stringify(DEFAULT_BATCH_CONFIG),
          now,
        );
    }
  } else {
    for (const b of batches) {
      const m = DEFAULT_META[b.id];
      if (!m) continue;
      await db
        .query(
          `UPDATE managed_batches
           SET batch_code = CASE WHEN batch_code = '' THEN ? ELSE batch_code END,
               sub_name = CASE WHEN sub_name = '' THEN ? ELSE sub_name END,
               category = CASE WHEN category = 'Academic' THEN ? ELSE category END,
               start_date = CASE WHEN start_date = '' THEN ? ELSE start_date END,
               end_date = CASE WHEN end_date = '' THEN ? ELSE end_date END,
               plans = CASE WHEN plans = '[]' THEN ? ELSE plans END
           WHERE id = ?`,
        )
        .run(m.code, m.subName, m.category, m.startDate, m.endDate, JSON.stringify(defaultPlans(b.id, b.price)), b.id);
    }
  }
}

function parseJsonArray<T>(raw: unknown): T[] {
  try {
    const parsed = JSON.parse(String(raw ?? '[]'));
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function parseConfig(raw: unknown): BatchConfig {
  try {
    const parsed = JSON.parse(String(raw ?? '{}'));
    if (parsed && typeof parsed === 'object') {
      return { ...DEFAULT_BATCH_CONFIG, ...(parsed as Partial<BatchConfig>) };
    }
  } catch {}
  return { ...DEFAULT_BATCH_CONFIG };
}

function makeBatchCode(id: string) {
  const prefix = id.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 3).padEnd(3, 'B');
  const yr = String(new Date().getFullYear()).slice(-2);
  const tail = String(Math.floor(10000 + Math.random() * 89999));
  return `${prefix}${yr}${tail}`;
}

const VALID_TYPES = new Set(['REGULAR', 'E_BATCH', 'CRASH_COURSE', 'WEBINAR', 'MENTORSHIP', 'OLYMPIAD_BATCH']);
const VALID_MODES = new Set(['ONLINE', 'OFFLINE', 'HYBRID']);

function rowToBatch(r: Record<string, unknown>): ManagedBatch {
  const id = String(r.id);
  const bt = String(r.batch_type || 'REGULAR').toUpperCase();
  const bm = String(r.batch_mode || 'ONLINE').toUpperCase();
  return {
    id,
    batchCode: String(r.batch_code || '') || makeBatchCode(id),
    title: String(r.title),
    subName: String(r.sub_name || ''),
    examId: String(r.exam_id || 'general'),
    category: String(r.category || 'Academic'),
    batchType: (VALID_TYPES.has(bt) ? bt : 'REGULAR') as ManagedBatch['batchType'],
    batchMode: (VALID_MODES.has(bm) ? bm : 'ONLINE') as ManagedBatch['batchMode'],
    courseType: String(r.course_type || 'Regular'),
    subtitle: String(r.subtitle || ''),
    faculty: String(r.faculty || ''),
    language: String(r.language || 'Bilingual'),
    price: Number(r.price) || 0,
    startDate: String(r.start_date || ''),
    endDate: String(r.end_date || ''),
    classEndDate: String(r.class_end_date || ''),
    regStartDate: String(r.reg_start_date || ''),
    regEndDate: String(r.reg_end_date || ''),
    thumbnailUrl: String(r.thumbnail_url || ''),
    subjects: parseJsonArray<string>(r.subjects).filter((s) => typeof s === 'string' && s.trim()),
    tags: parseJsonArray<string>(r.tags).filter((s) => typeof s === 'string' && s.trim()),
    highlights: parseJsonArray<string>(r.highlights).filter((s) => typeof s === 'string' && s.trim()),
    attachedTestIds: parseJsonArray<string>(r.attached_test_ids).filter((s) => typeof s === 'string' && s.trim()),
    lectures: parseJsonArray<BatchLecture>(r.lectures),
    plans: parseJsonArray<BatchPlan>(r.plans),
    homework: parseJsonArray<BatchHomework>(r.homework),
    announcements: parseJsonArray<BatchAnnouncement>(r.announcements),
    faqs: parseJsonArray<BatchFaq>(r.faqs),
    config: parseConfig(r.config),
    isActive: Number(r.is_active ?? 1) === 1,
    sortOrder: Number(r.sort_order ?? 50),
    updatedAt: String(r.updated_at || ''),
  };
}

export async function listBatches(examId = ''): Promise<ManagedBatch[]> {
  const rows = examId
    ? await db.query('SELECT * FROM managed_batches WHERE LOWER(exam_id) = ? ORDER BY sort_order ASC, title ASC').all(examId.toLowerCase())
    : await db.query('SELECT * FROM managed_batches ORDER BY sort_order ASC, title ASC').all();
  return rows.map(rowToBatch);
}

export async function getBatchById(id: string): Promise<ManagedBatch | null> {
  if (!id) return null;
  const row = await db.query('SELECT * FROM managed_batches WHERE id = ?').get(id);
  return row ? rowToBatch(row) : null;
}

const cleanStr = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const cleanUrl = (v: unknown) => {
  const s = cleanStr(v, 500);
  if (!s) return '';
  return /^(https?:\/\/|\/uploads\/)/i.test(s) ? s : '';
};

export async function upsertBatch(input: Partial<ManagedBatch> & { id: string; title: string; examId: string }): Promise<ManagedBatch> {
  const cleanId = input.id.toLowerCase().trim().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
  if (!cleanId) throw Error('Valid batch ID is required.');
  const title = cleanStr(input.title, 120);
  if (!title) throw Error('Batch title is required.');
  const examId = input.examId.toLowerCase().trim().replace(/[^a-z0-9_-]+/g, '-').slice(0, 40) || 'general';
  const batchCode = cleanStr(input.batchCode, 32).toUpperCase() || makeBatchCode(cleanId);
  const subName = cleanStr(input.subName, 100);
  const category = cleanStr(input.category, 60) || 'Academic';
  const rawType = String(input.batchType || 'REGULAR').toUpperCase();
  const batchType = VALID_TYPES.has(rawType) ? rawType : 'REGULAR';
  const rawMode = String(input.batchMode || 'ONLINE').toUpperCase();
  const batchMode = VALID_MODES.has(rawMode) ? rawMode : 'ONLINE';
  const courseType = cleanStr(input.courseType, 40) || 'Regular';
  const subtitle = cleanStr(input.subtitle, 240);
  const faculty = cleanStr(input.faculty, 120);
  const language = cleanStr(input.language, 30) || 'Bilingual';
  const startDate = cleanStr(input.startDate, 20);
  const endDate = cleanStr(input.endDate, 20);
  const classEndDate = cleanStr(input.classEndDate, 20);
  const regStartDate = cleanStr(input.regStartDate, 20);
  const regEndDate = cleanStr(input.regEndDate, 20);
  const thumbnailUrl = cleanUrl(input.thumbnailUrl);

  const subjects = [...new Set((input.subjects || []).map((s) => cleanStr(s, 40)).filter(Boolean))].slice(0, 20);
  if (!subjects.length) throw Error('Add at least one subject.');
  const tags = [...new Set((input.tags || []).map((s) => cleanStr(s, 40)).filter(Boolean))].slice(0, 20);
  const highlights = (input.highlights || []).map((s) => cleanStr(s, 180)).filter(Boolean).slice(0, 20);
  const attachedTestIds = [...new Set((input.attachedTestIds || []).map((s) => cleanStr(s, 100)).filter(Boolean))].slice(0, 100);

  const lectures: BatchLecture[] = (Array.isArray(input.lectures) ? input.lectures : [])
    .slice(0, 300)
    .map((l, i) => ({
      id: cleanStr(l?.id, 60) || `lec-${Date.now()}-${i}`,
      subject: cleanStr(l?.subject, 40) || subjects[0],
      chapter: cleanStr(l?.chapter, 80),
      title: cleanStr(l?.title, 160),
      duration: cleanStr(l?.duration, 24),
      url: cleanUrl(l?.url),
      scheduledAt: cleanStr(l?.scheduledAt, 40),
      isDemo: Boolean(l?.isDemo),
    }))
    .filter((l) => l.title.length > 0);

  const plans: BatchPlan[] = (Array.isArray(input.plans) ? input.plans : [])
    .slice(0, 20)
    .map((p, i) => {
      const durType = p?.durationType === 'Day' || p?.durationType === 'Year' ? p.durationType : 'Month';
      const planType = p?.type === 'FREE' ? 'FREE' : 'PAID';
      const rawPrice = Math.max(0, Math.min(1000000, Math.round(Number(p?.price) || 0)));
      return {
        id: cleanStr(p?.id, 60) || `plan-${Date.now()}-${i}`,
        title: cleanStr(p?.title, 80) || `Plan ${i + 1}`,
        type: rawPrice === 0 ? 'FREE' : planType,
        price: planType === 'FREE' ? 0 : rawPrice,
        discountPercent: Math.max(0, Math.min(99, Number(p?.discountPercent) || 0)),
        duration: Math.max(1, Math.min(3650, Math.round(Number(p?.duration) || 12))),
        durationType: durType,
        description: cleanStr(p?.description, 240),
        maxRewardPoints: Math.max(0, Math.min(100000, Math.round(Number(p?.maxRewardPoints) || 0))),
      };
    });

  // Effective batch price syncs to lowest plan price if plans are configured, else explicit price.
  const explicitPrice = Math.max(0, Math.min(1000000, Math.round(Number(input.price) || 0)));
  const effectivePrice = plans.length
    ? Math.min(...plans.map((p) => (p.type === 'FREE' ? 0 : Math.round(p.price * (1 - p.discountPercent / 100)))))
    : explicitPrice;

  const homework: BatchHomework[] = (Array.isArray(input.homework) ? input.homework : [])
    .slice(0, 200)
    .map((h, i) => ({
      id: cleanStr(h?.id, 60) || `hw-${Date.now()}-${i}`,
      subject: cleanStr(h?.subject, 40) || subjects[0],
      topic: cleanStr(h?.topic, 140),
      type: (h?.type === 'Assignment' || h?.type === 'Quiz' ? h.type : 'DPP') as BatchHomework['type'],
      note: cleanStr(h?.note, 400),
      submissionDate: cleanStr(h?.submissionDate, 20),
      link: cleanUrl(h?.link),
    }))
    .filter((h) => h.topic.length > 0);

  const announcements: BatchAnnouncement[] = (Array.isArray(input.announcements) ? input.announcements : [])
    .slice(0, 100)
    .map((a, i) => ({
      id: cleanStr(a?.id, 60) || `ann-${Date.now()}-${i}`,
      title: cleanStr(a?.title, 140),
      body: cleanStr(a?.body, 1500),
      audience: (a?.audience === 'PAID' || a?.audience === 'FREE' ? a.audience : 'ALL') as BatchAnnouncement['audience'],
      notifyStudents: a?.notifyStudents !== false,
      createdAt: cleanStr(a?.createdAt, 40) || new Date().toISOString(),
    }))
    .filter((a) => a.title.length > 0 || a.body.length > 0);

  const faqs: BatchFaq[] = (Array.isArray(input.faqs) ? input.faqs : [])
    .slice(0, 40)
    .map((f, i) => ({
      id: cleanStr(f?.id, 60) || `faq-${Date.now()}-${i}`,
      q: cleanStr(f?.q, 240),
      a: cleanStr(f?.a, 1000),
    }))
    .filter((f) => f.q.length > 0);

  const config: BatchConfig = {
    ...DEFAULT_BATCH_CONFIG,
    ...(input.config && typeof input.config === 'object' ? input.config : {}),
  };

  const isActive = input.isActive === false ? 0 : 1;
  const sortOrder = Math.max(1, Math.min(999, Math.round(Number(input.sortOrder) || 50)));
  const now = new Date().toISOString();

  await db
    .query(
      `INSERT INTO managed_batches
       (id, batch_code, title, sub_name, exam_id, category, batch_type, batch_mode, course_type,
        subtitle, faculty, language, price, start_date, end_date, class_end_date, reg_start_date, reg_end_date,
        thumbnail_url, subjects, tags, highlights, attached_test_ids, lectures, plans, homework, announcements, faqs, config,
        is_active, sort_order, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         batch_code = excluded.batch_code,
         title = excluded.title,
         sub_name = excluded.sub_name,
         exam_id = excluded.exam_id,
         category = excluded.category,
         batch_type = excluded.batch_type,
         batch_mode = excluded.batch_mode,
         course_type = excluded.course_type,
         subtitle = excluded.subtitle,
         faculty = excluded.faculty,
         language = excluded.language,
         price = excluded.price,
         start_date = excluded.start_date,
         end_date = excluded.end_date,
         class_end_date = excluded.class_end_date,
         reg_start_date = excluded.reg_start_date,
         reg_end_date = excluded.reg_end_date,
         thumbnail_url = excluded.thumbnail_url,
         subjects = excluded.subjects,
         tags = excluded.tags,
         highlights = excluded.highlights,
         attached_test_ids = excluded.attached_test_ids,
         lectures = excluded.lectures,
         plans = excluded.plans,
         homework = excluded.homework,
         announcements = excluded.announcements,
         faqs = excluded.faqs,
         config = excluded.config,
         is_active = excluded.is_active,
         sort_order = excluded.sort_order,
         updated_at = excluded.updated_at`,
    )
    .run(
      cleanId,
      batchCode,
      title,
      subName,
      examId,
      category,
      batchType,
      batchMode,
      courseType,
      subtitle,
      faculty,
      language,
      effectivePrice,
      startDate,
      endDate,
      classEndDate,
      regStartDate,
      regEndDate,
      thumbnailUrl,
      JSON.stringify(subjects),
      JSON.stringify(tags),
      JSON.stringify(highlights),
      JSON.stringify(attachedTestIds),
      JSON.stringify(lectures),
      JSON.stringify(plans),
      JSON.stringify(homework),
      JSON.stringify(announcements),
      JSON.stringify(faqs),
      JSON.stringify(config),
      isActive,
      sortOrder,
      now,
    );

  return (await getBatchById(cleanId))!;
}

export async function deleteBatch(id: string): Promise<{ ok: boolean; error?: string; status?: number }> {
  const existing = await getBatchById(id);
  if (!existing) return { ok: false, error: 'Batch not found.', status: 404 };
  const pdfCount = (await db.query('SELECT COUNT(*) as c FROM batch_pdfs WHERE batchId = ?').get(id)) as { c: number } | null;
  if (pdfCount && Number(pdfCount.c) > 0) {
    return { ok: false, error: `Unpublish ${pdfCount.c} PDF(s) in this batch before deleting.`, status: 409 };
  }
  const purchaseCount = (await db.query('SELECT COUNT(*) as c FROM study_purchases WHERE batchId = ? AND revokedAt IS NULL').get(id)) as { c: number } | null;
  if (purchaseCount && Number(purchaseCount.c) > 0) {
    return { ok: false, error: `This batch has ${purchaseCount.c} active purchase(s). Mark it inactive instead.`, status: 409 };
  }
  await db.query('DELETE FROM managed_batches WHERE id = ?').run(id);
  return { ok: true };
}
