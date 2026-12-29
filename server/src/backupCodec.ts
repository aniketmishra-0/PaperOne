import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';

export function seal(sql:Buffer, key:string) {
  const iv=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv);
  const data=Buffer.concat([cipher.update(gzipSync(sql)),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),data]);
}

export function unseal(file:Buffer, key:string) {
  const decipher=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),file.subarray(0,12));
  decipher.setAuthTag(file.subarray(12,28));
  return gunzipSync(Buffer.concat([decipher.update(file.subarray(28)),decipher.final()]));
}
