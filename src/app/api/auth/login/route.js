import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/db.js';
import { createSessionToken, setSessionCookie } from '@/lib/auth.js';

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export async function POST(request) {
  try {
    const { usuario, password } = await request.json();

    if (!usuario || !password) {
      return NextResponse.json(
        { error: 'Usuario y contraseña son requeridos' },
        { status: 400 }
      );
    }

    const cleanUser = String(usuario || '').trim().toLowerCase();
    const hashedPassword = hashPassword(password);

    const user = await prisma.usuario.findFirst({
      where: {
        OR: [
          { usuario: cleanUser },
          { usuario: { equals: cleanUser, mode: 'insensitive' } }
        ]
      }
    });

    if (!user || user.password !== hashedPassword) {
      return NextResponse.json(
        { error: 'Usuario o contraseña incorrectos' },
        { status: 401 }
      );
    }

    if (user.activo === false) {
      return NextResponse.json(
        { error: 'Tu usuario fue deshabilitado. Contactá al administrador.' },
        { status: 403 }
      );
    }

    // Create session token (fresh iat = Date.now())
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

    // Set 90-day persistent cookie
    const isHttps = request.headers.get('x-forwarded-proto') === 'https' || request.url.startsWith('https:');
    setSessionCookie(response, token, isHttps);

    return response;
  } catch (error) {
    console.error('Error in login API:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
