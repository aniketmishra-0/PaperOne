import { getBatchById, listBatches } from './batches';
import { purchasedCodes } from './payments';
import { freeBatch, offlineMs, paidAccess, purchaseRoutes } from './studyAccess';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { PDFDocument } from 'pdf-lib';
import { readFile, removeFile, storeFile } from './storage';
import { createHash } from 'node:crypto';
import { db } from './db';

const pathFor = (id: string) => 'materials/'+id+'.pdf';
const limit = 25 * 1024 * 1024;
await db.exec(`CREATE TABLE IF NOT EXISTS batch_pdfs (
  id TEXT PRIMARY KEY, batchId TEXT NOT NULL, subject TEXT NOT NULL, title TEXT NOT NULL,
  pages INTEGER NOT NULL, bytes INTEGER NOT NULL, sha256 TEXT NOT NULL, createdAt INTEGER NOT NULL,
  UNIQUE(batchId,subject,sha256)
)`);

export function materialRoutes(isAdmin: (c: Context) => boolean) {
  const routes = new Hono();
  routes.route('/purchases', purchaseRoutes(isAdmin, async (id) => {
    if (id === freeBatch) return false;
    const b = await getBatchById(id);
    return Boolean(b && b.price > 0);
  }));
  routes.get('/', async c => {
    const [access, unlocks, dynamicBatches] = await Promise.all([paidAccess(c), purchasedCodes(c), listBatches()]);
    for(const id of Object.keys(unlocks))access.add(id);
    const admin = isAdmin(c);
    const {batchId = '', subject = ''} = c.req.query();
    const materials = await db.query(`SELECT * FROM batch_pdfs WHERE (?='' OR batchId=?)
      AND (?='' OR subject=?) ORDER BY createdAt DESC`).all(batchId,batchId,subject,subject);
    c.header('Cache-Control','no-store');
    const now=Date.now();
    const visible=(materials as {batchId:string}[]).filter(m=>admin || m.batchId===freeBatch || access.has(m.batchId));
    return c.json({batches: dynamicBatches, unlocks, materials:visible, access:[...access], now, offlineUntil:now+offlineMs});
  });
  routes.get('/:id/file', async c => {
    const row = await db.query('SELECT id,batchId FROM batch_pdfs WHERE id=?').get(c.req.param('id')) as {id:string,batchId:string}|null;
    if (!row) return c.notFound();
    if(row.batchId!==freeBatch && !(await paidAccess(c)).has(row.batchId))
      return c.json({error:'Verified purchase required for this batch.'},403,{'Cache-Control':'no-store'});
    const file = await readFile(pathFor(row.id));
    if (!file) return c.notFound();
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
    if (!(await getBatchById(batchId || ''))?.subjects.includes(subject))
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
    await storeFile(pathFor(id),'application/pdf',bytes,['Batches',batchId,subject]);
    const result = await db.query('INSERT OR IGNORE INTO batch_pdfs VALUES (?,?,?,?,?,?,?,?)')
        .run(id,batchId,subject,title,pages,bytes.length,sha256,createdAt);
    if (!result.changes) {
      await removeFile(pathFor(id));
      return c.json({error:'This PDF is already published for this batch and subject.'},409);
    }
    return c.json({material},201);
  });
  // Renaming a PDF never changes its storage path, offline ID or purchase scope.
  routes.patch('/:id',bodyLimit({maxSize:4096}),async c=>{
    const body=await c.req.json().catch(()=>null);
    const title=typeof body?.title==='string'?body.title.trim():'';
    if(!title||title.length>120||/[\x00-\x1f]/.test(title)||typeof body.original!=='string')
      return c.json({error:'Enter a title of 1–120 characters.'},400);
    const result=await db.query('UPDATE batch_pdfs SET title=? WHERE id=? AND title=?')
      .run(title,c.req.param('id'),body.original);
    if(!result.changes)return c.json({error:'This PDF changed. Refresh materials and try again.'},409);
    return c.json({ok:true});
  });
  routes.delete('/:id', async c => {
    const row = await db.query('SELECT id FROM batch_pdfs WHERE id=?').get(c.req.param('id')) as {id:string}|null;
    if (!row) return c.json({error:'PDF not found.'},404);
    await removeFile(pathFor(row.id));
    await db.query('DELETE FROM batch_pdfs WHERE id=?').run(row.id);
    return c.json({ok:true});
  });
  return routes;
}
