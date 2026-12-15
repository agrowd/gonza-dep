import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  SESSION_COOKIE_NAME,
  verifySessionTokenFresh,
  revokeUserSessions,
  revokeAllSessions,
  clearSessionCookie
} from '@/lib/auth.js';
import prisma from '@/lib/db.js';

export async function POST(request) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);
    if (!sessionCookie) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const session = await verifySessionTokenFresh(sessionCookie.value, true);
    if (!session || session.rol !== 'ADMIN') {
      return NextResponse.json({ error: 'Acceso restringido a administradores' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const scope = String(body?.scope || 'ALL').toUpperCase();
    const userId = body?.userId ? String(body.userId) : null;
    const isHttps = request.headers.get('x-forwarded-proto') === 'https' || request.url.startsWith('https:');

    if (scope === 'USER') {
      if (!userId) {
        return NextResponse.json({ error: 'ID de usuario requerido' }, { status: 400 });
      }
      const targetUser = await prisma.usuario.findUnique({
        where: { id: userId },
        select: { id: true, nombre: true, usuario: true }
      });
      if (!targetUser) {
        return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
      }

      await revokeUserSessions(userId);
      const res = NextResponse.json({
        success: true,
        scope: 'USER',
        selfRevoked: String(session.id) === String(userId),
        message: `Se cerraron todas las sesiones abiertas de ${targetUser.nombre} (@${targetUser.usuario}) en Agenda y Panel IA.`
      });
      if (String(session.id) === String(userId)) {
        clearSessionCookie(res, isHttps);
      }
      return res;
    }

    // Global revocation: invalidates ALL active sessions across all users and both systems (Agenda + Panel IA)
    await revokeAllSessions();

    const res = NextResponse.json({
      success: true,
      scope: 'ALL',
      selfRevoked: true,
      message: 'Se cerraron TODAS las sesiones abiertas en todos los dispositivos (Agenda y Panel IA).'
    });
    clearSessionCookie(res, isHttps);
    return res;
  } catch (error) {
    console.error('Error in POST /api/admin/sesiones/revocar:', error);
    return NextResponse.json({ error: 'Error al revocar sesiones' }, { status: 500 });
  }
}
