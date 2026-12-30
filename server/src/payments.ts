import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { db } from './db';
import { getBatchById } from './batches';

type Account={email:string,secret:string};
type Order={id:string,email:string,batchId:string,amount:number,mode:string,state:string,paymentId:string|null};
type Payment={id:string,order_id:string,currency:string,amount:number,amount_refunded:number,status:string,captured:boolean};
const payments=new Hono();
const keyId=process.env.RAZORPAY_KEY_ID?.trim() || '';
const keySecret=process.env.RAZORPAY_KEY_SECRET?.trim() || '';
const webhook=process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || '';
const mode=keyId.startsWith('rzp_live_')?'live':'test';
const enabled=!!(keySecret && webhook && /^rzp_(test|live)_[a-zA-Z0-9]+$/.test(keyId));
const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
const mac=(secret:string,data:string|Buffer)=>createHmac('sha256',secret).update(data).digest();
const signed=(data:string|Buffer,signature:unknown,secret:string)=>
  !!secret && typeof signature==='string' && /^[a-f0-9]{64}$/i.test(signature) &&
  timingSafeEqual(mac(secret,data),Buffer.from(signature,'hex'));
const validId=(id:unknown):id is string=>typeof id==='string'&&/^pay_[a-zA-Z0-9]+$/.test(id);
const orderId=(id:unknown):id is string=>typeof id==='string'&&/^order_[a-zA-Z0-9]+$/.test(id);
const newSecret=()=>randomBytes(32).toString('base64url');
const grantCode=(account:Account,id:string)=>mac(account.secret,'paperone/batch/'+id).subarray(0,24).toString('base64url');

await db.exec(`CREATE TABLE IF NOT EXISTS payment_accounts (
 email TEXT PRIMARY KEY, password TEXT NOT NULL, secret TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS payment_sessions (
 digest TEXT PRIMARY KEY, email TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS payment_orders (
 id TEXT PRIMARY KEY, email TEXT NOT NULL, batchId TEXT NOT NULL,
 amount INTEGER NOT NULL, mode TEXT NOT NULL, state TEXT NOT NULL,
 paymentId TEXT UNIQUE, createdAt INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS pending_checkout ON payment_orders(email,batchId,mode) WHERE state='pending';`);

async function account(c:Context):Promise<Account|null> {
  const token=c.req.header('authorization')?.match(/^Bearer ([\w-]{43})$/)?.[1];
  if(!token)return null;
  return await db.query(`SELECT a.email,a.secret FROM payment_accounts a JOIN payment_sessions s ON a.email=s.email
      WHERE s.digest=? AND s.expires>?`).get(digest(token),Date.now()) as Account|null;
}
export async function purchasedCodes(c:Context):Promise<Record<string,string>>{
  const owner=await account(c);
  if(!owner)return {};
  try{if(decodeURIComponent(c.req.header('x-study-email')||'').toLowerCase()!==owner.email)return {};}
  catch{return {};}
  const rows=await db.query(`SELECT o.id,o.batchId,p.digest FROM payment_orders o
    JOIN study_purchases p ON p.id=o.id AND p.revokedAt IS NULL
    WHERE o.email=? AND o.state='paid' AND o.mode=?`).all(owner.email,mode) as {id:string,batchId:string,digest:string}[];
  const codes:Record<string,string>={};
  for(const row of rows){
    const code=grantCode(owner,row.id);
    if(digest(code)===row.digest)codes[row.batchId]=code;
  }
  return codes;
}
async function razor(path:string,body?:object){
  const res=await fetch('https://api.razorpay.com/v1/'+path,{
    method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{authorization:'Basic '+Buffer.from(keyId+':'+keySecret).toString('base64'),'content-type':'application/json'},
    body:body?JSON.stringify(body):undefined
  });
  if(!res.ok)throw Error('Payment provider unavailable');
  return await res.json() as any;
}
const lookup=async (id:string)=>await db.query('SELECT * FROM payment_orders WHERE id=? AND mode=?').get(id,mode) as Order|null;
const pending=async (email:string,batchId:string)=>await db.query("SELECT * FROM payment_orders WHERE email=? AND batchId=? AND mode=? AND state='pending'").get(email,batchId,mode) as Order|null;

