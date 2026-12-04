import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionToken, setSessionCookie } from '@/lib/auth.js';
import prisma from '@/lib/db.js';
import { normalizeWhatsApp } from '@/lib/whatsapp.js';

// GET: Fetch client profile details, turn history, and logs
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');
    const session = sessionCookie ? verifySessionToken(sessionCookie.value) : null;
    if (!sessionCookie || !session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    const isOperator = session.rol === 'OPERADOR';

    const client = await prisma.cliente.findUnique({
      where: { id },
      include: {
        turnos: {
          include: {
            operador: { select: { id: true, nombre: true } }
          },
          orderBy: { fecha: 'desc' }
        },
        notificaciones: {
          orderBy: { fechaEnvio: 'desc' }
        }
      }
    });

    if (!client) {
      return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 });
    }

    return NextResponse.json(client);
  } catch (error) {
    console.error('Error fetching client details:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

// PUT: Update client profile
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');
    const session = sessionCookie ? verifySessionToken(sessionCookie.value) : null;
    if (!sessionCookie || !session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    const isOperator = session.rol === 'OPERADOR';

    const body = await request.json();
    const {
      nombreCompleto,
      whatsapp,
      email,
      dni,
      canalAdquisicion,
      estado,
      frecuencia,
      observaciones,
      notasGonzalo,
      fechaPrimerTurno,
      fechaNacimiento,
      sesionesPrevias,
      enviarNotificaciones,
      bloqueado,
      recibioResena,
      permitirReprogramacionCorta,
      excepcionSena,
      notifWhatsapp,
      notifEmail,
      notifAltaTurno,
      notifCancelacion,
      notifReprogramacion,
      notifMantenimiento,
      notifCumpleanos
    } = body;

    const cleanDni = dni !== undefined ? (dni ? String(dni).replace(/\D/g, '').trim() : null) : undefined;

    // 1. DNI Uniqueness check (only if non-empty and changed)
    if (cleanDni) {
      const existingDni = await prisma.cliente.findFirst({
        where: {
          dni: cleanDni,
          id: { not: id }
        }
      });
      if (existingDni) {
        return NextResponse.json({ error: 'Ya existe otro cliente registrado con el DNI ingresado.' }, { status: 400 });
      }
    }

    // 2. Email Uniqueness check
    if (email) {
      const existingEmail = await prisma.cliente.findFirst({
        where: {
          email,
          id: { not: id }
        }
      });
      if (existingEmail) {
        return NextResponse.json({ error: 'Ya existe otro cliente registrado con el Email ingresado.' }, { status: 400 });
      }
    }

    const finalWhatsapp = whatsapp ? normalizeWhatsApp(whatsapp) : undefined;

    // 3. WhatsApp Uniqueness check
    if (finalWhatsapp) {
      const existingWhatsapp = await prisma.cliente.findFirst({
        where: {
          whatsapp: finalWhatsapp,
          id: { not: id }
        }
      });
      if (existingWhatsapp) {
        return NextResponse.json({ error: 'Ya existe otro cliente registrado con el número de WhatsApp ingresado.' }, { status: 400 });
      }
    }

    const updateData = {};
    if (nombreCompleto) updateData.nombreCompleto = nombreCompleto;
    if (finalWhatsapp !== undefined) updateData.whatsapp = finalWhatsapp;
    if (email) updateData.email = email;
    if (cleanDni !== undefined) updateData.dni = cleanDni;
    if (canalAdquisicion) updateData.canalAdquisicion = canalAdquisicion;
    if (estado) updateData.estado = estado;
    if (frecuencia !== undefined) updateData.frecuencia = Number(frecuencia);
    if (observaciones !== undefined) updateData.observaciones = observaciones;
    if (notasGonzalo !== undefined) {
      const currentCliForNotas = await prisma.cliente.findUnique({
        where: { id },
        select: { notasGonzalo: true }
      });
      const nextNotasTrim = typeof notasGonzalo === 'string' ? notasGonzalo.trim() : (notasGonzalo ?? '');
      const prevNotasTrim = typeof currentCliForNotas?.notasGonzalo === 'string'
        ? currentCliForNotas.notasGonzalo.trim()
        : (currentCliForNotas?.notasGonzalo ?? '');

      if (nextNotasTrim !== prevNotasTrim) {
        updateData.notasGonzalo = nextNotasTrim;
        // Also update upcoming active turnos (today in Argentina UTC-3 or future) for this client so active appointments reflect the change (D-199)
        const now = new Date();
        const argDate = new Date(now.getTime() - (3 * 3600000));
        const todayArgStr = argDate.toISOString().split('T')[0];
        const todayArg = new Date(todayArgStr + 'T00:00:00.000Z');
        await prisma.turno.updateMany({
          where: {
            clienteId: id,
            fecha: { gte: todayArg },
            estado: { notIn: ['CANCELADO', 'NO_ASISTIO'] }
          },
          data: { notasGonzalo: nextNotasTrim }
        });
        console.log(`[Cliente PUT notasGonzalo] client=${id} updated client + upcoming turnos >= ${todayArgStr}`);
      }
    }
    if (!isOperator) {
      if (fechaPrimerTurno !== undefined) updateData.fechaPrimerTurno = fechaPrimerTurno ? new Date(fechaPrimerTurno) : null;
      if (fechaNacimiento !== undefined) updateData.fechaNacimiento = fechaNacimiento ? new Date(fechaNacimiento) : null;
      if (sesionesPrevias !== undefined && !isNaN(Number(sesionesPrevias))) updateData.sesionesPrevias = Number(sesionesPrevias);
    }
    if (enviarNotificaciones !== undefined) updateData.enviarNotificaciones = Boolean(enviarNotificaciones);
    if (bloqueado !== undefined) {
      updateData.bloqueado = Boolean(bloqueado);
      if (Boolean(bloqueado)) {
        updateData.estado = 'BLOQUEADO';
      } else if (updateData.estado === undefined || updateData.estado === 'BLOQUEADO') {
        updateData.estado = 'ACTIVO';
      }
    }
    if (recibioResena !== undefined) updateData.recibioResena = Boolean(recibioResena);
    if (permitirReprogramacionCorta !== undefined) updateData.permitirReprogramacionCorta = Boolean(permitirReprogramacionCorta);
    if (excepcionSena !== undefined) {
      const nextExc = Boolean(excepcionSena);
      updateData.excepcionSena = nextExc;
      if (nextExc) {
        const currentCli = await prisma.cliente.findUnique({
          where: { id },
          select: { excepcionSena: true, excepcionSenaFecha: true }
        });
        if (!currentCli?.excepcionSena || !currentCli?.excepcionSenaFecha) {
          updateData.excepcionSenaFecha = new Date();
        }
      } else {
        updateData.excepcionSenaFecha = null;
      }
    }
    if (notifWhatsapp !== undefined) updateData.notifWhatsapp = Boolean(notifWhatsapp);
    if (notifEmail !== undefined) updateData.notifEmail = Boolean(notifEmail);
    if (notifAltaTurno !== undefined) updateData.notifAltaTurno = Boolean(notifAltaTurno);
    if (notifCancelacion !== undefined) updateData.notifCancelacion = Boolean(notifCancelacion);
    if (notifReprogramacion !== undefined) updateData.notifReprogramacion = Boolean(notifReprogramacion);
    if (notifMantenimiento !== undefined) updateData.notifMantenimiento = Boolean(notifMantenimiento);
    if (notifCumpleanos !== undefined) updateData.notifCumpleanos = Boolean(notifCumpleanos);

    const updated = await prisma.cliente.update({
      where: { id },
      data: updateData
    });

    const response = NextResponse.json(updated);
    const isHttps = request.headers.get('x-forwarded-proto') === 'https' || request.url.startsWith('https:');
    setSessionCookie(response, sessionCookie.value, isHttps);
    return response;
  } catch (error) {
    console.error('Error updating client:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

// DELETE: Delete client and cascade delete their appointments
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');
    const session = sessionCookie ? verifySessionToken(sessionCookie.value) : null;
    if (!sessionCookie || !session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    const isOperator = session.rol === 'OPERADOR';

    await prisma.cliente.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting client:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
