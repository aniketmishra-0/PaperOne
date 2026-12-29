import { drive, secondDrive, type Drive } from './drive';
import { db, getKv, setKv } from './db';
import { seal } from './backupCodec';

export async function backup() {
  if (!drive) throw Error('No Drive configured');
  const key = process.env.BACKUP_KEY;
  if (!key || !/^[a-f0-9]{64}$/.test(key)) throw Error('Invalid backup key');
  const today=new Date().toISOString().slice(0,10);
  const destinations: {account:Drive; marker:string}[]=[];
  if (await getKv('backup_day','')!==today) destinations.push({account:drive,marker:'backup_day'});
  if (secondDrive && await getKv('backup_day_second','')!==today)
    destinations.push({account:secondDrive,marker:'backup_day_second'});
  if (!destinations.length) return;
  const url=process.env.TURSO_DATABASE_URL!.replace(/^libsql:/i,'https:').replace(/\/$/,'');
  const res=await fetch(url+'/dump',{
    headers:{Authorization:'Bearer '+process.env.TURSO_AUTH_TOKEN},
    signal:AbortSignal.timeout(90000),
  });
  if (!res.ok || !res.body) throw Error('Turso export failed');
  // Bound memory on the free container. Switch to streamed exports for larger databases.
  let size=0;
  const chunks:Uint8Array[]=[];
  for await (const chunk of res.body) {
    size+=chunk.byteLength;
    if (size>64*1024*1024) throw Error('Backup exceeds 64 MiB');
    chunks.push(chunk);
  }
  const sql=Buffer.concat(chunks);
  if (!sql.includes('published_tests') || !sql.includes('study_purchases')) throw Error('Invalid SQL export');
  const encrypted=seal(sql,key);
  // A full or offline account must not prevent the other backup.
  const results=await Promise.allSettled(destinations.map(async ({account,marker})=>{
    await account.put(['Database Backups'],today+'.sql.gz.enc','application/octet-stream',encrypted);
    await setKv(marker,today);
  }));
  if (results.some(result=>result.status==='rejected')) throw Error('A Drive backup failed');
}

// Each UTC day has a single durable job shared by all server replicas.
// A crashed worker's lease expires so another replica can finish the upload.
export async function runBackupJob(upload = backup) {
  await db.exec(`CREATE TABLE IF NOT EXISTS backup_jobs (
    day TEXT PRIMARY KEY, owner TEXT, retryAt INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0
  )`);
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0,10);
  const owner = crypto.randomUUID();
  const claim = await db.query(`INSERT INTO backup_jobs(day,owner,retryAt) VALUES (?,?,?)
    ON CONFLICT(day) DO UPDATE SET owner=excluded.owner,retryAt=excluded.retryAt
    WHERE backup_jobs.done=0 AND backup_jobs.retryAt<=?`)
    .run(day,owner,now + 30*60*1000,now);
  if (!claim.changes) return;
  await upload();
  await db.query('UPDATE backup_jobs SET done=1 WHERE day=? AND owner=?').run(day,owner);
}

export function scheduleBackups() {
  const check=()=>runBackupJob().catch(()=>console.error('PaperOne backup failed. Check Drive, Turso and dump size.'));
  setTimeout(check, 30000).unref();
  setInterval(check,3600000).unref();
}
