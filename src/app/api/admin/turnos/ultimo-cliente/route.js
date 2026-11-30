import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionToken } from '@/lib/auth.js';
import prisma from '@/lib/db.js';

export async function GET(request) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');
    if (!sessionCookie || !verifySessionToken(sessionCookie.value)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const clienteId = searchParams.get('clienteId');
    const nombre = searchParams.get('nombre');

    let targetClienteId = clienteId;
    if (!targetClienteId && nombre) {
      const c = await prisma.cliente.findFirst({
        where: {
          nombreCompleto: { equals: nombre.trim() }
        }
      });
      if (c) targetClienteId = c.id;
    }

    if (!targetClienteId) {
      return NextResponse.json({ found: false });
    }

    // Consultar datos del cliente (saldo a favor, canal de adquisición y sesiones previas para D-197)
    const clienteData = await prisma.cliente.findUnique({
      where: { id: targetClienteId },
      select: {
        id: true,
        nombreCompleto: true,
        saldoAFavor: true,
        canalAdquisicion: true,
        sesionesPrevias: true
      }
    });

    // Buscar el último turno real del cliente (excluyendo BLOQUEADO, ordenado por fecha DESC, createdAt DESC)
    const ultimoTurno = await prisma.turno.findFirst({
      where: {
        clienteId: targetClienteId,
        estado: { not: 'BLOQUEADO' }
      },
      orderBy: [
        { fecha: 'desc' },
        { horaInicio: 'desc' },
        { createdAt: 'desc' }
      ]
    });

    if (!ultimoTurno) {
      return NextResponse.json({
        found: false,
        clienteId: targetClienteId,
        clienteCanalAdquisicion: clienteData?.canalAdquisicion || 'ORGANICO',
        clienteSesionesPrevias: Number(clienteData?.sesionesPrevias || 0),
        saldoAFavor: Number(clienteData?.saldoAFavor || 0)
      });
    }

    // Parsear zonas
    let parsedZones = [];
    try {
      parsedZones = JSON.parse(ultimoTurno.zonas);
    } catch {
      parsedZones = [];
    }

    let computedSeñaEstado = ultimoTurno.señaEstado;
    let computedValorSeña = ultimoTurno.valorSeña;

    const clienteSaldoAFavor = Number(clienteData?.saldoAFavor || 0);

    if (clienteSaldoAFavor > 0) {
      computedSeñaEstado = 'CONSERVADA';
      computedValorSeña = clienteSaldoAFavor;
    } else if (ultimoTurno.estado === 'NO_ASISTIO') {
      computedSeñaEstado = 'PERDIDA';
      if (!computedValorSeña || Number(computedValorSeña) === 0) {
        computedValorSeña = Number(ultimoTurno.valorSeña || 0);
      }
    } else if (!computedSeñaEstado && ultimoTurno.estado === 'CANCELADO') {
      const obs = ultimoTurno.observaciones || '';
      if (obs.includes('Guardada') || obs.includes('guardada') || obs.includes('CONSERVADA')) {
        computedSeñaEstado = 'CONSERVADA';
      } else if (obs.includes('Pierde seña') || obs.includes('pierde seña') || obs.includes('PERDIDA')) {
        computedSeñaEstado = 'PERDIDA';
      }
    }

    if ((!computedValorSeña || computedValorSeña === 0) && ultimoTurno.observaciones) {
      const match = ultimoTurno.observaciones.match(/seña(?: de)?\s*\$?([\d.]+)/i);
      if (match && match[1]) {
        const parsed = Number(match[1].replace(/\./g, ''));
        if (!isNaN(parsed) && parsed > 0) {
          computedValorSeña = parsed;
        }
      }
    }

    return NextResponse.json({
      found: true,
      turnoId: ultimoTurno.id,
      fecha: ultimoTurno.fecha,
      horaInicio: ultimoTurno.horaInicio,
      estado: ultimoTurno.estado,
      subEstado: ultimoTurno.subEstado || null,
      clienteCanalAdquisicion: clienteData?.canalAdquisicion || 'ORGANICO',
      clienteSesionesPrevias: Number(clienteData?.sesionesPrevias || 0),
      señaEstado: computedSeñaEstado, // 'CONSERVADA' | 'PERDIDA' | null
      valorTotal: ultimoTurno.valorTotal,
      valorSeña: computedValorSeña,
      saldoAFavor: clienteSaldoAFavor,
      isSaldoAFavor: clienteSaldoAFavor > 0,
      zonas: parsedZones,
      zonasRaw: ultimoTurno.zonas,
      duracionMinutos: ultimoTurno.duracionMinutos,
      descuentoTipo: ultimoTurno.descuentoTipo,
      descuentoValor: ultimoTurno.descuentoValor,
      bonificacion: ultimoTurno.bonificacion,
      metodoPago: ultimoTurno.metodoPago || 'TRANSFERENCIA',
      observaciones: ultimoTurno.observaciones,
      notasGonzalo: ultimoTurno.notasGonzalo
    });
  } catch (error) {
    console.error('Error fetching ultimo turno de cliente:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
