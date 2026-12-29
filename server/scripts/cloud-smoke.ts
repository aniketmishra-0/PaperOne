// Isolated provider simulation. No request reaches real accounts.
import assert from 'node:assert/strict';
import { Database } from 'bun:sqlite';
import { PDFDocument } from 'pdf-lib';
import { unseal } from '../src/backupCodec';
Object.assign(process.env,{
  PAPERONE_CLOUD:'1', TURSO_DATABASE_URL:'libsql://fixture.turso.io', TURSO_AUTH_TOKEN:'fixture',
  GOOGLE_CLIENT_ID:'id', GOOGLE_CLIENT_SECRET:'secret', GOOGLE_REFRESH_TOKEN:'refresh',
  GOOGLE_DRIVE_FOLDER_ID:'root', ADMIN_PIN:crypto.randomUUID(), BACKUP_KEY:'aa'.repeat(32),
  GOOGLE_SECOND_REFRESH_TOKEN:'second-refresh', GOOGLE_SECOND_FOLDER_ID:'second-root',
  OPENROUTER_MODEL:'openrouter/free',OPENROUTER_VISION_MODEL:'openrouter/free',
  RAZORPAY_KEY_ID:'',RAZORPAY_KEY_SECRET:'',RAZORPAY_WEBHOOK_SECRET:'',
});

