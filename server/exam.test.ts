import { test, expect, afterAll } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHmac, generateKeyPairSync, sign } from 'node:crypto';

const tmp = mkdtempSync(join(tmpdir(), 'softprep-test-'));
// Never use a developer's remote database, payment credentials or Drive in tests.
for (const key of Object.keys(process.env)) {
  if (/^(GOOGLE_|TURSO_|PAPERONE_CLOUD|SPACE_ID)/.test(key)) delete process.env[key];
}
delete process.env.PAPERONE_REDIS_URL;
process.env.DB_PATH = join(tmp, 'qa.sqlite');
process.env.OPENROUTER_API_KEY = 'mock';
process.env.ADMIN_PIN = crypto.randomUUID();
process.env.RAZORPAY_KEY_ID = 'rzp_test_localtests';
process.env.RAZORPAY_KEY_SECRET = crypto.randomUUID();
process.env.RAZORPAY_WEBHOOK_SECRET = crypto.randomUUID();
const { default: server } = await import('./src/index');
afterAll(() => {
  rmSync(tmp, { recursive: true, force: true });
});

async function post(path: string, body: unknown) {
  return server.fetch(new Request('http://localhost/api/' + path, {
    method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify(body)
  }));
}
function account() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const participant = Buffer.from(publicKey.export({format:'jwk'}).x!, 'base64url').toString('base64');
  return (answer: number) => {
    const message = JSON.stringify({ purpose:'softprep-standings-v1', issued:Date.now(),
      testId:'jee-simulator-01', responses:[answer] });
    return { participant, message, signature: sign(null, Buffer.from(message), privateKey).toString('base64') };
  };
}
test('Real exam rankings use a single best score per account and grade on the server', async () => {
  const a = account(), b = account();
  expect((await post('standings', {...a(6), signature:''})).status).toBe(401);
  expect(await (await post('standings', a(6))).json()).toMatchObject({total:1, rank:1, best:4});
  expect(await (await post('standings', b(3))).json()).toMatchObject({total:2, rank:2, best:-1});
  expect(await (await post('standings', a(1))).json()).toMatchObject({total:2, rank:1, best:4});
  expect(await (await post('standings', b(6))).json()).toMatchObject({total:2, rank:1, best:4});
});

test('Practice hint passes image content only to a mocked image provider', async () => {
  const original = globalThis.fetch;
  const image = 'data:image/png;base64,iVBORw0KGgo=';
  let content;
  let identity;
  try {
    globalThis.fetch = (async (_, init) => {
      const messages = JSON.parse(String(init?.body)).messages;
      content = messages.at(-1).content;
      identity = messages[0].content;
      return Response.json({ choices:[{ message:{content:'Hint'} }] });
    }) as typeof fetch;
    const messages = [{role:'user',content:'Please give a hint'}];
    expect((await post('ai/chat',{messages,images:['bad']})).status).toBe(400);
    expect(await (await post('ai/chat',{messages,images:[image]})).json()).toMatchObject({reply:'Hint'});
    expect(identity).toContain('You are OneAI');
    expect(identity).toContain('PaperOne');
    expect(content).toEqual([{type:'text',text:messages[0].content},{type:'image_url',image_url:{url:image}}]);
  } finally {
    globalThis.fetch = original;
  }
});

