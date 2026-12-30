import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import * as schema from './schema';
import * as path from 'path';
import * as fs from 'fs';

declare global {
  // eslint-disable-next-line no-var
  var __pgliteClient: PGlite | undefined;
  // eslint-disable-next-line no-var
  var __drizzleDb: ReturnType<typeof drizzle<typeof schema>> | undefined;
}

export async function getDb() {
  if (globalThis.__drizzleDb) {
    return globalThis.__drizzleDb;
  }

  const dataDir = path.resolve(process.env.PG_DATA_DIR || './data/pgdata');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!globalThis.__pgliteClient) {
    globalThis.__pgliteClient = new PGlite(dataDir);
    await globalThis.__pgliteClient.waitReady;
  }

  const db = drizzle(globalThis.__pgliteClient, { schema });
  globalThis.__drizzleDb = db;
  return db;
}
