import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import * as schema from './schema';
import { DDL } from './migrate';
import * as path from 'path';
import * as fs from 'fs';

export type Db = ReturnType<typeof drizzle<typeof schema>>;

declare global {
  // One embedded Postgres per process; the promise stops parallel requests opening it twice.
  // eslint-disable-next-line no-var
  var __wowDb: Promise<{ db: Db; client: PGlite }> | undefined;
}

async function open() {
  const dataDir = path.resolve(process.env.PG_DATA_DIR || './data/pgdata');
  fs.mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  await client.waitReady;
  await client.exec(DDL);
  return { db: drizzle(client, { schema }) as Db, client };
}

export function openDb() {
  if (!globalThis.__wowDb) {
    globalThis.__wowDb = open().catch((e) => {
      globalThis.__wowDb = undefined;
      throw e;
    });
  }
  return globalThis.__wowDb;
}

export async function getDb(): Promise<Db> {
  return (await openDb()).db;
}
