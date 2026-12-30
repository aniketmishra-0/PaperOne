import {inside,homeSections,resourceTypes,pageLinks,type Resource} from './site-copy';
import {siteFields,optionalSections,destinations,defaultOrder,type Destination,type SiteCopy} from './site-copy';
import { RedisClient } from 'bun';
import { Hono, type Context } from 'hono';
import { emitLiveEvent } from './liveEvents';
import { bodyLimit } from 'hono/body-limit';
import { db, getKv } from './db';
import { batches } from './batches';

const key = 'student_layout_v1';
const tabs = ['home','batches','tests','practice','profile'];
const shortcuts = ['mocks','dpp','doubts','library'];
const sections = ['lesson','shortcuts','plan','spotlight','notice','upcoming','batches'];
const defaults = {
  spacing:'regular',
  tabs:tabs.map(id=>({id,label:'',title:''})),
  shortcuts:shortcuts.map(id=>({id,label:''})),
  sections:sections.map(id=>({id,title:'',hidden:false})),
  batches:batches.map(({id})=>({id,title:'',subtitle:'',faculty:'',hidden:false})),
  cards:[] as Record<string,string>[],
  papers:[] as {id:string,title:string,hidden:boolean,featured:boolean}[],
};
type Layout = typeof defaults & {website?:SiteCopy};
type State = {revision:number,layout:Layout,previous?:Layout};
const initial:State = {revision:0,layout:defaults};

function check(condition:unknown,message='Invalid layout. Reload the editor and try again.'):asserts condition {
  if (!condition) throw Error(message);
}
function record(value:unknown) {
  check(value && typeof value==='object' && !Array.isArray(value));
  return value as Record<string,unknown>;
}
function field(value:unknown,max:number) {
  check(typeof value==='string' && value.length<=max && !/[<>\x00-\x08\x0B\x0C\x0E-\x1F]/.test(value),
    'Use plain text only and stay within the character limit.');
  return value.trim();
}
function flag(value:unknown) {
  check(typeof value==='boolean');
  return value;
}
function list<T>(raw:unknown, ids:string[] | number, convert:(item:Record<string,unknown>, id:string)=>T):T[] {
  check(Array.isArray(raw) && (typeof ids==='number' ? raw.length<=ids : raw.length===ids.length));
  const used = new Set<string>();
  return raw.map(value=>{
    const item=record(value), id=field(item.id,160);
    check(!!id && !used.has(id) && (typeof ids==='number'||ids.includes(id)));
    used.add(id);
    return convert(item,id);
  });
}
function website(raw: unknown):SiteCopy {
  const data=record(raw), faq=record(data.faq);
  const language=(values:unknown)=>Object.fromEntries(Object.entries(record(values)).map(([key,value])=>{
    check(Object.hasOwn(siteFields,key),'Unknown website field.');
    return [key,field(value,siteFields[key as keyof typeof siteFields][4])];
  }));
  function answers(values:unknown):[string,string][]{
    check(Array.isArray(values)&&values.length<=16,'Use up to 16 FAQs per language.');
    return values.map(row=>{
      check(Array.isArray(row)&&row.length===2);
      const q=field(row[0],180),a=field(row[1],900);
      check(q&&a,'Complete each FAQ or remove empty entries.');
      return [q,a];
    });
  }
  check(Array.isArray(data.hidden)&&data.hidden.length<=optionalSections.length&&
     data.hidden.every(item=>optionalSections.includes(item)));
  const order=data.order??defaultOrder;
  check(Array.isArray(order)&&order.length===4&&new Set(order).size===4&&order.every(id=>defaultOrder.includes(id)));
  const destination=(id:unknown):Destination=>{
    check(typeof id==='string'&&Object.hasOwn(destinations,id));
    return id as Destination;
  };
  const extra:Partial<SiteCopy>={};
  for(const k of ['heroImage','benefitsImage'] as const){
    if(data[k]!==undefined){
      const url=field(data[k],140);
      check(/^\/uploads\/img-[0-9]+-[a-z0-9]+\.(png|jpg|webp)$/.test(url),'Choose an uploaded image.');
      extra[k]=url;
    }
  }
  if(data.artwork!==undefined){
    check(data.artwork==='students'||data.artwork==='mosaic');
    extra.artwork=data.artwork;
  }
  if(data.sections!==undefined){
    const ids=data.sections;
    check(Array.isArray(ids)&&ids.length===homeSections.length&&new Set(ids).size===ids.length&&ids.every(id=>homeSections.includes(id)), 'Invalid section order.');
    extra.sections=ids;
  }
  if(data.resources!==undefined){
    const resources=list<Resource>(data.resources,200,(item,id)=>{
      const parent=field(item.parent,100),title=field(item.title,110),kind=field(item.kind,12),target=field(item.target,160);
      check(title&&/^[a-zA-Z0-9_-]{1,100}$/.test(id)&&Object.hasOwn(resourceTypes,kind),'Name every folder and resource.');
      const body=field(item.body,kind==='note'?8000:300);
      if(kind==='folder'||kind==='note')check(!target);
      else if(kind==='page')check(Object.hasOwn(pageLinks,target));
      else check(kind==='pdf'?/^[a-f0-9-]{36}$/.test(target):/^[a-zA-Z0-9_-]+$/.test(target),'Choose a valid resource.');
      check(kind!=='note'||body,'Write the note before publishing.');
      return {id,parent,kind:kind as Resource['kind'],title,target,body};
    });
    for(const r of resources){
      check(!r.parent||resources.some(p=>p.id===r.parent&&p.kind==='folder'),'Choose an existing folder.');
      check(!inside(resources,r.parent,r.id),'A folder cannot contain itself.');
    }
    extra.resources=resources;
  }
  return {...extra,order,primary:destination(data.primary??'exams'),secondary:destination(data.secondary??'free'),en:language(data.en),hi:language(data.hi),hidden:[...new Set<string>(data.hidden)],
     faq:{en:answers(faq.en),hi:answers(faq.hi)}};
}
// Only presentation data crosses this boundary. Never merge submitted fields into tests or entitlements.
function validate(raw:unknown):Layout {
  const data=record(raw), spacing=field(data.spacing,12);
  check(['compact','regular','airy'].includes(spacing));
  const rows=list(data.sections,sections,(r,id)=>({id,title:field(r.title,60),hidden:flag(r.hidden)}));
  check(rows.some(r=>!r.hidden && ['lesson','shortcuts','plan'].includes(r.id)),
    'Keep at least one of Lesson, Shortcuts or Daily plan visible for students without a batch.');
  return {
    spacing,sections:rows,
    ...(data.website===undefined?{}:{website:website(data.website)}),
    tabs:list(data.tabs,tabs,(r,id)=>({id,label:field(r.label,12),title:field(r.title,40)})),
    shortcuts:list(data.shortcuts,shortcuts,(r,id)=>({id,label:field(r.label,12)})),
    batches:list(data.batches,batches.map(b=>b.id),(r,id)=>({
      id,title:field(r.title,90),subtitle:field(r.subtitle,200),faculty:field(r.faculty,80),hidden:flag(r.hidden),
    })),
    cards:list(data.cards,20,(r,id)=>{
      const page=field(r.page,12),action=field(r.action,12),before=field(r.before,12);
      const title=field(r.title,80),exam=field(r.exam,40);
      check(title,'Give every custom card a heading or remove it.');
      check(tabs.includes(page) && ['',...tabs,'library','doubts'].includes(action));
      check((page==='home'? [...sections,'end']:['top','end']).includes(before));
      check(/^[a-z0-9_-]*$/.test(exam));
      const target=field(r.target??'',160);
      check(!target || action==='tests' || (action==='batches' && batches.some(b=>b.id===target)));
      return {id,page,title,exam,before,action,target,body:field(r.body,600),button:field(r.button,28)};
    }),
    papers:list(data.papers,500,(r,id)=>({id,title:field(r.title,120),hidden:flag(r.hidden),featured:flag(r.featured)})),
  };
}

