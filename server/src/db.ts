import { db } from './database';
export { db, uploadsDir } from './database';

await db.exec(`
  CREATE TABLE IF NOT EXISTS kv (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS exam_taxonomy (
    id TEXT PRIMARY KEY,
    short TEXT NOT NULL,
    name TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    days_left INTEGER NOT NULL DEFAULT 90,
    learners TEXT NOT NULL DEFAULT '1L+',
    sub_exams TEXT NOT NULL DEFAULT '[]',
    stages TEXT NOT NULL DEFAULT '[]',
    sort_order INTEGER NOT NULL DEFAULT 100
  );

  CREATE TABLE IF NOT EXISTS published_tests (
    id TEXT PRIMARY KEY,
    exam TEXT NOT NULL,
    sub_exam TEXT NOT NULL DEFAULT '',
    tier TEXT NOT NULL DEFAULT '',
    level TEXT NOT NULL DEFAULT 'Moderate',
    series_id TEXT NOT NULL DEFAULT '',
    series_title TEXT NOT NULL DEFAULT '',
    shift_tag TEXT NOT NULL DEFAULT '',
    year_tag TEXT NOT NULL DEFAULT '',
    is_pro INTEGER NOT NULL DEFAULT 0,
    unlock_at TEXT NOT NULL DEFAULT '',
    cat TEXT NOT NULL,
    title TEXT NOT NULL,
    payload TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS flagged_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    test_title TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS doubts (
    id TEXT PRIMARY KEY,
    author TEXT NOT NULL,
    subject TEXT NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

// Safe migrations for existing SQLite files
const testColumns: [string, string][] = [
  ['sub_exam', "TEXT NOT NULL DEFAULT ''"],
  ['tier', "TEXT NOT NULL DEFAULT ''"],
  ['level', "TEXT NOT NULL DEFAULT 'Moderate'"],
  ['series_id', "TEXT NOT NULL DEFAULT ''"],
  ['series_title', "TEXT NOT NULL DEFAULT ''"],
  ['shift_tag', "TEXT NOT NULL DEFAULT ''"],
  ['year_tag', "TEXT NOT NULL DEFAULT ''"],
  ['is_pro', 'INTEGER NOT NULL DEFAULT 0'],
  ['unlock_at', "TEXT NOT NULL DEFAULT ''"],
];
const columns = await db.query('PRAGMA table_info(published_tests)').all();
for (const [col, def] of testColumns) {
  if (!columns.some(c => c.name === col)) {
    await db.exec(`ALTER TABLE published_tests ADD COLUMN ${col} ${def}`);
  }
}

export const DEFAULT_POLICY = {
  autoFullscreen: true,
  blockScreenshots: true,
  tabSwitchLimit: 3,
  watermark: true,
  disableCopy: true,
  shuffleQuestions: true,
};

export const DEFAULT_ANNOUNCEMENT =
  'Sunday 10 AM · All India Live Test #09 is open for registration!';

export interface TaxonomyRecord {
  id: string;
  short: string;
  name: string;
  subtitle: string;
  daysLeft: number;
  learners: string;
  subExams: string[];
  stages: string[];
  sortOrder: number;
}

export const DEFAULT_TAXONOMY: TaxonomyRecord[] = [
  {
    id: 'jee',
    short: 'JEE',
    name: 'JEE Main & Adv',
    subtitle: 'Engineering Entrance',
    daysLeft: 34,
    learners: '14.2L',
    subExams: ['Main', 'Advanced'],
    stages: ['Paper 1', 'Paper 2'],
    sortOrder: 1,
  },
  {
    id: 'neet',
    short: 'NEET',
    name: 'NEET UG',
    subtitle: 'Medical Entrance',
    daysLeft: 128,
    learners: '21.8L',
    subExams: ['UG', 'PG', 'MDS', 'SS'],
    stages: ['Full Syllabus', 'Class 11', 'Class 12'],
    sortOrder: 2,
  },
  {
    id: 'ssc',
    short: 'SSC',
    name: 'SSC Exams',
    subtitle: 'CGL · CHSL · MTS · CPO · GD · Steno · JE',
    daysLeft: 72,
    learners: '18.5L',
    subExams: ['CGL', 'CHSL', 'MTS', 'CPO', 'GD', 'Steno', 'JE', 'Selection Post', 'JHT'],
    stages: ['Tier 1', 'Tier 2', 'Paper 1', 'Paper 2'],
    sortOrder: 3,
  },
  {
    id: 'upsc',
    short: 'UPSC',
    name: 'UPSC CSE',
    subtitle: 'CSE · CDS · CAPF · NDA · EPFO · ESE',
    daysLeft: 151,
    learners: '9.4L',
    subExams: ['CSE', 'CDS', 'CAPF', 'NDA', 'EPFO', 'ESE', 'IFoS', 'CMS'],
    stages: ['Prelims GS', 'CSAT', 'Mains'],
    sortOrder: 4,
  },
  {
    id: 'banking',
    short: 'Banking',
    name: 'Banking',
    subtitle: 'IBPS · SBI · RBI · NABARD',
    daysLeft: 90,
    learners: '',
    subExams: ['IBPS PO', 'IBPS Clerk', 'IBPS RRB', 'IBPS SO', 'SBI PO', 'SBI Clerk', 'SBI SO', 'RBI Grade B', 'RBI Assistant', 'NABARD'],
    stages: ['Prelims', 'Mains'],
    sortOrder: 5,
  },
  {
    id: 'railway',
    short: 'Railway',
    name: 'Railway',
    subtitle: 'NTPC · Group D · ALP · RPF · JE',
    daysLeft: 90,
    learners: '',
    subExams: ['NTPC', 'Group D', 'ALP', 'Technician', 'JE', 'RPF SI', 'RPF Constable', 'Paramedical'],
    stages: ['CBT 1', 'CBT 2'],
    sortOrder: 6,
  },
  {
    id: 'teaching',
    short: 'Teaching',
    name: 'Teaching Exams',
    subtitle: 'CTET · TET · KVS · NVS · DSSSB · NET',
    daysLeft: 95,
    learners: '',
    subExams: ['CTET', 'UPTET', 'REET', 'HTET', 'Super TET', 'KVS', 'NVS', 'DSSSB', 'EMRS', 'UGC NET'],
    stages: ['Paper 1', 'Paper 2'],
    sortOrder: 7,
  },
  {
    id: 'school',
    short: 'Class 8–12',
    name: 'Class 8–12 & Boards',
    subtitle: 'CBSE · ICSE · State Boards · Olympiad',
    daysLeft: 60,
    learners: '',
    subExams: ['Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', 'CBSE', 'ICSE', 'State Boards', 'NTSE', 'Olympiad'],
    stages: ['Boards', 'Foundation', 'Pre-Board'],
    sortOrder: 8,
  },
];

export const COHORTS = DEFAULT_TAXONOMY.map((t) => ({
  id: t.id,
  short: t.short,
  name: t.name,
  subtitle: t.subtitle,
  daysLeft: t.daysLeft,
  learners: t.learners,
}));

export async function getTaxonomy(): Promise<TaxonomyRecord[]> {
  const rows = await db
    .query(
      'SELECT id, short, name, subtitle, days_left, learners, sub_exams, stages, sort_order FROM exam_taxonomy ORDER BY sort_order ASC, name ASC',
    )
    .all() as {
    id: string;
    short: string;
    name: string;
    subtitle: string;
    days_left: number;
    learners: string;
    sub_exams: string;
    stages: string;
    sort_order: number;
  }[];
  if (rows.length === 0) return DEFAULT_TAXONOMY;
  return rows.map((r) => {
    let subExams: string[] = [];
    let stages: string[] = [];
    try {
      const s = JSON.parse(r.sub_exams);
      if (Array.isArray(s)) subExams = s.map((x) => String(x));
    } catch {}
    try {
      const st = JSON.parse(r.stages);
      if (Array.isArray(st)) stages = st.map((x) => String(x));
    } catch {}
    return {
      id: r.id,
      short: r.short,
      name: r.name,
      subtitle: r.subtitle,
      daysLeft: r.days_left,
      learners: r.learners,
      subExams,
      stages,
      sortOrder: r.sort_order,
    };
  });
}

// Seed default taxonomy once
if ((await db.query('SELECT COUNT(*) as c FROM exam_taxonomy').get() as { c: number }).c === 0) {
  const insert = db.query(
    'INSERT OR IGNORE INTO exam_taxonomy (id, short, name, subtitle, days_left, learners, sub_exams, stages, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
  );
  for (const t of DEFAULT_TAXONOMY) {
    await insert.run(
      t.id,
      t.short,
      t.name,
      t.subtitle,
      t.daysLeft,
      t.learners,
      JSON.stringify(t.subExams),
      JSON.stringify(t.stages),
      t.sortOrder,
    );
  }
}

// Add the new simulator categories once, preserving any admin edits.
if (!await getKv('simulator_categories_v1',false)) {
  for(const t of DEFAULT_TAXONOMY.slice(4)){
    await db.query('INSERT OR IGNORE INTO exam_taxonomy (id,short,name,subtitle,days_left,learners,sub_exams,stages,sort_order) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(t.id,t.short,t.name,t.subtitle,t.daysLeft,t.learners,JSON.stringify(t.subExams),JSON.stringify(t.stages),t.sortOrder);
  }
  await setKv('simulator_categories_v1',true);
}

// Populate comprehensive sub-exams & stages for built-in exam categories once, merging with any admin additions.
if (!await getKv('exam_subexams_v2', false)) {
  for (const t of DEFAULT_TAXONOMY) {
    const existing = await db
      .query('SELECT subtitle, sub_exams, stages FROM exam_taxonomy WHERE id = ?')
      .get(t.id) as { subtitle: string; sub_exams: string; stages: string } | null;
    if (!existing) {
      await db
        .query('INSERT OR IGNORE INTO exam_taxonomy (id,short,name,subtitle,days_left,learners,sub_exams,stages,sort_order) VALUES(?,?,?,?,?,?,?,?,?)')
        .run(t.id, t.short, t.name, t.subtitle, t.daysLeft, t.learners, JSON.stringify(t.subExams), JSON.stringify(t.stages), t.sortOrder);
      continue;
    }
    let curSubs: string[] = [];
    let curStages: string[] = [];
    try {
      const parsed = JSON.parse(existing.sub_exams);
      if (Array.isArray(parsed)) curSubs = parsed.map((x) => String(x));
    } catch {}
    try {
      const parsed = JSON.parse(existing.stages);
      if (Array.isArray(parsed)) curStages = parsed.map((x) => String(x));
    } catch {}
    const mergedSubs = [...new Set([...curSubs, ...t.subExams])].slice(0, 20);
    const mergedStages = [...new Set([...curStages, ...t.stages])].slice(0, 12);
    await db
      .query('UPDATE exam_taxonomy SET subtitle = ?, sub_exams = ?, stages = ? WHERE id = ?')
      .run(t.subtitle, JSON.stringify(mergedSubs), JSON.stringify(mergedStages), t.id);
  }
  await setKv('exam_subexams_v2', true);
}

// Add Class 8–12 (school & boards) category once without modifying other admin edits.
if (!await getKv('exam_school_v3', false)) {
  const school = DEFAULT_TAXONOMY.find((t) => t.id === 'school');
  if (school) {
    await db
      .query('INSERT OR IGNORE INTO exam_taxonomy (id,short,name,subtitle,days_left,learners,sub_exams,stages,sort_order) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(
        school.id,
        school.short,
        school.name,
        school.subtitle,
        school.daysLeft,
        school.learners,
        JSON.stringify(school.subExams),
        JSON.stringify(school.stages),
        school.sortOrder,
      );
  }
  await setKv('exam_school_v3', true);
}

export async function getKv<T>(key: string, fallback: T): Promise<T> {
  const row = await db.query('SELECT value FROM kv WHERE key = ?').get(key) as { value: string } | null;
  if (!row) return fallback;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}

export async function setKv(key: string, value: unknown): Promise<void> {
  await db.query(
    'INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run(key, JSON.stringify(value));
}

// Seed default KV values once
if (!await db.query('SELECT 1 FROM kv WHERE key = ?').get('announcement')) {
  await setKv('announcement', DEFAULT_ANNOUNCEMENT);
}
if (!await db.query('SELECT 1 FROM kv WHERE key = ?').get('policy')) {
  await setKv('policy', DEFAULT_POLICY);
}
