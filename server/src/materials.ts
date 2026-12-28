import { batches } from './batches';
import { purchasedCodes } from './payments';
import { freeBatch, offlineMs, paidAccess, purchaseRoutes } from './studyAccess';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { PDFDocument } from 'pdf-lib';
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { db, uploadsDir } from './db';

const dir = join(uploadsDir, 'materials');
mkdirSync(dir, {recursive:true});
const pathFor = (id: string) => join(dir, id + '.pdf');
const limit = 25 * 1024 * 1024;
db.exec(`CREATE TABLE IF NOT EXISTS batch_pdfs (
  id TEXT PRIMARY KEY, batchId TEXT NOT NULL, subject TEXT NOT NULL, title TEXT NOT NULL,
  pages INTEGER NOT NULL, bytes INTEGER NOT NULL, sha256 TEXT NOT NULL, createdAt INTEGER NOT NULL,
  UNIQUE(batchId,subject,sha256)
)`);

export function materialRoutes(isAdmin: (c: Context) => boolean) {
  const routes = new Hono();
  routes.route('/purchases', purchaseRoutes(isAdmin, new Set(batches.map(b=>b.id).filter(id=>id!==freeBatch))));
  routes.get('/', c => {
    const access = paidAccess(c);
    const unlocks=purchasedCodes(c);
    for(const id of Object.keys(unlocks))access.add(id);
    const admin = isAdmin(c);
    const {batchId = '', subject = ''} = c.req.query();
    const materials = db.query(`SELECT * FROM batch_pdfs WHERE (?='' OR batchId=?)
      AND (?='' OR subject=?) ORDER BY createdAt DESC`).all(batchId,batchId,subject,subject);
    c.header('Cache-Control','no-store');
    const now=Date.now();
    const visible=(materials as {batchId:string}[]).filter(m=>admin || m.batchId===freeBatch || access.has(m.batchId));
    return c.json({batches, unlocks, materials:visible, access:[...access], now, offlineUntil:now+offlineMs});
  });
  routes.get('/:id/file', async c => {
    const row = db.query('SELECT id,batchId FROM batch_pdfs WHERE id=?').get(c.req.param('id')) as {id:string,batchId:string}|null;
    if (!row) return c.notFound();
    if(row.batchId!==freeBatch && !paidAccess(c).has(row.batchId))
      return c.json({error:'Verified purchase required for this batch.'},403,{'Cache-Control':'no-store'});
    const file = Bun.file(pathFor(row.id));
    if (!await file.exists()) return c.notFound();
    return new Response(file, {headers:{
      'Content-Type':'application/pdf', 'Content-Disposition':'inline; filename="'+row.id+'.pdf"',
      'X-Content-Type-Options':'nosniff', 'Cache-Control':'private, no-store',
      'Content-Security-Policy':"sandbox; default-src 'none'",
    }});
  });
  routes.use('*', async (c,next) => {
    if (!isAdmin(c)) return c.json({error:'Invalid admin PIN.'},401);
    await next();
  });
  routes.post('/', bodyLimit({maxSize:limit,onError:c=>c.json({error:'Choose a PDF up to 25 MB.'},413)}), async c => {
    const {batchId,subject} = c.req.query();
    const title = (c.req.query('title') || '').trim();
    if (!batches.find(b=>b.id===batchId)?.subjects.includes(subject))
      return c.json({error:'Select a valid batch and subject.'},400);
    if (!title || title.length > 120 || /[\x00-\x1f]/.test(title))
      return c.json({error:'Enter a title of 1–120 characters.'},400);
    if (c.req.header('content-type')?.split(';')[0] !== 'application/pdf')
      return c.json({error:'Only PDF files are supported.'},415);
    const bytes = Buffer.from(await c.req.arrayBuffer());
    if (bytes.length>limit) return c.json({error:'Choose a PDF up to 25 MB.'},413);
    let pages: number;
    try {
      if (bytes.subarray(0,5).toString()!=='%PDF-' || !bytes.subarray(-2048).includes('%%EOF')) throw Error();
      const doc = await PDFDocument.load(bytes,{updateMetadata:false});
      pages = doc.getPageCount();
      if (!pages || pages !== doc.getPages().length) throw Error();
    } catch {
      return c.json({error:'Choose a readable PDF without a password.'},422);
    }
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const id = crypto.randomUUID(), createdAt = Date.now();
    const material = {id,batchId,subject,title,pages,bytes:bytes.length,sha256,createdAt};
    try {
      await Bun.write(pathFor(id),bytes);
      const result = db.query('INSERT OR IGNORE INTO batch_pdfs VALUES (?,?,?,?,?,?,?,?)')
        .run(id,batchId,subject,title,pages,bytes.length,sha256,createdAt);
      if (!result.changes) {
        rmSync(pathFor(id),{force:true});
        return c.json({error:'This PDF is already published for this batch and subject.'},409);
      }
    } catch (err) {
      rmSync(pathFor(id),{force:true});
      throw err;
    }
    return c.json({material},201);
  });
  routes.delete('/:id', c => {
    const row = db.query('SELECT id FROM batch_pdfs WHERE id=?').get(c.req.param('id')) as {id:string}|null;
    if (!row) return c.json({error:'PDF not found.'},404);
    rmSync(pathFor(row.id),{force:true});
    db.query('DELETE FROM batch_pdfs WHERE id=?').run(row.id);
    return c.json({ok:true});
  });
  return routes;
}