const sql = new Database(':memory:');
const files = new Map<string, Buffer>();
let downloads = 0;
let refreshes = 0;
let sharedDestination = false;
let primaryFull = false;
const overflow=new Set<string>();
const folders:string[]=[];
const dump = 'CREATE TABLE published_tests(id); CREATE TABLE study_purchases(id);';
globalThis.fetch = (async (input:RequestInfo|URL, init?:RequestInit) => {
  const req=new Request(input,init);
  const url=new URL(req.url);
  if (url.hostname==='fixture.turso.io') {
    assert.equal(url.protocol,'https:');
    assert.equal(req.headers.get('authorization'),'Bearer fixture');
    if (url.pathname==='/dump') return new Response(dump);
    assert.equal(url.pathname,'/v2/pipeline');
    const {requests}=await req.json() as any;
    return Response.json({baton:null,results:requests.map(({type,sql:batch,stmt}:any)=>{
      const response:any={type};
      if(type==='sequence') sql.exec(batch);
      else if(type==='execute'){
        const q=sql.query(stmt.sql);
        const args=stmt.args.map(({type,value}:any)=>type==='integer'?Number(value):value??null);
        const rows=q.values(...args) || [];
        response.result={cols:q.columnNames.map(name=>({name})),rows:rows.map(row=>row.map(v=>
          v===null?{type:'null'}:{type:typeof v==='number'?'integer':'text',value:String(v)})),
          affected_row_count:(sql.query('SELECT changes() AS n').get() as any).n};
      }else assert.equal(type,'close');
      return {type:'ok',response};
    })});
  }
  if(url.hostname==='oauth2.googleapis.com'){
    refreshes++;
    const token=new URLSearchParams(await req.text()).get('refresh_token');
    assert(token==='refresh'||token==='second-refresh');
    return Response.json({access_token:token==='refresh'?'access':'second-access',expires_in:3600});
  }
  assert.equal(url.hostname,'www.googleapis.com');
  const second=req.headers.get('authorization')==='Bearer second-access';
  if (!second) assert.equal(req.headers.get('authorization'),'Bearer access');
  if (primaryFull && !second && url.searchParams.has('uploadType')) {
    return Response.json({error:{errors:[{reason:'storageQuotaExceeded'}]}},{status:403});
  }
  if(url.searchParams.has('q')) return Response.json({files:[]});
  if (req.method==='GET' && url.searchParams.get('fields')?.includes('ownedByMe')) {
    return Response.json({mimeType:'application/vnd.google-apps.folder',
      shared:sharedDestination,ownedByMe:true,trashed:false});
  }
  if (url.searchParams.get('uploadType')==='resumable') {
    return new Response(null,{headers:{location:'https://www.googleapis.com/upload/session'}});
  }
  if (url.pathname==='/upload/session') {
    assert.equal(req.method,'PUT');
    return Response.json({id:'large',size:(await req.arrayBuffer()).byteLength});
  }
  if(url.searchParams.has('uploadType')) {
    const body=Buffer.from(await req.arrayBuffer());
    const start=body.indexOf('\r\n\r\n',body.indexOf('\r\n\r\n')+4)+4;
    const bytes=body.subarray(start,body.lastIndexOf('\r\n--'));
    const id=crypto.randomUUID();
    if (second) overflow.add(id);
    files.set(id,bytes);
    return Response.json({id,size:bytes.length});
  }
  if(req.method==='POST'){
    folders.push((await req.json() as any).name);
    return Response.json({id:crypto.randomUUID()});
  }
  const id=url.pathname.split('/').pop()!;
  assert.equal(second,overflow.has(id));
  if(req.method==='PATCH'){
    assert.equal((await req.json() as any).trashed,true);
    files.delete(id);
    return Response.json({id});
  }
  downloads++;
  return new Response(files.get(id));
}) as typeof fetch;
const {default:server}=await import('../src/index');
const request=(path:string,init?:RequestInit)=>server.fetch(new Request('http://localhost'+path,init));
const headers={'x-admin-pin':process.env.ADMIN_PIN!};
assert.equal((await (await request('/api/health')).json() as any).cloud,true);
const {DEFAULT_TAXONOMY}=await import('../src/db');
const {taxonomy}=await (await request('/api/bootstrap')).json() as {taxonomy:{id:string}[]};
assert.deepEqual(taxonomy.map(t=>t.id),DEFAULT_TAXONOMY.map(t=>t.id));
assert.equal((await request('/api/flags')).status,401);
assert.equal((await request('/api/flags',{headers})).status,200);
const pdf=await PDFDocument.create();
pdf.addPage();
const bytes=await pdf.save();
const upload=(id:string)=>request('/api/materials?subject=Physics&batchId='+id+'&title=Cloud',{
  method:'POST',headers:{...headers,'Content-Type':'application/pdf'},body:bytes,
});
const paid=await upload('lakshya-jee');
assert.equal(paid.status,201);
const paidId=(await paid.json() as any).material.id;
assert.equal((await request('/api/materials/'+paidId+'/file')).status,403);
assert.equal(downloads,0);
const free=(await (await upload('sprint-free')).json() as any).material;
assert.equal((await upload('sprint-free')).status,409);
assert.equal(files.size,2);
const copy=await request('/api/materials/'+free.id+'/file');
assert.deepEqual(new Uint8Array(await copy.arrayBuffer()),bytes);
assert.equal((await request('/api/materials/'+free.id,{method:'DELETE',headers})).status,200);
assert.equal(files.size,1);
assert.deepEqual(folders,['Batches','lakshya-jee','Physics','sprint-free','Physics']);
const image=await request('/api/upload',{method:'POST',headers,body:JSON.stringify({dataUrl:'data:image/png;base64,QUJD'})});
const img=await request((await image.json() as any).url);
assert.equal(img.headers.get('content-type'),'image/png');
assert.equal(await img.text(),'ABC');
const {backup}=await import('../src/backup');
await backup();
await backup();
assert.equal(files.size,4);
assert.equal(overflow.size,1);
assert.equal(unseal([...files.values()].at(-1)!,process.env.BACKUP_KEY!).toString(),dump);
const {drive}=await import('../src/drive');
sharedDestination=true;
await assert.rejects(
  drive!.put(['Batches','lakshya-jee','Physics'],'private.pdf','application/pdf',bytes),
  /private, active Drive folder/
);
assert.equal(files.size,4);
sharedDestination=false;
assert.equal(await drive!.put(['Batches'],'large.pdf','application/pdf',new Uint8Array(6*1024*1024)),'large');
assert.equal(refreshes,2);
const {storeFile,readFile,removeFile}=await import('../src/storage');
primaryFull=true;
await storeFile('materials/spill.pdf','application/pdf',bytes,['Batches']);
assert.equal(overflow.size,2);
primaryFull=false;
assert.deepEqual(new Uint8Array(await new Response(await readFile('materials/spill.pdf')).arrayBuffer()),bytes);
await removeFile('materials/spill.pdf');
assert.equal(files.size,4);
assert.equal(await readFile('materials/spill.pdf'),null);
const {setKv,getKv}=await import('../src/db');
await setKv('backup_day','');
await setKv('backup_day_second','');
primaryFull=true;
await assert.rejects(backup(),/backup failed/);
assert.equal(await getKv('backup_day',''),'');
assert.ok(await getKv('backup_day_second',''));
primaryFull=false;
await backup();
assert.equal(files.size,6);
console.log('Cloud simulation passed.');
