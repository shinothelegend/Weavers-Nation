import { NextResponse } from 'next/server';
import { COOKIE_NAME, SESSION_SECONDS, login } from '@/lib/auth';
import { ApiError, route } from '@/server/http';

const WINDOW = 10 * 60 * 1000;
const LIMIT = 10;
const failures = new Map<string, number[]>();

export const POST = route('admin.login', async (req) => {
  const body = await req.json();
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password) throw new ApiError('VALIDATION_ERROR', 'Enter your email and password.', { ...(!email && { email: 'Enter your email.' }), ...(!password && { password: 'Enter your password.' }) });
  const recent = (failures.get(email) || []).filter((t) => t > Date.now() - WINDOW);
  if (recent.length >= LIMIT) throw new ApiError('RATE_LIMITED', 'Too many attempts. Please wait 10 minutes and try again.');
  const s = await login(email, password);
  if (!s) {
    failures.set(email, [...recent, Date.now()]);
    throw new ApiError('UNAUTHENTICATED', 'That email and password do not match.');
  }
  failures.delete(email);
  const res = NextResponse.json({ email: s.email });
  res.cookies.set(COOKIE_NAME, s.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_SECONDS });
  return res;
});
