import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { getDb } from '@/db';
import { admins } from '@/db/schema';
import { eq } from 'drizzle-orm';

const ADMIN_SECRET = process.env.ADMIN_SECRET || crypto.randomBytes(32).toString('hex');
const COOKIE_NAME = 'admin_session';

export function signToken(payload: { email: string; id: string }): string {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 24 * 60 * 60 * 1000 })).toString('base64url');
  const signature = crypto.createHmac('sha256', ADMIN_SECRET).update(data).digest('base64url');
  return `${data}.${signature}`;
}

export function verifyToken(token: string): { email: string; id: string } | null {
  try {
    const [data, signature] = token.split('.');
    if (!data || !signature) return null;
    const expectedSignature = crypto.createHmac('sha256', ADMIN_SECRET).update(data).digest('base64url');
    if (signature !== expectedSignature) return null;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8'));
    if (Date.now() > parsed.exp) return null;
    return { email: parsed.email, id: parsed.id };
  } catch {
    return null;
  }
}

export async function verifyAdminRequest(request?: Request): Promise<boolean> {
  // Check Authorization header first (e.g. Bearer token)
  if (request) {
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      if (verifyToken(token)) return true;
    }
  }

  // Check cookie
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (token && verifyToken(token)) {
      return true;
    }
  } catch {
    // If called outside request context
  }

  return false;
}

export async function authenticateAdmin(email: string, passwordPlain: string) {
  const db = await getDb();
  const found = await db.query.admins.findFirst({
    where: eq(admins.email, email.toLowerCase().trim()),
  });

  if (!found) return null;

  const valid = await bcrypt.compare(passwordPlain, found.password);
  if (!valid) return null;

  const token = signToken({ email: found.email, id: found.id });
  return { admin: found, token };
}

export { COOKIE_NAME };