test('PDF publication validates admin, document, batch and subject and scopes duplicates', async () => {
  const bytes = await Bun.file(join(import.meta.dir,'../assets/notes/n-1.pdf')).arrayBuffer();
  const base = 'http://localhost/api/materials';
  const headers = {'x-admin-pin':process.env.ADMIN_PIN?.trim() || '2027'};
  const upload = (batchId='lakshya-jee',subject='Physics',body=bytes,admin=true) =>
    server.fetch(new Request(base+'?'+new URLSearchParams({batchId,subject,title:'Unit 1 · गति'}),{
      method:'POST', headers:{'Content-Type':'application/pdf',...(admin?headers:{})}, body
    }));
  expect((await upload(undefined,undefined,bytes,false)).status).toBe(401);
  expect((await upload('lakshya-jee','Biology')).status).toBe(400);
  expect((await upload('unknown')).status).toBe(400);
  expect((await upload(undefined,undefined,new TextEncoder().encode('%PDF-1.0\n%%EOF').buffer)).status).toBe(422);
  const res=await upload();
  expect(res.status).toBe(201);
  const {material}=await res.json() as any;
  expect(material.pages).toBe(2);
  expect((await upload()).status).toBe(409);
  const otherBatch = await upload('arjuna-neet');
  expect(otherBatch.status).toBe(201);
  const otherId = (await otherBatch.json() as any).material.id;
  const list=await server.fetch(new Request(base+'?batchId=lakshya-jee&subject=Physics',{headers}));
  expect((await list.json() as any).materials).toEqual([material]);
  const file=base+'/'+material.id;
  const buyer={email:'student@example.com',batchId:'lakshya-jee',confirmed:true,reference:'paid-order-1'};
  const grant=(data=buyer,h:Record<string,string>=headers)=>server.fetch(new Request(base+'/purchases',{method:'POST',headers:h,body:JSON.stringify(data)}));
  const view=async(h:Record<string,string>={})=>(await (await server.fetch(new Request(base,{headers:h}))).json() as any).materials;
  expect((await grant(buyer,{})).status).toBe(401);
  expect((await grant(buyer,{'x-admin-pin':'2027'})).status).toBe(401);
  expect((await grant({...buyer,confirmed:false})).status).toBe(400);
  expect(await view()).toEqual([]);
  expect((await server.fetch(new Request(file+'/file'))).status).toBe(403);
  const {id,code}=await (await grant()).json() as any;
  expect((await grant()).status).toBe(409);
  const auth={'x-study-email':buyer.email,'x-study-access':code};
  expect(await view({...auth,'x-study-email':'other@example.com'})).toEqual([]);
  expect(await view(auth)).toEqual([material]);
  expect((await server.fetch(new Request(base+'/'+otherId+'/file',{headers:auth}))).status).toBe(403);
  expect((await server.fetch(new Request(base+'/purchases?batchId=lakshya-jee',{headers:auth}))).status).toBe(401);
  const pdf=await server.fetch(new Request(file+'/file',{headers:auth}));
  expect(pdf.headers.get('Content-Type')).toBe('application/pdf');
  expect(await pdf.arrayBuffer()).toEqual(bytes);
  const orderUrl=base+'/purchases/'+id;
  const replaced=await (await server.fetch(new Request(orderUrl+'/replace',{method:'POST',headers}))).json() as any;
  expect(await view(auth)).toEqual([]);
  auth['x-study-access']=replaced.code;
  expect(await view(auth)).toEqual([material]);
  expect((await server.fetch(new Request(orderUrl,{method:'DELETE',headers}))).status).toBe(200);
  expect(await view(auth)).toEqual([]);
  expect((await server.fetch(new Request(file+'/file',{headers:auth}))).status).toBe(403);
  const free=await (await upload('sprint-free')).json() as any;
  expect(await view()).toEqual([free.material]);
  expect((await server.fetch(new Request(base+'/'+free.material.id+'/file'))).status).toBe(200);
  expect((await server.fetch(new Request(file,{method:'DELETE'}))).status).toBe(401);
  expect((await server.fetch(new Request(file,{method:'DELETE',headers}))).status).toBe(200);
  expect((await server.fetch(new Request(file+'/file'))).status).toBe(404);
});

