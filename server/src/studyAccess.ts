import { Hono, type Context } from 'hono';
import { randomBytes, createHash, randomInt } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { db, uploadsDir } from './db';

// A public demo PIN cannot authorize publication or purchase approvals.
export function adminPin() {
  const configured = process.env.ADMIN_PIN?.trim();
  if (configured && configured !== '2027') return configured;
  const path = join(dirname(uploadsDir), 'admin-pin.txt');
  if (!existsSync(path)) {
    const pin = Array.from({length:4},()=>String(randomInt(1000,10000))).join('');
    writeFileSync(path, pin+'\n', {mode:0o600,flag:'wx'});
  }
  const pin = readFileSync(path,'utf8').trim();
  if (!pin || pin==='2027') throw Error('Configure a private ADMIN_PIN');
  return pin;
}

export const freeBatch = 'revision-free';
export const offlineMs = 24*60*60*1000;
await db.exec(`CREATE TABLE IF NOT EXISTS study_purchases (
  id TEXT PRIMARY KEY, batchId TEXT NOT NULL, email TEXT NOT NULL,
  reference TEXT NOT NULL UNIQUE, digest TEXT NOT NULL UNIQUE,
  createdAt INTEGER NOT NULL, revokedAt INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS study_active ON study_purchases(email,batchId)
  WHERE revokedAt IS NULL;`);
const digest = (code:string)=>createHash('sha256').update(code).digest('hex');
const newCode = ()=>randomBytes(24).toString('base64url');

export async function paidAccess(c:Context) {
  const allowed = new Set<string>();
  let email;
  try { email=decodeURIComponent(c.req.header('x-study-email')||'').trim().toLowerCase(); }
  catch { return allowed; }
  if (!email) return allowed;
  const codes = (c.req.header('x-study-access')||'').split(',').slice(0,10);
  const tokens=codes.filter(code=>/^[A-Za-z0-9_-]{32}$/.test(code)).map(digest);
  if (!tokens.length) return allowed;
  const mode=process.env.RAZORPAY_KEY_ID?.startsWith('rzp_live_')?'live':'test';
  const placeholders=tokens.map(()=>'?').join(',');
  const grants=await db.query(`SELECT p.batchId FROM study_purchases p LEFT JOIN payment_orders o ON p.id=o.id
    WHERE p.email=? AND p.digest IN (${placeholders}) AND p.revokedAt IS NULL AND (o.id IS NULL OR o.mode=?)`)
    .all(email,...tokens,mode);
  for (const grant of grants) allowed.add(String(grant.batchId));
  return allowed;
}

export function purchaseRoutes(
  isAdmin:(c:Context)=>boolean,
  paidIds:Set<string> | ((id:string)=>Promise<boolean>),
){
  const isAllowed = async (id:unknown) => {
    if (typeof id !== 'string' || !id) return false;
    return typeof paidIds === 'function' ? await paidIds(id) : paidIds.has(id);
  };
  const routes = new Hono();
  routes.use('*',async(c,next)=>{
    c.header('Cache-Control','no-store');
    if(!isAdmin(c))return c.json({error:'Admin login required.'},401);
    await next();
  });
  routes.get('/',async c =>{
    const batchId=c.req.query('batchId')||'';
    const purchases=await db.query(`SELECT id,batchId,email,reference,createdAt,
      (SELECT mode FROM payment_orders WHERE id=study_purchases.id) AS gateway FROM study_purchases
      WHERE batchId=? AND revokedAt IS NULL ORDER BY createdAt DESC`).all(batchId);
    return c.json({purchases});
  });
  routes.post('/',async c=>{
    const data=await c.req.json().catch(()=>null);
    const email=typeof data?.email==='string'?data.email.trim().toLowerCase():'';
    const reference=typeof data?.reference==='string'?data.reference.trim():'';
    if(reference.toLowerCase().startsWith('razorpay:')||!(await isAllowed(data?.batchId))||data?.confirmed!==true||
       !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||
       !/^[^\x00-\x1f]{3,100}$/.test(reference))
      return c.json({error:'Check the paid batch, buyer email and payment reference. Confirm payment first.'},400);
    const code=newCode(), id=crypto.randomUUID();
    const saved=await db.query(`INSERT OR IGNORE INTO study_purchases
      (id,batchId,email,reference,digest,createdAt) VALUES (?,?,?,?,?,?)`)
      .run(id,data.batchId,email,reference,digest(code),Date.now());
    if(!saved.changes)return c.json({error:'Payment reference already used or buyer already has access.'},409);
    return c.json({id,code},201);
  });
  routes.post('/:id/replace',async c =>{
    if(await db.query('SELECT id FROM payment_orders WHERE id=?').get(c.req.param('id')))
      return c.json({error:'Online purchases restore automatically. No code required.'},400);
    const code=newCode();
    const row=await db.query('UPDATE study_purchases SET digest=? WHERE id=? AND revokedAt IS NULL')
      .run(digest(code),c.req.param('id'));
    return row.changes?c.json({code}):c.json({error:'No active purchase.'},404);
  });
  routes.delete('/:id',async c =>{
    const row=await db.query('UPDATE study_purchases SET revokedAt=? WHERE id=? AND revokedAt IS NULL')
      .run(Date.now(),c.req.param('id'));
    return row.changes?c.json({ok:true}):c.json({error:'No active purchase.'},404);
  });
  return routes;
}