// Only the public layout is shared. Admin edits always compare with the database.
const cacheKey = 'paperone:' + key;
let redis: RedisClient | undefined;
let retryAt = 0;
async function layoutCache(command: string, args: string[] = []) {
  const url = process.env.PAPERONE_REDIS_URL;
  if (!url || Date.now() < retryAt) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    redis ??= new RedisClient(url, { connectionTimeout: 300, autoReconnect: false });
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(Error('Layout cache timeout')), 400);
    });
    return await Promise.race([redis.send(command, [cacheKey, ...args]), timeout]);
  } catch {
    redis?.close();
    redis = undefined;
    retryAt = Date.now() + 30000;
  } finally {
    clearTimeout(timer);
  }
}

export async function studentLayout() {
  const cached = await layoutCache('GET');
  if (typeof cached === 'string') {
    try {
      const {revision, layout} = JSON.parse(cached);
      if (Number.isSafeInteger(revision) && Array.isArray(layout?.tabs)) return {revision, layout};
    } catch {
      // Repopulate unreadable values from the database.
    }
    await layoutCache('DEL');
  }
  const {revision,layout}=await getKv<State>(key,initial);
  await layoutCache('SET', [JSON.stringify({revision,layout}), 'EX', '30', 'NX']);
  return {revision,layout};
}
function editor(state:State) {
  return {layout:state.layout,revision:state.revision,canUndo:!!state.previous,defaults,
    courses:batches.map(({id,title})=>({id,title}))};
}
export function layoutRoutes(authorized:(c:Context)=>boolean) {
  const routes=new Hono();
  routes.use('*',async(c,next)=>{
    c.header('Cache-Control','no-store');
    if(!authorized(c)) return c.json({error:'Admin login required.'},401);
    await next();
  });
  routes.get('/',async c=>c.json(editor(await getKv<State>(key,initial))));
  routes.put('/',bodyLimit({maxSize:512*1024}),async c=>{
    const body=await c.req.json().catch(()=>null);
    const current=await getKv<State>(key,initial);
    if(body?.revision!==current.revision) return c.json({error:'A newer version is live. Reload before publishing.'},409);
    let layout:Layout;
    try {
      if(body.undo===true) {
        check(current.previous,'No earlier layout available.');
        layout=current.previous;
      } else {
        layout=validate(body.layout);
        if (!layout.website && current.layout.website) layout.website=current.layout.website;
      }
    } catch(error) {
      return c.json({error:(error as Error).message},400);
    }
    const next={revision:current.revision+1,layout,previous:current.layout};
    const result=await db.query(`INSERT INTO kv (key,value) VALUES (?,?)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE kv.value=?`)
      .run(key,JSON.stringify(next),JSON.stringify(current));
    if(!result.changes) return c.json({error:'Someone else published first. Reload the editor.'},409);
    await layoutCache('SET', [JSON.stringify({revision:next.revision,layout}), 'EX', '30']);
    emitLiveEvent('layout');
    return c.json(editor(next));
  });
  return routes;
}