test('Razorpay validates the owner, price, capture, replay, restoration, interrupted orders and refund', async()=>{
  const original=globalThis.fetch;
  const orders=new Map<string,any>(), payments=new Map<string,any>();
  const purchase='lakshya-jee', email='gateway@example.test';
  const sign=(s:string,isWebhook=false)=>createHmac('sha256',isWebhook?process.env.RAZORPAY_WEBHOOK_SECRET!:process.env.RAZORPAY_KEY_SECRET!).update(s).digest('hex');
  function gateway(path:string,data:unknown,token=''){
    return server.fetch(new Request('http://localhost/api/payments/'+path,{
      method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(data)
    }));
  }
  async function login(email:string,create=true){
    const res=await gateway('session',{email,password:'local-test-password',create});
    expect(res.status).toBe(200);
    return (await res.json() as any).token as string;
  }
  async function library(token:string,owner=email){
    const res=await server.fetch(new Request('http://localhost/api/materials',{headers:{authorization:'Bearer '+token,'x-study-email':owner}}));
    return await res.json() as any;
  }
  function notify(payment:any,correct=true,event='payment.captured'){
    const body=JSON.stringify({event,payload:{payment:{entity:payment}}});
    return server.fetch(new Request('http://localhost/api/payments/webhook',{method:'POST',body,headers:{'x-razorpay-signature':correct?sign(body,true):'invalid'}}));
  }
  globalThis.fetch=(async(url:string,opts:RequestInit)=>{
    if(!url.startsWith('https://api.razorpay.com/v1/'))throw Error('Unexpected URL');
    const path=url.split('/v1/')[1];
    if(path==='orders'){
      const order={...JSON.parse(String(opts.body)),id:'order_test'+orders.size};
      orders.set(order.id,order);
      return Response.json(order);
    }
    if(path.startsWith('orders/'))return Response.json({items:[...payments.values()].filter(p=>p.order_id===path.split('/')[1])});
    return Response.json(payments.get(path.split('/')[1]));
  }) as typeof fetch;
  try{
    expect((await gateway('order',{batchId:purchase})).status).toBe(401);
    const token=await login(email);
    expect((await gateway('session',{email,password:'wrong-password',create:true})).status).toBe(401);
    const other=await login('not-buyer@example.test');
    expect((await gateway('order',{batchId:'sprint-free'},token)).status).toBe(400);
    const order=await (await gateway('order',{batchId:purchase,amount:1,email:'someone@example.com'},token)).json() as any;
    expect(order.amount).toBe(420000);
    expect(order.currency).toBe('INR');
    const retry=await (await gateway('order',{batchId:purchase},token)).json() as any;
    expect(retry.orderId).toBe(order.orderId);
    expect(orders.size).toBe(1);
    const p={id:'pay_abc123',order_id:order.orderId,amount:order.amount,currency:'INR',status:'authorized',captured:false,amount_refunded:0};
    payments.set(p.id,p);
    const callback={orderId:order.orderId,paymentId:p.id,signature:sign(order.orderId+'|'+p.id)};
    expect((await gateway('verify',callback,other)).status).toBe(403);
    expect((await gateway('verify',{...callback,signature:'wrong'},token)).status).toBe(403);
    expect((await notify(p,false)).status).toBe(401);
    expect((await (await gateway('verify',callback,token)).json() as any).state).toBe('pending');
    expect((await library(token)).access).toEqual([]);
    p.status='captured';p.captured=true;
    for(const patch of [{amount:1},{currency:'USD'},{order_id:'order_other'}]){
      payments.set(p.id,{...p,...patch});
      expect((await gateway('verify',callback,token)).status).toBe(502);
      expect((await library(token)).access).toEqual([]);
    }
    payments.set(p.id,p);
    expect((await gateway('verify',callback,token)).status).toBe(200);
    expect((await notify(p)).status).toBe(200);
    expect((await notify(p)).status).toBe(200);
    const verified=await library(token);
    expect(verified.access).toEqual([purchase]);
    expect(verified.unlocks[purchase]).toHaveLength(32);
    expect((await library(other)).access).toEqual([]);
    expect((await library(token,'someone@example.com')).access).toEqual([]);
    expect((await (await gateway('order',{batchId:purchase},token)).json() as any).state).toBe('existing');
    await gateway('logout',{},token);
    expect((await library(token)).access).toEqual([]);
    const restored=await login(email,false);
    expect((await library(restored)).unlocks).toEqual(verified.unlocks);
    p.status='refunded';p.amount_refunded=p.amount;
    expect((await notify(p,true,'refund.processed')).status).toBe(200);
    expect((await library(restored)).access).toEqual([]);
    p.status='captured';p.amount_refunded=0;
    await notify(p);
    expect((await library(restored)).access).toEqual([]);
    for(const batchId of ['arjuna-neet','ssc-master']){
      const placed=await (await gateway('order',{batchId},restored)).json() as any;
      const payment={...p,id:'pay_test'+orders.size,order_id:placed.orderId,amount:placed.amount};
      payments.set(payment.id,payment);
      if(batchId==='ssc-master')await gateway('status',{batchId},restored);
      else await notify(payment,true,'order.paid');
      expect((await library(restored)).access).toContain(batchId);
    }
  }finally{globalThis.fetch=original;}
});


