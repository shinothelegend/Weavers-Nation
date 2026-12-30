import * as fs from 'fs/promises';
import * as path from 'path';
import { TYPES, uploadsDir } from '@/server/media';

/** Uploads live outside /public because `next start` only serves public files that existed at build time. */
export async function GET(_req: Request, { params }: { params: { file: string } }) {
  const m = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(params.file);
  if (!m) return new Response('Not found', { status: 404 });
  try {
    const buf = await fs.readFile(path.join(uploadsDir(), params.file));
    return new Response(new Uint8Array(buf), { headers: { 'content-type': TYPES[m[1]], 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
