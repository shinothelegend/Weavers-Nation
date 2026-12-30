import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { getDb } from '@/db';
import { media } from '@/db/schema';
import { ApiError } from './http';

export const MAX_BYTES = 10 * 1024 * 1024;
export const uploadsDir = () => path.resolve(process.env.UPLOADS_DIR || './data/uploads');
export const TYPES: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/** Reads the file's first bytes; the name and the browser's MIME type are not trusted. */
export function sniff(b: Uint8Array): keyof typeof TYPES | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return 'png';
  const s = (a: number, z: number) => String.fromCharCode(...b.slice(a, z));
  if (s(0, 4) === 'RIFF' && s(8, 12) === 'WEBP') return 'webp';
  return null;
}

export async function storeUpload(file: File, alt: string) {
  if (file.size > MAX_BYTES) throw new ApiError('PAYLOAD_TOO_LARGE', 'This photo is larger than 10 MB. Please choose a smaller one.');
  if (!/\.(jpe?g|png|webp)$/i.test(file.name)) throw new ApiError('UNSUPPORTED_MEDIA', 'Please choose a JPG, PNG or WebP photo.');
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) throw new ApiError('UNSUPPORTED_MEDIA', 'This file is not a real JPG, PNG or WebP photo.');
  const id = randomUUID();
  await fs.mkdir(uploadsDir(), { recursive: true });
  await fs.writeFile(path.join(uploadsDir(), `${id}.${ext}`), buf);
  const row = { id, url: `/uploads/${id}.${ext}`, alt_text: alt.slice(0, 255) || null, mime_type: TYPES[ext], size_bytes: buf.length };
  await (await getDb()).insert(media).values(row);
  return { id, url: row.url, altText: row.alt_text, mimeType: row.mime_type, sizeBytes: row.size_bytes };
}
