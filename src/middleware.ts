import { NextResponse, type NextRequest } from 'next/server';
/** Passes the requested admin path to the layout, so sign-in can return there. Access itself is checked on the server. */
export function middleware(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set('x-path', req.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: '/admin/:path*' };
