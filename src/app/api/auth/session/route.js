import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionTokenFresh, createSessionToken, setSessionCookie, clearSessionCookie } from '@/lib/auth.js';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const isHttps = request?.headers?.get('x-forwarded-proto') === 'https' || request?.url?.startsWith('https:');
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');

    if (!sessionCookie) {
      return NextResponse.json({ authenticated: false });
    }

    const payload = await verifySessionTokenFresh(sessionCookie.value, true);

    if (!payload) {
      const res = NextResponse.json({ authenticated: false });
      clearSessionCookie(res, isHttps);
      return res;
    }

    const response = NextResponse.json({
      authenticated: true,
      user: {
        id: payload.id,
        usuario: payload.usuario,
        nombre: payload.nombre,
        rol: payload.rol
      }
    });

    // Rolling session preserving original iat so global/user revocations remain strictly enforced
    const freshToken = createSessionToken({
      id: payload.id,
      usuario: payload.usuario,
      nombre: payload.nombre,
      rol: payload.rol,
      iat: typeof payload.iat === 'number' ? payload.iat : Date.now()
    });
    setSessionCookie(response, freshToken, isHttps);

    return response;
  } catch (error) {
    console.error('Error in session API:', error);
    return NextResponse.json({ authenticated: false }, { status: 500 });
  }
}
