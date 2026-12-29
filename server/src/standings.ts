import { createPublicKey, verify } from 'node:crypto';
import { Hono } from 'hono';
import { db } from './db';
import keys from './bundled-keys.json';

type Key = {correctIndex:number, marks:number, negativeMarks:number, numericAnswer?:number, correctIndices?:number[],type?:string};
const boards = new Hono();
await db.exec(`CREATE TABLE IF NOT EXISTS account_exam_scores(
  paper TEXT NOT NULL, participant TEXT NOT NULL, score REAL NOT NULL,
  PRIMARY KEY(paper,participant))`);

boards.post('/api/standings', async c=>{
  const envelope=await c.req.json().catch(()=>null);
  if(typeof envelope?.message!=='string'||envelope.message.length>64000||
    typeof envelope.participant!=='string'||typeof envelope.signature!=='string'){
    return c.json({error:'A ranking account is required.'},401);
  }
  const participant=envelope.participant;
  let body;
  try{
    const raw=Buffer.from(participant,'base64');
    if(raw.length!==32||raw.toString('base64')!==participant)throw new Error();
    const key=createPublicKey({key:{kty:'OKP',crv:'Ed25519',x:raw.toString('base64url')},format:'jwk'});
    if(!verify(null,Buffer.from(envelope.message),key,Buffer.from(envelope.signature,'base64')))throw new Error();
    body=JSON.parse(envelope.message);
    if(body.purpose!=='softprep-standings-v1'||!Number.isSafeInteger(body.issued)||Math.abs(Date.now()-body.issued)>300000||typeof body.testId!=='string')throw new Error();
  }catch{return c.json({error:'Invalid ranking session. Check the clock and try again.'},401);}
  const id = body.testId;
  const saved = await db.query('SELECT payload FROM published_tests WHERE id=?').get(id) as {payload:string}|null;
  const test = saved ? JSON.parse(saved.payload) : null;
  const questions:Key[] = test ? (test.questions??test.qs) :
    Object.hasOwn(keys,id) ? keys[id as keyof typeof keys] : [];
  if(!Array.isArray(questions)||!questions.length)return c.json({error:'This paper has no public leaderboard.'},404);
  const paper = id + ':' + Bun.hash(JSON.stringify(questions)).toString();
  if (body.responses) {
    if(!Array.isArray(body.responses)||body.responses.length!==questions.length)return c.json({error:'Paper has changed'},409);
    let score=0;
    for(const [i,q] of questions.entries()){
      const response=body.responses[i];
      if(response===null)continue;
      let credit=0;
      if(q.numericAnswer!=null){
        if(typeof response==='number' && Math.abs(response-q.numericAnswer)<=.01)credit=1;
      }else if(Array.isArray(response) && ['multicorrect','multi','multi_correct'].includes(q.type?.toLowerCase()??'')){
        const expected=new Set(q.correctIndices?.length?q.correctIndices:[q.correctIndex]);
        const selected=new Set<number>(response);
        if([...selected].every(x=>expected.has(x)))credit=selected.size/expected.size;
      }else if(!['multicorrect','multi','multi_correct'].includes(q.type?.toLowerCase()??'') && typeof response==='number' && response===q.correctIndex){credit=1;}
      score+=credit>0?credit*(q.marks??4):-(q.negativeMarks??1);
    }
    if(!Number.isFinite(score))return c.json({error:'Invalid paper'},422);
    await db.query(`INSERT INTO account_exam_scores VALUES(?,?,?) ON CONFLICT(paper,participant)
       DO UPDATE SET score=max(score,excluded.score)`).run(paper,participant,Number(score.toFixed(6)));
  }
  const rows=await db.query(`SELECT score,participant=? AS mine,rank() OVER(ORDER BY score DESC) AS position
    FROM account_exam_scores WHERE paper=? ORDER BY score DESC`).all(participant,paper) as {score:number,mine:number,position:number}[];
  const me=rows.find(x=>x.mine);
  return c.json({total:rows.length,rank:me?.position,best:me?.score,
    percentile:me&&rows.length>1?100*(rows.length-me.position+1)/rows.length:null,
    top:rows.slice(0,10)});
});
export default boards;

