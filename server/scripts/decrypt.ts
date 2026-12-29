import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { unseal } from '../src/backupCodec';

const file=process.argv[2];
if (!file?.endsWith('.sql.gz.enc')) throw Error('Provide the downloaded .sql.gz.enc file');
const {BACKUP_KEY}=JSON.parse(readFileSync(join(import.meta.dir,'../data/paperone-cloud.json'),'utf8'));
writeFileSync(file.slice(0,-7),unseal(readFileSync(file),BACKUP_KEY),{flag:'wx',mode:0o600});
