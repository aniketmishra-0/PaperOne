import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const dbPath =
  process.env.DB_PATH?.trim() ||
  join(import.meta.dir, '..', 'data', 'softprep.sqlite');
export const uploadsDir = join(dirname(dbPath), 'uploads');
mkdirSync(dirname(dbPath), { recursive: true });
mkdirSync(uploadsDir, { recursive: true });

export const db = new Database(dbPath, { create: true });

db.exec(`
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
for (const [col, def] of testColumns) {
  try {
    db.exec(`ALTER TABLE published_tests ADD COLUMN ${col} ${def}`);
  } catch {
    // Column already exists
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
    subExams: ['UG'],
    stages: ['Full Syllabus', 'Class 11', 'Class 12'],
    sortOrder: 2,
  },
  {
    id: 'ssc',
    short: 'SSC',
    name: 'SSC Exams',
    subtitle: 'CGL · CHSL · MTS · CPO · GD',
    daysLeft: 72,
    learners: '18.5L',
    subExams: ['CGL', 'CHSL', 'MTS', 'CPO', 'GD', 'Steno'],
    stages: ['Tier 1', 'Tier 2'],
    sortOrder: 3,
  },
  {
    id: 'upsc',
    short: 'UPSC',
    name: 'UPSC CSE',
    subtitle: 'Prelims & Mains',
    daysLeft: 151,
    learners: '9.4L',
    subExams: ['CSE', 'CDS', 'CAPF'],
    stages: ['Prelims GS', 'CSAT', 'Mains'],
    sortOrder: 4,
  },
  {id:'banking',short:'Banking',name:'Banking',subtitle:'Sectional practice',daysLeft:90,learners:'',subExams:['IBPS PO'],stages:['Prelims'],sortOrder:5},
  {id:'railway',short:'Railway',name:'Railway',subtitle:'Computer based practice',daysLeft:90,learners:'',subExams:['NTPC'],stages:['CBT 1'],sortOrder:6},
];

export const COHORTS = DEFAULT_TAXONOMY.map((t) => ({
  id: t.id,
  short: t.short,
  name: t.name,
  subtitle: t.subtitle,
  daysLeft: t.daysLeft,
  learners: t.learners,
}));

export function getTaxonomy(): TaxonomyRecord[] {
  const rows = db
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
if ((db.query('SELECT COUNT(*) as c FROM exam_taxonomy').get() as { c: number }).c === 0) {
  const insert = db.query(
    'INSERT INTO exam_taxonomy (id, short, name, subtitle, days_left, learners, sub_exams, stages, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
  );
  for (const t of DEFAULT_TAXONOMY) {
    insert.run(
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
if (!getKv('simulator_categories_v1',false)) {
  for(const t of DEFAULT_TAXONOMY.slice(4)){
    db.query('INSERT OR IGNORE INTO exam_taxonomy (id,short,name,subtitle,days_left,learners,sub_exams,stages,sort_order) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(t.id,t.short,t.name,t.subtitle,t.daysLeft,t.learners,JSON.stringify(t.subExams),JSON.stringify(t.stages),t.sortOrder);
  }
  setKv('simulator_categories_v1',true);
}

export function getKv<T>(key: string, fallback: T): T {
  const row = db.query('SELECT value FROM kv WHERE key = ?').get(key) as { value: string } | null;
  if (!row) return fallback;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}

export function setKv(key: string, value: unknown): void {
  db.query(
    'INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run(key, JSON.stringify(value));
}

// Seed default KV values once
if (!db.query('SELECT 1 FROM kv WHERE key = ?').get('announcement')) {
  setKv('announcement', DEFAULT_ANNOUNCEMENT);
}
if (!db.query('SELECT 1 FROM kv WHERE key = ?').get('policy')) {
  setKv('policy', DEFAULT_POLICY);
}
if ((db.query('SELECT COUNT(*) as c FROM flagged_attempts').get() as { c: number }).c === 0) {
  const now = new Date().toISOString();
  db.query(
    'INSERT INTO flagged_attempts (name, email, test_title, reason, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run('Rohan K.', 'rohan.k@gmail.com', 'JEE Main Live Test #08', '3 Tab Switches (Auto-Submitted)', now);
  db.query(
    'INSERT INTO flagged_attempts (name, email, test_title, reason, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run('Vivek M.', 'vivek.m@gmail.com', 'SSC CGL Rapid Mock #14', 'Screenshot Attempt (PrintScreen)', now);
}