test('PaperAdmin descriptions sync to the catalog without changing questions or accepting stale edits', async () => {
  const pin = {'x-admin-pin':process.env.ADMIN_PIN!};
  const root = 'http://localhost/api/';
  const questions = [{text:'4 + 4', options:['8','9'],correctIndex:0}];
  const item = {id:'qa-description',title:'Algebra',exam:'ssc',desc:'Old text',questions};
  const create = await server.fetch(new Request(root+'tests',{method:'POST',headers:pin,body:JSON.stringify(item)}));
  expect(create.status).toBe(201);
  const edit=(description:string, headers:Record<string,string>=pin)=>server.fetch(new Request(
    root+'tests/'+item.id+'/description',
    {method:'PATCH',headers,body:JSON.stringify({description,original:item.desc,questions:[]})}
  ));
  const text = 'Two minutes.\nसभी प्रश्न हल करें।';
  expect((await edit(text,{})).status).toBe(401);
  expect((await edit('x'.repeat(2001))).status).toBe(400);
  expect((await edit(text)).status).toBe(200);
  expect((await edit('Stale')).status).toBe(409);
  const {tests}=await (await server.fetch(new Request(root+'bootstrap'))).json() as any;
  expect(tests.find((t:any)=>t.id===item.id)).toMatchObject({questions,description:text,desc:text});
});

test('layout editor authenticates, validates and publishes atomically, then restores the prior version',async()=>{
  const path='http://localhost/api/admin/layout';
  const headers={'x-admin-pin':process.env.ADMIN_PIN!,'Content-Type':'application/json'};
  const put=(body:unknown)=>server.fetch(new Request(path,{headers,method:'PUT',body:JSON.stringify(body)}));
  expect((await server.fetch(new Request(path))).status).toBe(401);
  expect((await server.fetch(new Request(path,{method:'PUT',body:'{}'}))).status).toBe(401);
  const {layout,revision}=await (await server.fetch(new Request(path,{headers}))).json() as any;
  const original=structuredClone(layout);
  layout.tabs[1].id='home';
  expect((await put({layout,revision})).status).toBe(400);
  layout.tabs=original.tabs;
  layout.cards=[{id:'1',page:'home',before:'lesson',exam:'jee',title:'Study today',body:'Read',button:'Start',action:'javascript:'}];
  expect((await put({layout,revision})).status).toBe(400);
  layout.cards[0].action='tests';
  layout.sections.reverse();
  layout.batches[0].price=0;
  const publish=await Promise.all([put({layout,revision}),put({layout,revision})]);
  expect(publish.map(r=>r.status).sort()).toEqual([200,409]);
  const boot=await (await server.fetch(new Request('http://localhost/api/bootstrap'))).json() as any;
  expect(boot.presentation.layout.cards[0].title).toBe('Study today');
  expect(boot.presentation.layout.batches[0].price).toBeUndefined();
  expect(boot.presentation.previous).toBeUndefined();
  expect((await put({revision,undo:true})).status).toBe(409);
  expect((await put({revision:revision+1,undo:true})).status).toBe(200);
  const restored=await (await server.fetch(new Request('http://localhost/api/layout'))).json() as any;
  expect(restored).toEqual({revision:revision+2,layout:original});
});

