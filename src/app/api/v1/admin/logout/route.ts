import { NextResponse } from 'next/server';
import { COOKIE_NAME, currentAdmin, endSessions } from '@/lib/auth';
import { route } from '@/server/http';

export const POST = route('admin.logout', async (req) => {
  const a = await currentAdmin(req);
  if (a) await endSessions(a.id);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
});
