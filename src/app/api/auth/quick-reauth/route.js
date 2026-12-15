import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/db.js';
import { createSessionToken, setSessionCookie } from '@/lib/auth.js';

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export async function POST(request) {
  try {
    const { password, usuario = 'admin' } = await request.json();

    if (!password) {
      return NextResponse.json(
        { error: 'Contraseña requerida' },
        { status: 400 }
      );
    }

    const cleanUser = String(usuario || 'admin').trim().toLowerCase();
    const hashedPassword = hashPassword(password);

    // Find active user matching requested username (or active ADMIN if 'admin')
    const user = await prisma.usuario.findFirst({
      where: {
        activo: true,
        OR: cleanUser === 'admin'
          ? [{ usuario: 'admin' }, { rol: 'ADMIN' }]
          : [{ usuario: cleanUser }, { usuario: { equals: cleanUser, mode: 'insensitive' } }]
      }
    });

    if (!user || user.activo === false || user.password !== hashedPassword) {
      return NextResponse.json(
        { error: 'Contraseña incorrecta o usuario inactivo' },
        { status: 401 }
      );
    }

    // Create session token
    const token = createSessionToken({
      id: user.id,
      usuario: user.usuario,
      nombre: user.nombre,
      rol: user.rol,
      iat: Date.now()
    });

    // Create response
    const response = NextResponse.json({
      success: true,
      user: {
        usuario: user.usuario,
        nombre: user.nombre,
        rol: user.rol
      }
    });

    // Set 90-day persistent session cookie
    const isHttps = request.headers.get('x-forwarded-proto') === 'https' || request.url.startsWith('https:');
    setSessionCookie(response, token, isHttps);

    return response;
  } catch (error) {
    console.error('Error in quick-reauth API:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
