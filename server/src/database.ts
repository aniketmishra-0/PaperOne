import { createClient } from '@libsql/client/http';
import type { Client, Transaction, InValue } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const url = process.env.TURSO_DATABASE_URL?.trim();
const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
export const cloud = process.env.PAPERONE_CLOUD === '1' || !!process.env.SPACE_ID;
// Bootstrap mode can serve tests before the owner has authorized Google Drive.
export const storagePending = cloud && process.env.PAPERONE_STORAGE_PENDING === '1';
const driveReady = process.env.GOOGLE_REFRESH_TOKEN && process.env.GOOGLE_CLIENT_ID &&
  process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_DRIVE_FOLDER_ID;
if (cloud && [process.env.FACULTY_PIN, process.env.REVIEWER_PIN].some(pin => pin && pin.trim().length < 16)) {
  throw Error('Studio role PINs require at least 16 characters.');
}
if (cloud && (!url || !authToken || (!storagePending && !driveReady) ||
    !/^[a-f0-9]{64}$/.test(process.env.BACKUP_KEY || '') || (process.env.ADMIN_PIN?.trim().length || 0) < 16)) {
  throw Error('Missing PaperOne cloud secrets or weak ADMIN_PIN. Check Space settings.');
}
if (!!url !== !!authToken || (url && !/^(libsql|https):\/\/[a-z0-9.-]+\.turso\.io\/?$/i.test(url))) {
  throw Error('Set both a valid Turso database URL and token.');
}

const dbPath = process.env.DB_PATH?.trim() || join(import.meta.dir, '..', 'data', 'softprep.sqlite');
export const uploadsDir = join(dirname(dbPath), 'uploads');
if (!url) mkdirSync(dirname(dbPath), { recursive: true });
const client: Client = url
  ? createClient({url: url.replace(/^libsql:/i, 'https:'), authToken,
      fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, {...init, signal: AbortSignal.timeout(20000)})})
  : (await import('@libsql/client/sqlite3')).createClient({url: pathToFileURL(dbPath).href});

function statements(connection: Client | Transaction) {
  return {
    query(sql: string) {
      const execute = (...args: InValue[]) => connection.execute({sql, args});
      return {
        async all(...args: InValue[]): Promise<Record<string, unknown>[]> { return (await execute(...args)).rows; },
        async get(...args: InValue[]): Promise<Record<string, unknown> | null> { return (await execute(...args)).rows[0] ?? null; },
        async run(...args: InValue[]) { return {changes: (await execute(...args)).rowsAffected}; },
      };
    },
  };
}

export const db = {
  ...statements(client),
  exec: (sql: string) => client.executeMultiple(sql),
  async transaction<T>(action: (tx: ReturnType<typeof statements>) => Promise<T>) {
    const tx = await client.transaction('write');
    try {
      const result = await action(statements(tx));
      await tx.commit();
      return result;
    } catch (err) {
      if (!tx.closed) await tx.rollback();
      throw err;
    } finally {
      tx.close();
    }
  },
};
