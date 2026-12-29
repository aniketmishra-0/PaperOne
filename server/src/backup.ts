import { drive, secondDrive, type Drive } from './drive';
import { getKv, setKv } from './db';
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

export function scheduleBackups() {
  const check=()=>backup().catch(()=>console.error('PaperOne backup failed. Check Drive, Turso and dump size.'));
  setTimeout(check, 30000).unref();
  setInterval(check,3600000).unref();
}