test('Student discovery, study and PaperAdmin have separate entry points and matching batch prices',async()=>{
  const get=(path:string)=>server.fetch(new Request('http://localhost'+path));
  const landing=await (await get('/')).text();
  expect(landing).toContain('/explore.js');
  for(const [asset, mime] of Object.entries({
    'students.webp':'image/webp','exams.webp':'image/webp',
    'manrope.woff2':'font/woff2','manrope-license.txt':'text/plain'
  })){
    const response=await get('/'+asset);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain(mime);
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(1000);
  }
  expect(landing).not.toContain('studio.js');
  const study=await (await get('/study?tab=tests')).text();
  expect(study).toContain('/api/bootstrap');
  expect(study).toContain('student-layout.js');
  expect(study).not.toContain('studio.js');
  expect(await (await get('/admin')).text()).toContain('studio.js');
  for(const name of ['explore.css','explore.js','study-utilities.css','milestone/q01.png','milestone/s20.png']){
    expect((await get('/'+name)).status).toBe(200);
  }
  expect((await get('/milestone/q21.png')).status).toBe(404);
  const seed=await (await get('/study-data.js')).text();
  const {courses,papers}=JSON.parse(seed.split('window.paperCatalog = ')[1].trim().replace(/;$/,''));
  const {batches}=await import('./src/batches');
  expect(courses).toHaveLength(batches.length);
  for(const {id,title,price} of batches)expect(courses).toContainEqual(expect.objectContaining({id,title,price}));
  expect(papers.find((p:{id:string})=>p.id==='milestone-test-02').qs).toHaveLength(20);
});

test('Two student clients share results without sharing sessions or paid access',async()=>{
  function request(path:string, body:unknown, headers:Record<string,string>={}){
    return server.fetch(new Request('http://localhost/api/student/'+path,{
      method:'POST',headers:{'content-type':'application/json','x-paperone':'mobile',...headers},body:JSON.stringify(body)
    }));
  }
  const browser={'x-paperone':'web',origin:'http://localhost'};
  const credentials={email:'Learner@example.test',name:'Test student',password:crypto.randomUUID(),exam:'ssc'};
  expect((await request('sync',{})).status).toBe(401);
  expect((await request('register',credentials,{...browser,origin:'https://other.example'})).status).toBe(403);
  const created=await request('register',credentials,browser);
  expect(created.status).toBe(200);
  const {user,token}=await created.json() as any;
  expect(user.email).toBe('learner@example.test');
  expect(user.password).toBeUndefined();
  expect(token).toBeUndefined();
  const cookies=created.headers.get('set-cookie')!;
  expect(cookies).toContain('HttpOnly');
  const web={...browser,cookie:cookies.split(';')[0]};
  expect((await request('register',credentials)).status).toBe(409);
  expect((await request('login',{...credentials,password:'invalid password'})).status).toBe(401);
  const phone=await (await request('login',{email:user.email,password:credentials.password})).json() as any;
  expect(phone.user.id).toBe(user.id);
  const mobile={authorization:'Bearer '+phone.token};
  const update=(changes:object,headers:Record<string,string>)=>request('sync',{changes,userId:user.id},headers);
  expect((await update({enrolledBatchIds:['lakshya-jee']},web)).status).toBe(400);
  expect((await update({'position:lec-f1':2},mobile)).status).toBe(400);
  const result={testId:'test-1',testTitle:'Maths',completedAt:new Date().toISOString(),score:4,totalMarks:8,
    correct:1,incorrect:0,unanswered:1,timeTakenSeconds:20,violations:0,answers:{0:2},numericAnswers:{},
    multiAnswers:{},marked:[0],questionSeconds:{0:20},mode:'exam',timed:true,negative:true,sectionTimers:false};
  const changes={'attempt:example123':result};
  const responses=await Promise.all([update(changes,web),update({'done:lec-f1':true,'position:lec-f2':0.65},mobile)]);
  expect(responses.map(r=>r.status)).toEqual([200,200]);
  const res=await update(changes,mobile);
  const synced=await res.json() as any;
  expect(synced.progress).toEqual({exam:'ssc',...changes,'done:lec-f1':true,'position:lec-f2':0.65});
  const other=await (await request('register',{...credentials,email:'second@example.test'})).json() as any;
  const second={authorization:'Bearer '+other.token};
  expect((await update({'done:lec-f1':false},second)).status).toBe(401);
  expect(await (await request('sync',{},second)).json()).toMatchObject({progress:{exam:'ssc'}});
  await request('logout',{},web);
  expect((await request('sync',{},web)).status).toBe(401);
  expect((await request('sync',{},mobile)).status).toBe(200);
});

