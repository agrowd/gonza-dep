import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionTokenFresh, clearSessionCookie } from '@/lib/auth.js';

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME);
  const isHttps = request.headers.get('x-forwarded-proto') === 'https' || request.url.startsWith('https:');

  const session = sessionCookie?.value
    ? await verifySessionTokenFresh(sessionCookie.value)
    : null;

  if (pathname === '/login') {
    if (session) {
      return NextResponse.redirect(new URL('/admin/agenda', request.url));
    }
    const res = NextResponse.next();
    if (sessionCookie?.value) {
      clearSessionCookie(res, isHttps);
    }
    return res;
  }

  if (pathname.startsWith('/api/admin')) {
    if (!session) {
      const res = NextResponse.json(
        { error: 'Sesión cerrada o no autorizada. Iniciá sesión nuevamente.' },
        { status: 401 }
      );
      if (sessionCookie?.value) {
        clearSessionCookie(res, isHttps);
      }
      return res;
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/admin')) {
    if (!session) {
      const res = NextResponse.redirect(new URL('/login', request.url));
      if (sessionCookie?.value) {
        clearSessionCookie(res, isHttps);
      }
      return res;
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*', '/login']
};