// All paths (callback, webhook and interrupted checkout recovery) use this transaction.
const settle=(id:string,p:Payment)=>db.transaction(async tx=>{
  const o=await tx.query('SELECT * FROM payment_orders WHERE id=? AND mode=?').get(id,mode) as Order|null;
  if(!o || !validId(p.id) || p.order_id!==id || p.amount!==o.amount || p.currency!=='INR' ||
      (o.paymentId && o.paymentId!==p.id))throw Error('Payment does not match order');
  if(o.state==='refunded')return 'refunded';
  if(p.status==='refunded'||p.amount_refunded>=o.amount){
    await tx.query("UPDATE payment_orders SET state='refunded',paymentId=? WHERE id=?").run(p.id,id);
    await tx.query('UPDATE study_purchases SET revokedAt=? WHERE id=? AND revokedAt IS NULL').run(Date.now(),id);
    return 'refunded';
  }
  if(p.status!=='captured'||p.captured!==true)return 'pending';
  if(o.state==='paid'){
    return await tx.query('SELECT id FROM study_purchases WHERE id=? AND revokedAt IS NULL').get(id)?'paid':'revoked';
  }
  const owner=await tx.query('SELECT email,secret FROM payment_accounts WHERE email=?').get(o.email) as Account;
  const inserted=await tx.query(`INSERT OR IGNORE INTO study_purchases(id,batchId,email,reference,digest,createdAt)
    VALUES(?,?,?,?,?,?)`).run(id,o.batchId,o.email,'razorpay:'+p.id,digest(grantCode(owner,id)),Date.now());
  if(!inserted.changes)throw Error('Purchase conflict');
  await tx.query("UPDATE payment_orders SET state='paid',paymentId=? WHERE id=?").run(p.id,id);
  return 'paid';
});
async function reconcile(order:Order){
  const result=await razor('orders/'+order.id+'/payments');
  if(!Array.isArray(result.items))throw Error('Invalid status');
  const payment=result.items.find((p:Payment)=>p.status==='captured'||p.status==='refunded');
  if(payment)return settle(order.id,payment);
  return result.items.some((p:Payment)=>p.status==='authorized')?'processing':'pending';
}
const creating=new Set<string>();
const attempts=new Map<string,{until:number,count:number}>();
payments.use('*',async(c,next)=>{
  c.header('Cache-Control','no-store');
  await next();
});
payments.onError((_err,c)=>c.json({error:'Payment status unavailable. Check again before paying.'},502));
payments.get('/config',c=>c.json({enabled,mode:enabled?mode:null}));
payments.use('*',bodyLimit({maxSize:256*1024}),async(c,next)=>{
  if(!enabled)return c.json({error:'Online payments are not configured yet.'},503);
  await next();
});
payments.post('/session',async c=>{
  const data=await c.req.json().catch(()=>null);
  const email=typeof data?.email==='string'?data.email.trim().toLowerCase():'';
  const password=data?.password;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||typeof password!=='string'||password.length<10||password.length>128)
    return c.json({error:'Provide your email and a purchase password of 10–128 characters.'},400);
  const now=Date.now();
  for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);
  const limit=attempts.get(email)||{until:now+60000,count:0};
  attempts.set(email,limit);
  if(++limit.count>8)return c.json({error:'Please wait a minute and retry.'},429);
  const row=await db.query('SELECT password FROM payment_accounts WHERE email=?').get(email) as {password:string}|null;
  if(!row && data.create===true){
    const hash=await Bun.password.hash(password,{algorithm:'argon2id'});
    if(!(await db.query('INSERT OR IGNORE INTO payment_accounts VALUES(?,?,?)').run(email,hash,newSecret())).changes)
      return c.json({error:'Please sign in again.'},409);
  }else if(!row||!await Bun.password.verify(password,row.password)){
    return c.json({error:'Check your email and purchase password.'},401);
  }
  const token=newSecret();
  await db.query('DELETE FROM payment_sessions WHERE expires<=?').run(now);
  await db.query('INSERT INTO payment_sessions VALUES (?,?,?)').run(digest(token),email,now+30*86400000);
  return c.json({token});
});
payments.post('/logout',async c =>{
  const token=c.req.header('authorization')?.slice(7)||'';
  await db.query('DELETE FROM payment_sessions WHERE digest=?').run(digest(token));
  return c.json({ok:true});
});
payments.post('/webhook',async c=>{
  const raw=Buffer.from(await c.req.arrayBuffer());
  if(!signed(raw,c.req.header('x-razorpay-signature'),webhook))return c.json({error:'Invalid signature.'},401);
  let event;
  try{event=JSON.parse(raw.toString());}catch{return c.json({error:'Invalid event.'},400);}
  if(!['payment.captured','order.paid','payment.refunded','refund.processed'].includes(event?.event))return c.json({ok:true});
  const payment=event.payload?.payment?.entity;
  const id=payment?.id||event.payload?.refund?.entity?.payment_id;
  if(!validId(id))return c.json({error:'Missing payment.'},400);
  if(payment?.order_id && !await lookup(payment.order_id))return c.json({ok:true});
  const confirmed=await razor('payments/'+id);
  if(confirmed.id!==id)throw Error('Unexpected payment');
  if(orderId(confirmed.order_id)&&await lookup(confirmed.order_id))await settle(confirmed.order_id,confirmed);
  return c.json({ok:true});
});
payments.post('/order',async c=>{
  const owner=await account(c);
  if(!owner)return c.json({error:'Sign in to your purchases.'},401);
  const body=await c.req.json().catch(()=>null);
  const batch=await getBatchById(String(body?.batchId || ''));
  if(!batch||!batch.price)return c.json({error:'Choose a paid batch.'},400);
  const lock=owner.email+'|'+batch.id;
  if(creating.has(lock))return c.json({error:'An order is being created. Please wait.'},409);
  creating.add(lock);
  try{
    if(await db.query('SELECT id FROM study_purchases WHERE email=? AND batchId=? AND revokedAt IS NULL').get(owner.email,batch.id))
      return c.json({state:'existing'});
    const amount=batch.price*100;
    let order=await pending(owner.email,batch.id);
    if(order){
      const state=await reconcile(order);
      if(state!=='pending')return c.json({state});
      if(order.amount!==amount)return c.json({error:'Price changed. Contact support before paying.'},409);
    }else{
      const result=await razor('orders',{amount,currency:'INR',receipt:crypto.randomUUID(),notes:{batch:batch.id}});
      if(!orderId(result.id)||result.amount!==amount||result.currency!=='INR')throw Error('Order creation failed');
      await db.query("INSERT INTO payment_orders(id,email,batchId,amount,mode,state,createdAt) VALUES (?,?,?,?,?,'pending',?)")
        .run(result.id,owner.email,batch.id,amount,mode,Date.now());
      order=(await lookup(result.id))!;
    }
    return c.json({state:'pending',orderId:order.id,keyId,amount,currency:'INR',title:batch.title,mode});
  }finally{creating.delete(lock);}
});
payments.post('/verify',async c=>{
  const owner=await account(c);
  if(!owner)return c.json({error:'Sign in to verify your payment.'},401);
  const data=await c.req.json().catch(()=>null);
  const order=orderId(data?.orderId)?await lookup(data.orderId):null;
  if(!order||order.email!==owner.email||!validId(data?.paymentId)||
     !signed(order.id+'|'+data.paymentId,data.signature,keySecret))return c.json({error:'Payment verification failed.'},403);
  const result=await razor('payments/'+data.paymentId);
  if(result.id!==data.paymentId)throw Error('Unexpected payment');
  return c.json({state:await settle(order.id,result)});
});
payments.post('/status',async c=>{
  const owner=await account(c);
  if(!owner)return c.json({error:'Sign in to restore your purchases.'},401);
  const data=await c.req.json().catch(()=>null);
  const batch=await getBatchById(String(data?.batchId || ''));
  if(!batch||!batch.price)return c.json({error:'Unknown batch.'},400);
  const active=await db.query('SELECT id FROM study_purchases WHERE email=? AND batchId=? AND revokedAt IS NULL').get(owner.email,batch.id);
  if(active)return c.json({state:'existing'});
  const order=await pending(owner.email,batch.id);
  return c.json({state:order?await reconcile(order):'none'});
});
export default payments;

