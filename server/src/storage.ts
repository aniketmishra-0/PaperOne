import { storagePending } from './database';
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { db, uploadsDir } from './db';
import { drive, secondDrive, DriveFull } from './drive';

if (drive || storagePending) {
  await db.exec('CREATE TABLE IF NOT EXISTS drive_files (name TEXT PRIMARY KEY, file_id TEXT NOT NULL UNIQUE)');
} else {
  mkdirSync(join(uploadsDir,'materials'), {recursive:true});
}

// Existing rows keep their original IDs. Only overflow files use a prefix.
const secondPrefix='second:';
async function locate(name:string) {
  const row=await db.query('SELECT file_id FROM drive_files WHERE name=?').get(name);
  const id=row?.file_id as string | undefined;
  if (!id || !drive) return null;
  if (!id.startsWith(secondPrefix)) return {account:drive,id};
  if (!secondDrive) throw Error('Second Google Drive needs to be connected');
  return {account:secondDrive,id:id.slice(secondPrefix.length)};
}

export async function storeFile(name:string, mime:string, bytes:Uint8Array, folders:string[]) {
  if (storagePending) throw Error('Google Drive authorization pending');
  if (!drive) return Bun.write(join(uploadsDir,name),bytes);
  const filename=name.split('/').pop()!;
  let account=drive;
  let id:string;
  try {
    id=await account.put(folders,filename,mime,bytes);
  } catch (error) {
    if (!(error instanceof DriveFull) || !secondDrive) throw error;
    account=secondDrive;
    id=await account.put(folders,filename,mime,bytes);
  }
  const storedId=account===drive ? id : secondPrefix+id;
  await db.query('INSERT INTO drive_files(name,file_id) VALUES(?,?)').run(name,storedId);
}

export async function readFile(name:string) {
  if (storagePending) throw Error('Google Drive authorization pending');
  if (!drive) {
    const file=Bun.file(join(uploadsDir,name));
    return await file.exists() ? file : null;
  }
  const file=await locate(name);
  return file ? file.account.read(file.id) : null;
}

export async function removeFile(name:string) {
  if (storagePending) throw Error('Google Drive authorization pending');
  if (!drive) return rmSync(join(uploadsDir,name),{force:true});
  const file=await locate(name);
  if (file) {
    await file.account.trash(file.id);
    await db.query('DELETE FROM drive_files WHERE name=?').run(name);
  }
}