test('Reader serves the compatible worker, fonts, and all sample PDFs', async () => {
  for (const asset of ['pdf.min.mjs','pdf.worker.min.mjs','standard_fonts/LiberationSans-Regular.ttf','cmaps/Adobe-Japan1-0.bcmap']) {
    const result = await server.fetch(new Request('http://localhost/reader/' + asset));
    expect(result.status).toBe(200);
    expect((await result.arrayBuffer()).byteLength).toBeGreaterThan(100);
  }
  const { PDFDocument } = await import('pdf-lib');
  for (let i=1; i<=4; i++) {
    const result = await server.fetch(new Request('http://localhost/notes/n-' + i + '.pdf'));
    expect(result.headers.get('content-type')).toBe('application/pdf');
    expect((await PDFDocument.load(await result.arrayBuffer())).getPageCount()).toBe(2);
  }
});

test('Studio access is assigned by the server, with private flags and request tracing', async () => {
  const reviewer = crypto.randomUUID();
  const faculty = crypto.randomUUID();
  process.env.REVIEWER_PIN = reviewer;
  process.env.FACULTY_PIN = faculty;
  const request = (path:string, pin:string, method='GET') => server.fetch(new Request('http://localhost/api/'+path,{
    method, headers:{'x-admin-pin':pin}
  }));
  try {
    expect((await request('flags','')).status).toBe(401);
    expect((await request('flags',faculty)).status).toBe(401);
    const report = await request('flags',reviewer);
    expect(report.status).toBe(200);
    expect(report.headers.get('x-request-id')).toBeTruthy();
    expect((await request('materials/purchases',faculty)).status).toBe(401);
    expect((await request('tests',reviewer,'POST')).status).toBe(401);
    expect((await request('admin/check',faculty,'POST')).status).toBe(200);
    expect((await request('tests?limit=0','')).status).toBe(400);
    expect((await request('tests?limit=12&offset=0','')).status).toBe(200);
  } finally {
    delete process.env.REVIEWER_PIN;
    delete process.env.FACULTY_PIN;
  }
});

test('Only one replica runs the daily backup and an expired job can retry', async () => {
  const {runBackupJob} = await import('./src/backup');
  const {db} = await import('./src/db');
  await expect(runBackupJob(async () => { throw Error('Drive offline'); })).rejects.toThrow('Drive offline');
  let calls = 0;
  const upload = async () => { calls++; };
  await runBackupJob(upload);
  expect(calls).toBe(0);
  await db.query('UPDATE backup_jobs SET retryAt=0').run();
  await Promise.all([runBackupJob(upload), runBackupJob(upload)]);
  await runBackupJob(upload);
  expect(calls).toBe(1);
});
