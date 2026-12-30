import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { admins } from '@/db/schema';
import { ApiError } from '@/server/http';

// Without ADMIN_SECRET a random key is used, so sessions end when the server restarts.
const g = globalThis as { __wowSecret?: string };
const secret = () => process.env.ADMIN_SECRET || (g.__wowSecret ??= crypto.randomBytes(32).toString('hex'));
export const COOKIE_NAME = 'admin_session';
export const SESSION_SECONDS = 12 * 60 * 60;

interface Session { id: string; email: string; role: 'ADMIN'; epoch: number; exp: number }

const sign = (data: string) => crypto.createHmac('sha256', secret()).update(data).digest();

export function signToken(s: Omit<Session, 'exp'>): string {
  const data = Buffer.from(JSON.stringify({ ...s, exp: Date.now() + SESSION_SECONDS * 1000 })).toString('base64url');
  return `${data}.${sign(data).toString('base64url')}`;
}

export function verifyToken(token: string): Session | null {
  try {
    const [data, sig] = token.split('.');
    const given = Buffer.from(sig, 'base64url');
    const want = sign(data);
    if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return null;
    const s = JSON.parse(Buffer.from(data, 'base64url').toString()) as Session;
    return Date.now() < s.exp ? s : null;
  } catch {
    return null;
  }
}

/** The signed-in admin, or null. Checks the database so a logged-out token stops working everywhere. */
export async function currentAdmin(req?: Request) {
  const bearer = req?.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  const token = bearer || cookies().get(COOKIE_NAME)?.value;
  const s = token ? verifyToken(token) : null;
  if (!s) return null;
  const db = await getDb();
  const a = await db.query.admins.findFirst({ where: eq(admins.id, s.id) });
  return a && a.session_epoch === s.epoch ? { id: a.id, email: a.email, role: s.role } : null;
}

export async function requireAdmin(req?: Request) {
  const a = await currentAdmin(req);
  if (!a) throw new ApiError('UNAUTHENTICATED', 'Please sign in to continue.');
  if (a.role !== 'ADMIN') throw new ApiError('FORBIDDEN', 'This account cannot manage the marketplace.');
  return a;
}

const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(8).toString('hex'), 10);

export async function login(email: string, password: string) {
  const db = await getDb();
  const a = await db.query.admins.findFirst({ where: eq(admins.email, email.toLowerCase().trim()) });
  const ok = await bcrypt.compare(password, a?.password || DUMMY_HASH);
  if (!a || !ok) return null;
  return { email: a.email, token: signToken({ id: a.id, email: a.email, role: 'ADMIN', epoch: a.session_epoch }) };
}

export async function endSessions(adminId: string) {
  const db = await getDb();
  await db.update(admins).set({ session_epoch: sql`${admins.session_epoch} + 1` }).where(eq(admins.id, adminId));
}
