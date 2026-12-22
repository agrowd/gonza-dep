import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionToken, setSessionCookie } from '@/lib/auth.js';
import prisma from '@/lib/db.js';
import { sendWhatsAppMessage, parseTemplate, parseWppTemplate, formatCurrencyArs } from '@/lib/whatsapp.js';
import { sendNoShowEmail, sendCancellationEmail, sendRescheduleEmail } from '@/lib/email.js';
import { canSendNotification } from '@/lib/notifications.js';
import { getEligibleComisionGestiones } from '@/lib/comisionGestion.js';
import { cleanOtrosTextoForSave } from '@/lib/zonasOtros.js';
import { syncIndividualDiscountConsumption } from '@/lib/descuentoIndividual.js';

// Helper to format date
function formatDate(date) {
  return new Date(date).toLocaleDateString('es-ES', { dateStyle: 'long', timeZone: 'UTC' });
}

// Convert HH:MM to minutes from midnight
function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

function isPastDateTime(fechaStr) {
  const now = new Date();
  const offsetBuenosAires = -3;
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const nowLocal = new Date(utc + (3600000 * offsetBuenosAires));
  const todayStr = nowLocal.toISOString().split('T')[0];
  
  // Only block dates strictly before today (yesterday or earlier)
  return fechaStr < todayStr;
}

async function hasOverlappingTurno(fechaStr, horaInicio, horaFin, excludeTurnoId = null, boxId = null, operadorId = null) {
  const targetDate = new Date(fechaStr + 'T00:00:00');
  const dayTurnos = await prisma.turno.findMany({
    where: {
      fecha: targetDate,
      estado: { not: 'CANCELADO' },
      id: excludeTurnoId ? { not: excludeTurnoId } : undefined
    },
    include: {
      cliente: true,
      box: true,
      operador: true
    }
  });

  const newStartMin = timeToMinutes(horaInicio);
  const newEndMin = timeToMinutes(horaFin);

  // Resolver Box y Operador por defecto canónicos para comparaciones robustas (D-170)
  let defaultBoxId = null;
  let defaultOpId = null;
  try {
    const defaultBox = await prisma.box.findFirst({ where: { activo: true }, orderBy: { esPrincipal: 'desc' } });
    if (defaultBox) defaultBoxId = String(defaultBox.id);
  } catch (e) {}

  try {
    const allUsers = await prisma.usuario.findMany();
    const defaultOp = allUsers.find(u => u.nombre?.toLowerCase().includes('gonzalo') || u.usuario?.toLowerCase() === 'gonzalo')
      || allUsers.find(u => u.rol === 'ADMIN')
      || allUsers[0];
    if (defaultOp) defaultOpId = String(defaultOp.id);
  } catch (e) {}

  const effectiveCurBoxId = boxId ? String(boxId) : defaultBoxId;
  const effectiveCurOpId = operadorId ? String(operadorId) : defaultOpId;

  for (const t of dayTurnos) {
    const startMin = timeToMinutes(t.horaInicio);
    const endMin = timeToMinutes(t.horaFin);
    if (startMin < newEndMin && endMin > newStartMin) {
      if (t.estado === 'BLOQUEADO') {
        const tBox = t.boxId ? String(t.boxId) : defaultBoxId;
        if (!t.boxId || !effectiveCurBoxId || tBox === effectiveCurBoxId) {
          return t;
        }
        continue;
      }

      // Regla Multi-agenda: Se permite superposición horaria SI Y SOLO SI
      // se realizan en Boxes distintos Y con Operadores distintos.
      const tEffectiveBoxId = t.boxId ? String(t.boxId) : defaultBoxId;
      const tEffectiveOpId = t.operadorId ? String(t.operadorId) : defaultOpId;

      const sameBox = (tEffectiveBoxId && effectiveCurBoxId && tEffectiveBoxId === effectiveCurBoxId) || (!tEffectiveBoxId && !effectiveCurBoxId);
      const sameOp = (tEffectiveOpId && effectiveCurOpId && tEffectiveOpId === effectiveCurOpId) || (!tEffectiveOpId && !effectiveCurOpId);

      if (sameBox || sameOp) {
        return t;
      }
    }
  }
  return null;
}


// GET: Fetch single appointment by ID
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');
    const sessionUser = sessionCookie ? verifySessionToken(sessionCookie.value) : null;
    if (!sessionCookie || !sessionUser) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    const isOperator = sessionUser.rol === 'OPERADOR';

    if (!id) {
      return NextResponse.json({ error: 'ID de turno requerido' }, { status: 400 });
    }

    const turno = await prisma.turno.findUnique({
      where: { id: String(id) },
      include: {
        box: true,
        operador: {
          select: {
            id: true,
            nombre: true,
            usuario: true,
            rol: true
          }
        },
        comisionUsuario: {
          select: {
            id: true,
            nombre: true,
            usuario: true,
            comisionTurnoPct: true
          }
        },
        cliente: {
          include: {
            turnos: {
              select: {
                id: true,
                fecha: true,
                horaInicio: true,
                horaFin: true,
                estado: true,
                subEstado: true,
                createdAt: true,
                zonas: true,
                valorTotal: true,
                valorSeña: true,
                saldoPendiente: true,
                senasCobradasIds: true,
                metodoPago: true
              },
              orderBy: { fecha: 'desc' }
            }
          }
        }
      }
    });

    if (!turno) {
      return NextResponse.json({ error: 'Turno no encontrado' }, { status: 404 });
    }

    return NextResponse.json(turno);
  } catch (error) {
    console.error('Error fetching turno by id:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

// PUT: Update appointment (actions: reprogram, cancel, mark completed, approve)
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');
    const sessionUser = sessionCookie ? verifySessionToken(sessionCookie.value) : null;
    if (!sessionCookie || !sessionUser) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    const isOperator = sessionUser.rol === 'OPERADOR';

    // Determine profile name and role label for audit tags
    let authorLabel = 'Administrador';
    if (sessionUser) {
      let uName = sessionUser.nombre;
      let uRol = sessionUser.rol;
      if (!uName && sessionUser.id) {
        try {
          const dbUser = await prisma.usuario.findUnique({
            where: { id: sessionUser.id },
            select: { nombre: true, usuario: true, rol: true }
          });
          if (dbUser) {
            uName = dbUser.nombre || dbUser.usuario;
            uRol = dbUser.rol || uRol;
          }
        } catch (e) {
          console.error('Error fetching dbUser in PUT turno:', e);
        }
      }
      uName = uName || sessionUser.usuario || 'Administrador';
      const roleDisplay = (uRol === 'RECEPCION' || uRol === 'RECEPCIONISTA')
        ? 'Recepcionista'
        : (uRol === 'OPERADOR' ? 'Operador' : 'Administrador');
      authorLabel = `${uName} (${roleDisplay})`;
    }

    const body = await request.json();
    const {
      operadorId,
      comisionUsuarioId,
      comisionPorcentaje,
      fechaStr,
      horaInicio,
      horaFin,
      estado,
      subEstado,
      señaEstado,
      enviarNotificaciones,
      preserveDeposit,
      valorTotal,
      valorSeña,
      bonificacion,
      descuentoTipo,
      descuentoValor,
      observaciones,
      selectedZoneIds,
      hasOtros,
      otrosTexto,
      otrosPrecio
    } = body;

    // Fetch old turn state
    const oldTurn = await prisma.turno.findUnique({
      where: { id },
      include: { cliente: true }
    });

    if (!oldTurn) {
      return NextResponse.json({ error: 'Turno no encontrado' }, { status: 404 });
    }

    // Robust date extractor helpers to prevent UTC / local shift mismatches
    const toUtcDateStr = (d) => {
      if (!d) return '';
      if (typeof d === 'string' && d.includes('T')) return d.split('T')[0];
      if (typeof d === 'string' && d.length === 10) return d;
      const dt = new Date(d);
      if (isNaN(dt.getTime())) return '';
      return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
    };

    const toDisplayDateStr = (d) => {
      if (!d) return '';
      if (typeof d === 'string' && d.includes('/') && d.length <= 10) return d;
      if (typeof d === 'string' && d.includes('-')) {
        const parts = d.split('T')[0].split('-');
        if (parts.length === 3) return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
      }
      const dt = new Date(d);
      if (isNaN(dt.getTime())) return '';
      return `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}/${dt.getUTCFullYear()}`;
    };

    const oldFechaIso = toUtcDateStr(oldTurn.fecha);
    const targetFechaIso = (fechaStr ? fechaStr.trim() : oldFechaIso);
    const checkFechaStr = targetFechaIso;
    const checkHoraInicio = horaInicio ? horaInicio.trim() : oldTurn.horaInicio;
    const checkHoraFin = horaFin ? horaFin.trim() : oldTurn.horaFin;
    const checkEstado = estado || oldTurn.estado;

    const isDateActuallyChanged = Boolean(fechaStr && targetFechaIso !== oldFechaIso);
    const isStartTimeActuallyChanged = Boolean(horaInicio && checkHoraInicio !== oldTurn.horaInicio);
    const isDateChanged = isDateActuallyChanged;
    const isTimeChanged = isStartTimeActuallyChanged || Boolean(horaFin && checkHoraFin !== oldTurn.horaFin);
    const isStateReactivated = Boolean(estado && estado !== 'CANCELADO' && oldTurn.estado === 'CANCELADO');

    // Past Date/Time Check (only validate if date/time is actually changing and not cancelled)
    if (checkEstado !== 'CANCELADO') {
      if (isDateChanged || isTimeChanged || isStateReactivated) {
        if (isPastDateTime(checkFechaStr, checkHoraInicio)) {
          return NextResponse.json({ error: 'No es posible reprogramar un turno a una fecha o de horario anteriores/pasados.' }, { status: 400 });
        }

        // Fetch work hours configuration
        const startConfig = await prisma.configuracion.findUnique({ where: { key: 'work_start' } });
        const endConfig = await prisma.configuracion.findUnique({ where: { key: 'work_end' } });
        const workStartStr = startConfig?.value || '10:00';
        const workEndStr = endConfig?.value || '22:00';
        
        // For admin operations, allow flexible scheduling (07:00 to 23:00) so exceptional appointments (e.g. at 13:00 hs or 21:30 hs) are not blocked
        const workStartMinutes = Math.min(timeToMinutes(workStartStr), timeToMinutes('07:00'));
        const workEndMinutes = Math.max(timeToMinutes(workEndStr), timeToMinutes('23:00'));
        
        const startMinutes = timeToMinutes(checkHoraInicio);
        const endMinutes = timeToMinutes(checkHoraFin);

        if (startMinutes < workStartMinutes || endMinutes > workEndMinutes) {
          return NextResponse.json({ error: `El horario seleccionado está fuera del rango horario permitido (07:00 hs a 23:00 hs).` }, { status: 400 });
        }
      }
    }

    // Overlap Check (only when date, time, box, operator or reactivation changes)
    const checkBoxId = body.boxId !== undefined ? (body.boxId ? String(body.boxId) : null) : oldTurn.boxId;
    const checkOperadorId = body.operadorId !== undefined ? (body.operadorId ? String(body.operadorId) : null) : oldTurn.operadorId;
    if (checkEstado !== 'CANCELADO' && (isDateChanged || isTimeChanged || isStateReactivated)) {
      const checkOverlap = await hasOverlappingTurno(checkFechaStr, checkHoraInicio, checkHoraFin, id, checkBoxId, checkOperadorId);
      if (checkOverlap) {
        const isBlock = checkOverlap.estado === 'BLOQUEADO';
        return NextResponse.json({
          error: isBlock 
            ? 'El horario seleccionado se encuentra bloqueado administrativamente.' 
            : `El horario seleccionado se solapa con otro turno de ${checkOverlap.cliente?.nombreCompleto || 'otro cliente'}.`
        }, { status: 400 });
      }

      // Check overlap against administrative Bloqueo table
      const targetDateObj = new Date(checkFechaStr + 'T00:00:00');
      const overlappingBlock = await prisma.bloqueo.findFirst({
        where: {
          fecha: targetDateObj,
          OR: [
            { esDiaCompleto: true },
            {
              AND: [
                { horaInicio: { lt: checkHoraFin } },
                { horaFin: { gt: checkHoraInicio } }
              ]
            }
          ]
        }
      });
      if (overlappingBlock) {
        return NextResponse.json({
          error: `El horario seleccionado se encuentra bloqueado administrativamente (${overlappingBlock.motivo || 'Bloqueo'}).`
        }, { status: 400 });
      }
    }

    // Prepare update data
    const updateData = {};
    if (fechaStr) updateData.fecha = new Date(fechaStr + 'T00:00:00');
    if (horaInicio) updateData.horaInicio = horaInicio;
    if (horaFin) updateData.horaFin = horaFin;
    if (estado) updateData.estado = estado;
    if (subEstado !== undefined) {
      updateData.subEstado = subEstado;
    } else if (estado === 'CANCELADO' || estado === 'NO_ASISTIO') {
      updateData.subEstado = null;
    }
    if (body.metodoPago !== undefined) updateData.metodoPago = body.metodoPago;
    if (enviarNotificaciones !== undefined) updateData.enviarNotificaciones = Boolean(enviarNotificaciones);

    // Determine canonical origin date and time for rescheduling tag
    let originFechaIso = oldFechaIso;
    let originFechaDisplay = toDisplayDateStr(oldTurn.fecha);
    let originHoraInicio = oldTurn.horaInicio;

    if (body.fechaOriginal) {
      const origStr = String(body.fechaOriginal).trim();
      if (origStr.includes('-')) {
        const parts = origStr.split('T')[0].split('-');
        if (parts.length === 3) {
          originFechaIso = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
          originFechaDisplay = `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
        }
      } else if (origStr.includes('/')) {
        const parts = origStr.split('/');
        if (parts.length === 3) {
          originFechaIso = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
          originFechaDisplay = `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
        }
      }
    }
    if (body.horaOriginal) {
      originHoraInicio = String(body.horaOriginal).trim();
    }

    // A reschedule ONLY occurs when the destination differs from the origin (date or start time)
    const isDifferentFromOrigin = (targetFechaIso !== originFechaIso || checkHoraInicio !== originHoraInicio);
    const isActualReschedule = isDifferentFromOrigin && (isDateActuallyChanged || isStartTimeActuallyChanged || Boolean(body.isReprogramacion));

    // Helper to strip any erroneous self-referential reschedule tags (where tag date/time matches the destination itself)
    const targetFechaDisplay = toDisplayDateStr(targetFechaIso);
    const stripSelfRefTag = (str) => {
      if (!str) return '';
      const escD = targetFechaDisplay.replace(/\//g, '\\/');
      const escH = checkHoraInicio.replace(/:/g, '\\:');
      const reg = new RegExp(`\\[Turno reprogramado de ${escD} a las ${escH} hs[^\\]]*\\]`, 'gi');
      return str.replace(reg, '').replace(/\s{2,}/g, ' ').trim();
    };

    const currentObsRaw = (observaciones !== undefined ? observaciones : oldTurn.observaciones) || '';
    const currentObs = stripSelfRefTag(currentObsRaw);

    if (isActualReschedule) {
      const tagReprogram = `[Turno reprogramado de ${originFechaDisplay} a las ${originHoraInicio} hs - ${authorLabel}]`;
      if (!currentObs.includes(tagReprogram)) {
        updateData.observaciones = `${currentObs} ${tagReprogram}`.trim();
      } else {
        updateData.observaciones = currentObs;
      }
    } else if (observaciones !== undefined || currentObs !== currentObsRaw) {
      updateData.observaciones = currentObs;
    }

    // Sync client-level operator notes and frequency, or clientObservaciones if explicitly passed
    const clientUpdateData = {};
    if (body.clientObservaciones !== undefined && (body.clientObservaciones.trim() !== '' || body.forceClearObservaciones)) {
      clientUpdateData.observaciones = body.clientObservaciones;
    }

    // Handle Observaciones del Operador (notasGonzalo):
    // Gonzalo's Rule: Changing operator notes on a turno updates THAT turno and all SUBSEQUENT turnos.
    // It must NEVER change PREVIOUS turnos, and MUST NOT cascade if the value did not genuinely change (D-199)!
    if (body.notasGonzalo !== undefined) {
      const newNotas = typeof body.notasGonzalo === 'string' ? body.notasGonzalo.trim() : (body.notasGonzalo ?? '');
      const prevNotas = typeof oldTurn.notasGonzalo === 'string' ? oldTurn.notasGonzalo.trim() : (oldTurn.notasGonzalo ?? '');
      const hasRealNotasChange = newNotas !== prevNotas;

      if (hasRealNotasChange) {
        updateData.notasGonzalo = newNotas;

        if (oldTurn.clienteId) {
          // Fetch all other turnos for this client
          const allClientTurnos = await prisma.turno.findMany({
            where: {
              clienteId: oldTurn.clienteId,
              id: { not: id }
            },
            select: { id: true, fecha: true, horaInicio: true }
          });

          // Determine chronological boundary of oldTurn
          const currentTurnDateIso = (checkFechaStr || toUtcDateStr(oldTurn.fecha));
          const currentTurnStartMin = timeToMinutes(checkHoraInicio || oldTurn.horaInicio);

          // Subsequent turnos: date is strictly after, or same date and time >= current
          const subsequentIds = allClientTurnos.filter(t => {
            const tDateIso = toUtcDateStr(t.fecha);
            if (tDateIso > currentTurnDateIso) return true;
            if (tDateIso === currentTurnDateIso) {
              return timeToMinutes(t.horaInicio) >= currentTurnStartMin;
            }
            return false;
          }).map(t => t.id);

          if (subsequentIds.length > 0) {
            await prisma.turno.updateMany({
              where: { id: { in: subsequentIds } },
              data: { notasGonzalo: newNotas }
            });
          }

          // Also update client baseline so future new appointments start with this note
          clientUpdateData.notasGonzalo = newNotas;
          console.log(`[Turno PUT notasGonzalo] turno=${id} client=${oldTurn.clienteId} by="${authorLabel}" cascaded=${subsequentIds.length}`);
        }
      }
    }

    if (body.frecuencia !== undefined && !isNaN(Number(body.frecuencia))) {
      const newFreq = Number(body.frecuencia);
      const oldFreq = oldTurn.cliente ? (oldTurn.cliente.frecuencia || 4) : 4;
      if (oldFreq !== newFreq) {
        const freqTag = `[Frecuencia de turno cambiada de ${oldFreq} a ${newFreq} semanas]`;
        const currentObs = updateData.observaciones !== undefined ? updateData.observaciones : (oldTurn.observaciones || '');
        if (!currentObs.includes(freqTag)) {
          updateData.observaciones = currentObs ? `${currentObs} ${freqTag}` : freqTag;
        }
      }
      clientUpdateData.frecuencia = newFreq;
    }
    if (!isOperator) {
      if (body.fechaPrimerTurno !== undefined) {
        clientUpdateData.fechaPrimerTurno = body.fechaPrimerTurno ? new Date(body.fechaPrimerTurno) : null;
      }
      if (body.fechaNacimiento !== undefined) {
        clientUpdateData.fechaNacimiento = body.fechaNacimiento ? new Date(body.fechaNacimiento) : null;
      }
      if (body.sesionesPrevias !== undefined && !isNaN(Number(body.sesionesPrevias))) {
        clientUpdateData.sesionesPrevias = Number(body.sesionesPrevias);
      }
    }
    
    if (Object.keys(clientUpdateData).length > 0 && oldTurn.clienteId) {
      await prisma.cliente.update({
        where: { id: oldTurn.clienteId },
        data: clientUpdateData
      });
    }

    if ((body.markClientFinalizado || body.markClientMantenimiento) && oldTurn.clienteId) {
      await prisma.cliente.update({
        where: { id: oldTurn.clienteId },
        data: { estado: 'FINALIZADO' }
      });
      console.log(`Client ${oldTurn.clienteId} marked as FINALIZADO / MANTENIMIENTO.`);
    }

    // Append "Va a avisar" tag to TURNO observaciones (exclusive to this session)
    if (body.markClientVaAAvisar) {
      const currentTurnoObs = updateData.observaciones !== undefined ? updateData.observaciones : (oldTurn.observaciones || '');
      const noticeTag = '[Va a avisar próximo turno]';
      if (!currentTurnoObs.includes(noticeTag)) {
        updateData.observaciones = currentTurnoObs ? `${currentTurnoObs} | ${noticeTag}` : noticeTag;
      }
    }

    // Append deposit preservation / loss tag to TURNO observaciones (exclusive to this session)
    if (estado === 'CANCELADO') {
      const currentTurnoObs = updateData.observaciones !== undefined ? updateData.observaciones : (oldTurn.observaciones || '');
      let depositToPreserve = 0;
      if (Number(oldTurn.valorSeña) > 0) {
        if (body.preserveDeposit) {
          updateData.señaEstado = 'CONSERVADA';
          depositToPreserve = Number(oldTurn.valorSeña);
          const creditTag = `[Cancelado - Seña de ${formatCurrencyArs(oldTurn.valorSeña)} Guardada para siguiente turno - ${authorLabel}]`;
          if (!currentTurnoObs.includes(creditTag)) {
            updateData.observaciones = currentTurnoObs ? `${currentTurnoObs} ${creditTag}`.trim() : creditTag;
          }
        } else {
          updateData.señaEstado = 'PERDIDA';
          const lossTag = `[Cancelado - Pierde seña de ${formatCurrencyArs(oldTurn.valorSeña)} - ${authorLabel}]`;
          if (!currentTurnoObs.includes(lossTag)) {
            updateData.observaciones = currentTurnoObs ? `${currentTurnoObs} ${lossTag}`.trim() : lossTag;
          }
        }
      } else {
        const cancelTag = `[Cancelado - ${authorLabel}]`;
        if (!currentTurnoObs.includes(cancelTag)) {
          updateData.observaciones = currentTurnoObs ? `${currentTurnoObs} ${cancelTag}`.trim() : cancelTag;
        }
      }

      // Al cancelar un turno, el cliente no debe quedar como FINALIZADO para evitar recordatorios de mantenimiento
      if (oldTurn.clienteId) {
        let newSaldo = undefined;
        if (depositToPreserve > 0) {
          try {
            const currentClient = await prisma.cliente.findUnique({
              where: { id: oldTurn.clienteId },
              select: { saldoAFavor: true }
            });
            newSaldo = Math.max(0, Number(currentClient?.saldoAFavor || 0) + depositToPreserve);

            // Buscar turnos activos futuros del cliente para pasar la seña conservada
            // Regla de negocio: si tiene múltiples turnos futuros, pasa al turno más lejano; si tiene uno, pasa a ese.
            const todayStr = new Date().toISOString().split('T')[0];
            const futureAppointments = await prisma.turno.findMany({
              where: {
                clienteId: oldTurn.clienteId,
                id: { not: oldTurn.id },
                estado: { in: ['SEÑADO', 'REPROGRAMADO', 'PENDIENTE_PAGO', 'PENDIENTE_AUTORIZACION'] },
                fecha: { gte: new Date(todayStr + 'T00:00:00.000Z') }
              },
              orderBy: [
                { fecha: 'asc' },
                { horaInicio: 'asc' }
              ]
            });

            if (futureAppointments.length > 0) {
              const farthestTurno = futureAppointments[futureAppointments.length - 1];
              await prisma.turno.update({
                where: { id: farthestTurno.id },
                data: {
                  dineroAFavor: Math.max(0, Number(farthestTurno.dineroAFavor || 0) + depositToPreserve)
                }
              });
              console.log(`[Turno Cancel] Seña conservada de $${depositToPreserve} asignada al turno más lejano ${farthestTurno.id} (${farthestTurno.fecha})`);
            }
          } catch (fetchErr) {
            console.error('Error fetching client saldoAFavor or updating future turno:', fetchErr);
          }
        }

        await prisma.cliente.update({
          where: { id: oldTurn.clienteId },
          data: {
            estado: 'ACTIVO',
            ...(newSaldo !== undefined ? { saldoAFavor: newSaldo } : {})
          }
        }).catch(err => console.error('Error resetting client status / updating saldoAFavor to ACTIVO upon cancellation:', err));
      }
    } else if (estado === 'NO_ASISTIO') {
      // Inasistencia: el cliente pierde la seña abonada para cubrir costos logísticos
      const currentTurnoObs = updateData.observaciones !== undefined ? updateData.observaciones : (oldTurn.observaciones || '');
      if (Number(oldTurn.valorSeña) > 0) {
        updateData.señaEstado = 'PERDIDA';
        const lossTag = `[Ausente - Pierde seña de ${formatCurrencyArs(oldTurn.valorSeña)} - ${authorLabel}]`;
        if (!currentTurnoObs.includes(lossTag)) {
          updateData.observaciones = currentTurnoObs ? `${currentTurnoObs} ${lossTag}`.trim() : lossTag;
        }
      } else {
        const ausenteTag = `[Ausente - ${authorLabel}]`;
        if (!currentTurnoObs.includes(ausenteTag)) {
          updateData.observaciones = currentTurnoObs ? `${currentTurnoObs} ${ausenteTag}`.trim() : ausenteTag;
        }
      }
    } else if (body.señaEstado !== undefined) {
      updateData.señaEstado = body.señaEstado;
    }

    if (body.metodoPago !== undefined) {
      updateData.metodoPago = String(body.metodoPago);
    }
    if (body.montoEfectivo !== undefined) {
      updateData.montoEfectivo = Math.max(0, Number(body.montoEfectivo) || 0);
    }
    if (body.montoTransferencia !== undefined) {
      updateData.montoTransferencia = Math.max(0, Number(body.montoTransferencia) || 0);
    }
    if (body.dineroAFavor !== undefined) {
      const dineroAFavorNum = Math.max(0, Number(body.dineroAFavor) || 0);
      updateData.dineroAFavor = dineroAFavorNum;
      if (oldTurn.clienteId) {
        await prisma.cliente.update({
          where: { id: oldTurn.clienteId },
          data: { saldoAFavor: dineroAFavorNum }
        }).catch(err => console.error('Error updating client saldoAFavor:', err));
      }
    }
    if (body.senasCobradasIds !== undefined) {
      updateData.senasCobradasIds = body.senasCobradasIds ? String(body.senasCobradasIds) : null;
    }

    if (selectedZoneIds !== undefined) {
      let dbZones = [];
      if (selectedZoneIds && selectedZoneIds.length > 0) {
        dbZones = await prisma.zona.findMany({
          where: { id: { in: selectedZoneIds } }
        });
      }
      const parsedZones = dbZones.map(z => ({
        id: z.id,
        nombre: z.nombre,
        precio: z.precioBase,
        duracion: z.duracionMinutos
      }));
      const cleanedOtrosTexto = cleanOtrosTextoForSave(otrosTexto);
      if (hasOtros && cleanedOtrosTexto) {
        parsedZones.push({
          id: 'otros',
          nombre: `Otros: ${cleanedOtrosTexto}`,
          precio: Number(otrosPrecio || 0),
          duracion: 0
        });
      }
      updateData.zonas = JSON.stringify(parsedZones);
    }

    // Persist updated price and deposit amounts if provided
    if (valorTotal !== undefined) updateData.valorTotal = Number(valorTotal);
    if (valorSeña !== undefined) updateData.valorSeña = Number(valorSeña);
    if (bonificacion !== undefined) updateData.bonificacion = Number(bonificacion);
    if (descuentoTipo !== undefined) updateData.descuentoTipo = String(descuentoTipo);
    if (descuentoValor !== undefined) updateData.descuentoValor = Number(descuentoValor);

    // Recalculate remaining balance
    const finalTotal = valorTotal !== undefined ? Number(valorTotal) : oldTurn.valorTotal;
    const finalSeña = valorSeña !== undefined ? Number(valorSeña) : oldTurn.valorSeña;
    updateData.saldoPendiente = Math.max(0, finalTotal - finalSeña);

    // Auto-cálculo de saldo a favor cuando la seña supera el valor total del turno (Regla Agustín Di Nubila)
    // Solo aplica si cambia valor/seña o pasa a REALIZADO, y nunca resucita créditos si ya hay turnos posteriores (D-208).
    const prevTotalNum = Number(oldTurn.valorTotal || 0);
    const prevSeñaNum = Number(oldTurn.valorSeña || 0);
    const pricingChanged = (valorTotal !== undefined && Number(valorTotal) !== prevTotalNum) ||
      (valorSeña !== undefined && Number(valorSeña) !== prevSeñaNum);
    const transitioningToRealizado = (estado === 'REALIZADO' && oldTurn.estado !== 'REALIZADO');
    const señaExcedente = Math.max(0, finalSeña - finalTotal);

    if (
      señaExcedente > 0 &&
      (pricingChanged || transitioningToRealizado) &&
      (body.dineroAFavor === undefined || Number(body.dineroAFavor) === 0)
    ) {
      updateData.dineroAFavor = señaExcedente;
      if (oldTurn.clienteId) {
        try {
          const newerTurnsCount = await prisma.turno.count({
            where: {
              clienteId: oldTurn.clienteId,
              id: { not: oldTurn.id },
              estado: { in: ['REALIZADO', 'SEÑADO', 'REPROGRAMADO', 'PENDIENTE_AUTORIZACION', 'PENDIENTE_PAGO'] },
              fecha: { gt: oldTurn.fecha }
            }
          });
          if (newerTurnsCount === 0) {
            const currentClient = await prisma.cliente.findUnique({
              where: { id: oldTurn.clienteId },
              select: { saldoAFavor: true }
            });
            const currentSaldo = Number(currentClient?.saldoAFavor || 0);
            const newSaldo = Math.max(currentSaldo, señaExcedente);
            await prisma.cliente.update({
              where: { id: oldTurn.clienteId },
              data: { saldoAFavor: newSaldo }
            });
            console.log(`[Turno ${id}] Seña excedente de $${señaExcedente} asignada automáticamente a saldoAFavor del cliente ${oldTurn.clienteId}`);
          } else {
            console.log(`[Turno ${id}] Omitida actualización automática de saldoAFavor porque el cliente ya posee ${newerTurnsCount} turno(s) posteriores.`);
          }
        } catch (sErr) {
          console.error('Error auto-updating client saldoAFavor on excess deposit:', sErr);
        }
      }
    }

    // Recalculate duration if hours are updated
    if (horaInicio || horaFin) {
      const start = horaInicio || oldTurn.horaInicio;
      const end = horaFin || oldTurn.horaFin;
      const startMin = timeToMinutes(start);
      const endMin = timeToMinutes(end);
      updateData.duracionMinutos = Math.max(10, endMin - startMin);
    }


    if (operadorId !== undefined) {
      updateData.operadorId = operadorId ? String(operadorId) : null;
    }
    if (comisionUsuarioId !== undefined) {
      updateData.comisionUsuarioId = comisionUsuarioId ? String(comisionUsuarioId) : null;
    }
    if (comisionPorcentaje !== undefined) {
      updateData.comisionPorcentaje = comisionPorcentaje !== '' && comisionPorcentaje !== null ? Number(comisionPorcentaje) : 0;
    }
    if (body.comisionGestion !== undefined) {
      const candidateGestion = body.comisionGestion ? String(body.comisionGestion) : null;
      if (candidateGestion && oldTurn.clienteId) {
        const [clForElig, turnosForElig] = await Promise.all([
          prisma.cliente.findUnique({
            where: { id: oldTurn.clienteId },
            select: { canalAdquisicion: true, sesionesPrevias: true }
          }),
          prisma.turno.findMany({
            where: { clienteId: oldTurn.clienteId, estado: { not: 'BLOQUEADO' } },
            select: { id: true, fecha: true, horaInicio: true, estado: true, subEstado: true, createdAt: true }
          })
        ]);
        const eligibility = getEligibleComisionGestiones({
          currentTurno: {
            id: oldTurn.id,
            fecha: updateData.fecha || oldTurn.fecha,
            horaInicio: updateData.horaInicio || oldTurn.horaInicio,
            createdAt: oldTurn.createdAt
          },
          cliente: clForElig,
          clientTurnos: turnosForElig
        });
        updateData.comisionGestion = eligibility.options.some(opt => opt.value === candidateGestion)
          ? candidateGestion
          : null;
      } else {
        updateData.comisionGestion = null;
      }
    }
    // Calculate or recalculate comisionMonto
    const effectiveComisionUser = updateData.comisionUsuarioId !== undefined ? updateData.comisionUsuarioId : oldTurn.comisionUsuarioId;
    const effectiveComisionPct = updateData.comisionPorcentaje !== undefined ? updateData.comisionPorcentaje : Number(oldTurn.comisionPorcentaje || 0);
    const effectiveValorTotal = updateData.valorTotal !== undefined ? Number(updateData.valorTotal || 0) : Number(oldTurn.valorTotal || 0);

    if (effectiveComisionUser && effectiveComisionPct > 0) {
      updateData.comisionMonto = Math.round((effectiveValorTotal * effectiveComisionPct) / 100);
    } else {
      updateData.comisionMonto = 0;
      if (!effectiveComisionUser) {
        updateData.comisionPorcentaje = 0;
        updateData.comisionGestion = null;
      }
    }
    if (body.boxId !== undefined) {
      updateData.boxId = body.boxId ? String(body.boxId) : null;
    }

    // Perform database update
    if (body.applySingleTurnDiscountPct !== undefined || body.removeSingleTurnDiscount === true) {
      if (sessionUser.rol !== 'ADMIN') {
        return NextResponse.json({ error: 'Solo el administrador puede aplicar o quitar descuentos individuales.' }, { status: 403 });
      }
      const baseLista = Number(oldTurn.precioLista || 0) > 0
        ? Number(oldTurn.precioLista)
        : (Number(oldTurn.valorTotal || 0) + Number(oldTurn.descuentoIndividualMonto || 0) + Number(oldTurn.promoDescuentoMonto || 0));
      const promoMonto = Math.max(0, Number(oldTurn.promoDescuentoMonto || 0));
      const afterPromo = Math.max(0, baseLista - promoMonto);

      if (body.removeSingleTurnDiscount === true) {
        updateData.precioLista = baseLista;
        updateData.promoDescuentoMonto = promoMonto;
        updateData.descuentoIndividualPorcentaje = 0;
        updateData.descuentoIndividualMonto = 0;
        updateData.valorTotal = afterPromo;
        updateData.saldoPendiente = Math.max(0, afterPromo - Number(oldTurn.valorSeña || 0));
      } else {
        const pct = Math.round(Number(body.applySingleTurnDiscountPct));
        if (Number.isNaN(pct) || pct < 1 || pct > 100) {
          return NextResponse.json({ error: 'El porcentaje de descuento debe estar entre 1% y 100%.' }, { status: 400 });
        }
        const discMonto = Math.round(afterPromo * (pct / 100));
        const newTotal = Math.max(0, afterPromo - discMonto);
        updateData.precioLista = baseLista;
        updateData.promoDescuentoMonto = promoMonto;
        updateData.descuentoIndividualPorcentaje = pct;
        updateData.descuentoIndividualMonto = discMonto;
        updateData.valorTotal = newTotal;
        updateData.saldoPendiente = Math.max(0, newTotal - Number(oldTurn.valorSeña || 0));
      }
    }

    if (body.precioLista !== undefined) updateData.precioLista = Math.max(0, Number(body.precioLista || 0));
    if (body.promoDescuentoMonto !== undefined) updateData.promoDescuentoMonto = Math.max(0, Number(body.promoDescuentoMonto || 0));
    if (body.descuentoIndividualPorcentaje !== undefined) updateData.descuentoIndividualPorcentaje = Math.max(0, Math.min(100, Number(body.descuentoIndividualPorcentaje || 0)));
    if (body.descuentoIndividualMonto !== undefined) updateData.descuentoIndividualMonto = Math.max(0, Number(body.descuentoIndividualMonto || 0));

    const updatedTurno = await prisma.turno.update({
      where: { id },
      data: updateData,
      include: {
        cliente: {
          include: {
            turnos: {
              select: {
                id: true,
                fecha: true,
                horaInicio: true,
                horaFin: true,
                estado: true,
                subEstado: true,
                createdAt: true,
                zonas: true,
                valorTotal: true,
                valorSeña: true,
                saldoPendiente: true,
                senasCobradasIds: true,
                metodoPago: true
              },
              orderBy: { fecha: 'desc' }
            }
          }
        },
        box: {
          select: {
            id: true,
            nombre: true,
            color: true,
            esPrincipal: true,
            horaInicio: true,
            horaFin: true
          }
        },
        operador: {
          select: {
            id: true,
            nombre: true,
            usuario: true,
            rol: true,
            comisionTipo: true,
            comisionValor: true
          }
        },
        comisionUsuario: {
          select: {
            id: true,
            nombre: true,
            usuario: true,
            comisionTurnoPct: true
          }
        }
      }
    });

    // Sync individual discount session quota if estado entered or left REALIZADO / NO_ASISTIO (D-216)
    await syncIndividualDiscountConsumption(prisma, id, updatedTurno.estado);

    let syncedNextTurnosCount = 0;
    let syncedNextTurnosDates = [];

    if (body.metodoPago !== undefined && updatedTurno.estado !== 'BLOQUEADO' && oldTurn.clienteId) {
      const prevMetodo = String(oldTurn.metodoPago || 'TRANSFERENCIA').toUpperCase();
      const newMetodo = String(body.metodoPago || 'TRANSFERENCIA').toUpperCase();
      const prevEf = Number(oldTurn.montoEfectivo || 0);
      const prevTr = Number(oldTurn.montoTransferencia || 0);
      const newEf = updateData.montoEfectivo !== undefined ? Number(updateData.montoEfectivo) : prevEf;
      const newTr = updateData.montoTransferencia !== undefined ? Number(updateData.montoTransferencia) : prevTr;

      const metodoChanged = newMetodo !== prevMetodo;
      const ambosSplitChanged = newMetodo === 'AMBOS' && (newEf !== prevEf || newTr !== prevTr);

      const todayArgIso = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Argentina/Buenos_Aires',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());

      // Regla D-205: Propagar cambio de método de pago al siguiente turno SOLO si el turno editado es de HOY (hora Argentina).
      // Si es un turno viejo (pasado) o futuro, NO tocar ningún otro turno.
      if ((metodoChanged || ambosSplitChanged) && targetFechaIso === todayArgIso) {
        try {
          const currentStartMin = timeToMinutes(updatedTurno.horaInicio || '00:00');
          const activeFutureCandidates = await prisma.turno.findMany({
            where: {
              clienteId: oldTurn.clienteId,
              id: { not: updatedTurno.id },
              estado: { in: ['SEÑADO', 'REPROGRAMADO', 'PENDIENTE_AUTORIZACION', 'PENDIENTE_PAGO'] },
              fecha: { gte: new Date(`${todayArgIso}T00:00:00.000Z`) }
            },
            orderBy: [
              { fecha: 'asc' },
              { horaInicio: 'asc' }
            ],
            select: {
              id: true,
              fecha: true,
              horaInicio: true,
              createdAt: true,
              valorSeña: true,
              metodoPago: true
            }
          });

          const strictlyNextTurnos = activeFutureCandidates.filter(t => {
            const tIso = toUtcDateStr(t.fecha);
            if (tIso > targetFechaIso) return true;
            if (tIso === targetFechaIso) return timeToMinutes(t.horaInicio || '00:00') > currentStartMin;
            return false;
          });

          if (strictlyNextTurnos.length > 0) {
            const startTodayArg = new Date(`${todayArgIso}T00:00:00.000-03:00`);
            const endTodayArg = new Date(`${todayArgIso}T23:59:59.999-03:00`);
            const checkedSenasIds = new Set(
              String(updatedTurno.senasCobradasIds || '')
                .split(',')
                .map(s => s.trim())
                .filter(Boolean)
            );

            // Priorizar los turnos siguientes creados hoy o tildados para cobrar hoy; si no, el siguiente turno inmediato.
            const createdOrCheckedToday = strictlyNextTurnos.filter(t => {
              const cAt = t.createdAt ? new Date(t.createdAt) : null;
              const createdToday = Boolean(cAt && cAt >= startTodayArg && cAt <= endTodayArg);
              return createdToday || checkedSenasIds.has(t.id);
            });

            const targetsToSync = createdOrCheckedToday.length > 0
              ? createdOrCheckedToday
              : [strictlyNextTurnos[0]];

            const syncedIdsSet = new Set(targetsToSync.map(t => t.id));

            if (newMetodo === 'AMBOS') {
              const vTotal = Number(updatedTurno.valorTotal || 0);
              const vSena = Number(updatedTurno.valorSeña || 0);
              const senaExcedente = Math.max(0, vSena - vTotal);
              const dineroAFavorFresco = Math.max(0, Number(updatedTurno.dineroAFavor || 0) - senaExcedente);
              const saldoCobradoHoy = Math.max(0, vTotal - vSena) + dineroAFavorFresco;

              const efUsadoHoy = Math.min(saldoCobradoHoy, newEf > 0 ? newEf : Math.max(0, saldoCobradoHoy - newTr));
              const trUsadoHoy = Math.max(0, saldoCobradoHoy - efUsadoHoy);
              let remEf = Math.max(0, newEf - efUsadoHoy);
              let remTr = Math.max(0, newTr - trUsadoHoy);

              for (const nextT of targetsToSync) {
                const nextSena = Math.max(0, Number(nextT.valorSeña || 0));
                let nextEf = 0;
                let nextTr = 0;
                if (remEf + remTr > 0 && nextSena > 0) {
                  nextEf = Math.min(nextSena, remEf);
                  nextTr = Math.min(Math.max(0, nextSena - nextEf), remTr);
                  remEf = Math.max(0, remEf - nextEf);
                  remTr = Math.max(0, remTr - nextTr);
                }
                await prisma.turno.update({
                  where: { id: nextT.id },
                  data: {
                    metodoPago: 'AMBOS',
                    montoEfectivo: nextEf,
                    montoTransferencia: nextTr
                  }
                });
              }
            } else {
              await prisma.turno.updateMany({
                where: { id: { in: targetsToSync.map(t => t.id) } },
                data: {
                  metodoPago: newMetodo,
                  montoEfectivo: 0,
                  montoTransferencia: 0
                }
              });
            }

            if (Array.isArray(updatedTurno.cliente?.turnos)) {
              updatedTurno.cliente.turnos = updatedTurno.cliente.turnos.map(t =>
                syncedIdsSet.has(t.id) ? { ...t, metodoPago: newMetodo } : t
              );
            }

            syncedNextTurnosCount = targetsToSync.length;
            syncedNextTurnosDates = targetsToSync.map(t => toDisplayDateStr(t.fecha));
            console.log(`[Turno PUT metodoPago sync D-205] turno=${updatedTurno.id} fecha=${targetFechaIso} metodo=${newMetodo} synced=${targetsToSync.map(t => t.id).join(',')}`);
          }
        } catch (syncErr) {
          console.error('[Turno PUT metodoPago sync D-205] Error propagando metodoPago al siguiente turno:', syncErr);
        }
      }
    }

    if (updatedTurno.estado === 'BLOQUEADO') {
      console.log('Skipping all notifications for blocked slots.');
      return NextResponse.json(updatedTurno);
    }

    const clientNotificationsEnabled = updatedTurno.cliente ? updatedTurno.cliente.enviarNotificaciones !== false : true;
    const notificationsEnabled = clientNotificationsEnabled && updatedTurno.enviarNotificaciones !== false;

    // WhatsApp Notification Trigger:
    // If state changes to "SEÑADO" (Approved) and old state was "PENDIENTE_AUTORIZACION"
    if (notificationsEnabled && canSendNotification(updatedTurno.cliente, 'WHATSAPP', 'CONFIRMACION') && estado === 'SEÑADO' && oldTurn.estado === 'PENDIENTE_AUTORIZACION') {
      try {
        // Fetch template from configuration
        const templateConfig = await prisma.configuracion.findUnique({
          where: { key: 'wtsp_confirmation_template' }
        });

        const addressConfig = await prisma.configuracion.findUnique({
          where: { key: 'address' }
        });

        if (templateConfig) {
          const msg = parseTemplate(templateConfig.value, updatedTurno.cliente, updatedTurno, addressConfig?.value || '');

          // Send message
          await sendWhatsAppMessage(updatedTurno.cliente.whatsapp, msg);

          // Log in database
          await prisma.notificacion.create({
            data: {
              clienteId: updatedTurno.clienteId,
              canal: 'WHATSAPP',
              mensaje: msg,
              estado: 'ENVIADO'
            }
          });
          console.log(`WhatsApp confirmation automatically sent to ${updatedTurno.cliente.nombreCompleto}.`);
        }
      } catch (err) {
        console.error('Failed to send automatic WhatsApp confirmation:', err);
        // Do not crash the API request if WhatsApp fails, just log it
        await prisma.notificacion.create({
          data: {
            clienteId: updatedTurno.clienteId,
            canal: 'WHATSAPP',
            mensaje: `Error al enviar confirmación automática: ${err.message}`,
            estado: 'FALLIDO'
          }
        });
      }
    }

    // Email and WhatsApp Notification Trigger for No-Show (NO_ASISTIO):
    // If state changes to "NO_ASISTIO" and old state was not "NO_ASISTIO"
    if (notificationsEnabled && estado === 'NO_ASISTIO' && oldTurn.estado !== 'NO_ASISTIO') {
      // 1. Send Email
      if (canSendNotification(updatedTurno.cliente, 'EMAIL', 'RECORDATORIO') && updatedTurno.cliente.email && !updatedTurno.cliente.email.includes('bloqueo')) {
        try {
          const subjectConfig = await prisma.configuracion.findUnique({ where: { key: 'email_noshow_subject' } });
          const bodyConfig = await prisma.configuracion.findUnique({ where: { key: 'email_noshow_body' } });

          await sendNoShowEmail(
            updatedTurno.cliente.email,
            updatedTurno.cliente.nombreCompleto,
            {
              fecha: updatedTurno.fecha,
              horaInicio: updatedTurno.horaInicio,
              zonas: updatedTurno.zonas,
              valorSeña: updatedTurno.valorSeña,
              valorTotal: updatedTurno.valorTotal
            },
            subjectConfig?.value,
            bodyConfig?.value
          );

          await prisma.notificacion.create({
            data: {
              clienteId: updatedTurno.clienteId,
              turnoId: updatedTurno.id,
              canal: 'EMAIL',
              mensaje: `Lamentamos informarte que, según nuestras políticas de cancelación y de reserva vigentes, la seña abonada de $${Number(updatedTurno.valorSeña || 0).toLocaleString('es-AR')} se retiene para cubrir los costos logísticos y operativos de la sesión reservada del ${formatDate(updatedTurno.fecha)} a las ${updatedTurno.horaInicio} hs que no pudimos utilizar.\n\nSi deseas programar una nueva sesión de depilación láser, puedes hacerlo en cualquier momento a través de nuestro portal web ingresando con tu usuario habitual o reservando un nuevo turno.`,
              estado: 'ENVIADO'
            }
          });
          console.log(`Email no-show notification automatically sent to ${updatedTurno.cliente.nombreCompleto}.`);
        } catch (err) {
          console.error('Failed to send automatic no-show email:', err);
          await prisma.notificacion.create({
            data: {
              clienteId: updatedTurno.clienteId,
              turnoId: updatedTurno.id,
              canal: 'EMAIL',
              mensaje: `Error al enviar correo por inasistencia: ${err.message}`,
              estado: 'FALLIDO'
            }
          });
        }
      }

      // 2. Send WhatsApp No-Show Alert
      if (canSendNotification(updatedTurno.cliente, 'WHATSAPP', 'RECORDATORIO')) {
        try {
          const templateConfig = await prisma.configuracion.findUnique({
            where: { key: 'wtsp_noshow_template' }
          });
          const templateVal = templateConfig?.value || "¡Hola [Nombre]! Lamentamos que no hayas asistido a tu turno del día [FechaTurno] a las [Horario]. Según nuestras políticas, la seña de [Seña] no es reembolsable para cubrir los costos del horario reservado. Si querés agendar un nuevo turno, podés hacerlo desde nuestra web.";
          
          const addressConfig = await prisma.configuracion.findUnique({ where: { key: 'address' } });
          const msg = parseTemplate(templateVal, updatedTurno.cliente, updatedTurno, addressConfig?.value || '');

          await sendWhatsAppMessage(updatedTurno.cliente.whatsapp, msg);

          await prisma.notificacion.create({
            data: {
              clienteId: updatedTurno.clienteId,
              turnoId: updatedTurno.id,
              canal: 'WHATSAPP',
              mensaje: msg,
              estado: 'ENVIADO'
            }
          });
          console.log(`WhatsApp no-show notification automatically sent to ${updatedTurno.cliente.nombreCompleto}.`);
        } catch (wppNoShowErr) {
          console.error('Failed to send WhatsApp no-show notification:', wppNoShowErr);
          await prisma.notificacion.create({
            data: {
              clienteId: updatedTurno.clienteId,
              turnoId: updatedTurno.id,
              canal: 'WHATSAPP',
              mensaje: `Error al enviar WhatsApp por inasistencia: ${wppNoShowErr.message}`,
              estado: 'FALLIDO'
            }
          });
        }
      }
    }

    // Email and WhatsApp Notification Trigger for Cancellation:
    // If state changes to "CANCELADO" and old state was not "CANCELADO"
    if (notificationsEnabled && estado === 'CANCELADO' && oldTurn.estado !== 'CANCELADO') {
      // Deposit is lost if admin explicitly set preserveDeposit to false, or if cancelled within 72h on web
      let withLossOfDeposit = false;
      if (typeof body.preserveDeposit === 'boolean') {
        withLossOfDeposit = !body.preserveDeposit;
      } else {
        withLossOfDeposit = diffHours < 72;
      }

      try {
        if (canSendNotification(updatedTurno.cliente, 'EMAIL', 'CANCELACION') && updatedTurno.cliente.email && !updatedTurno.cliente.email.includes('bloqueo')) {
          await sendCancellationEmail(
            updatedTurno.cliente.email,
            updatedTurno.cliente.nombreCompleto,
            {
              fecha: updatedTurno.fecha,
              horaInicio: updatedTurno.horaInicio,
              zonas: updatedTurno.zonas,
              valorSeña: updatedTurno.valorSeña
            },
            withLossOfDeposit
          );

          // Log in database
          const señaFormateada = formatCurrencyArs(updatedTurno.valorSeña);
          await prisma.notificacion.create({
            data: {
              clienteId: updatedTurno.clienteId,
              turnoId: updatedTurno.id,
              canal: 'EMAIL',
              mensaje: withLossOfDeposit
                ? `Te informamos que tu turno para depilación láser del ${formatDate(updatedTurno.fecha)} a las ${updatedTurno.horaInicio} hs ha sido cancelado.${Number(updatedTurno.valorSeña) > 0 ? `\n\nTené en cuenta que, de acuerdo a nuestras políticas de reserva y cancelación, la seña abonada de ${señaFormateada} se pierde y no es reembolsable.` : ''}\n\nSi deseas agendar una nueva cita, podés hacerlo ingresando a nuestro sitio web.`
                : `Te informamos que tu turno para depilación láser del ${formatDate(updatedTurno.fecha)} a las ${updatedTurno.horaInicio} hs ha sido cancelado.${Number(updatedTurno.valorSeña) > 0 ? `\n\nTu seña abonada de ${señaFormateada} queda registrada a tu favor para tu próxima sesión.` : ''}\n\nSi deseas agendar una nueva cita, podés hacerlo ingresando a nuestro sitio web.`,
              estado: 'ENVIADO'
            }
          });
          console.log(`Email cancellation notification automatically sent to ${updatedTurno.cliente.nombreCompleto}.`);
        }
      } catch (err) {
        console.error('Failed to send automatic cancellation email:', err);
        // Log failure in database
        if (updatedTurno.cliente.email && !updatedTurno.cliente.email.includes('bloqueo')) {
          await prisma.notificacion.create({
            data: {
              clienteId: updatedTurno.clienteId,
              turnoId: updatedTurno.id,
              canal: 'EMAIL',
              mensaje: `Error al enviar correo de cancelación: ${err.message}`,
              estado: 'FALLIDO'
            }
          });
        }
      }

      // WhatsApp Cancellation Trigger
      if (canSendNotification(updatedTurno.cliente, 'WHATSAPP', 'CANCELACION')) {
        try {
          const wppCancelConfig = await prisma.configuracion.findUnique({
            where: { key: 'wtsp_cancellation_template' }
          });
          const addressConfig = await prisma.configuracion.findUnique({
            where: { key: 'address' }
          });

          const señaNumWpp = Number(updatedTurno.valorSeña || 0);
          const señaFormattedWpp = formatCurrencyArs(señaNumWpp);
          const defaultCancelTpl = "¡Hola [Nombre]! Te informamos que tu turno para el día [Día] [FechaTurno] a las [Horario] fue cancelado.\n\nPara agendar un nuevo turno, podés consultar todos los días y horarios disponibles directamente desde nuestro link de autogestión:\nhttps://agenda.depilacionparahombres.com";
          let templateVal = wppCancelConfig?.value || defaultCancelTpl;
          if (body.preserveDeposit && señaNumWpp > 0) {
            templateVal = `¡Hola [Nombre]! Te informamos que tu turno para el día [FechaTurno] a las [Horario] fue cancelado. Tu seña de ${señaFormattedWpp} queda registrada A TU FAVOR para tu próxima sesión. Comunicate con nosotros cuando desees coordinar tu nueva cita. ¡Saludos!`;
          } else if (withLossOfDeposit && señaNumWpp > 0 && !/seña|reten|pierd|reembols/i.test(templateVal)) {
            const lossParagraph = `Tené en cuenta que, de acuerdo a nuestras políticas de reserva y cancelación, la seña abonada de ${señaFormattedWpp} se pierde y no es reembolsable.`;
            const ctaMatch = templateVal.match(/\n\s*(Para agendar|Si dese[aá]s|Pod[eé]s|https?:\/\/)/i);
            if (ctaMatch && ctaMatch.index !== undefined) {
              templateVal = `${templateVal.slice(0, ctaMatch.index).trimEnd()}\n\n${lossParagraph}\n\n${templateVal.slice(ctaMatch.index).trimStart()}`;
            } else {
              templateVal = `${templateVal.trimEnd()}\n\n${lossParagraph}`;
            }
          }
          const wppMsg = parseWppTemplate(templateVal, updatedTurno.cliente, updatedTurno, addressConfig?.value);
          
          if (updatedTurno.cliente.whatsapp && !updatedTurno.cliente.whatsapp.includes('bloqueo')) {
            await sendWhatsAppMessage(updatedTurno.cliente.whatsapp, wppMsg);
            
            await prisma.notificacion.create({
              data: {
                clienteId: updatedTurno.clienteId,
                turnoId: updatedTurno.id,
                canal: 'WHATSAPP',
                mensaje: wppMsg,
                estado: 'ENVIADO'
              }
            });
            console.log(`WhatsApp cancellation notification automatically sent to ${updatedTurno.cliente.nombreCompleto}.`);
          }
        } catch (wppErr) {
          console.error('Failed to send WhatsApp cancellation notification:', wppErr);
          await prisma.notificacion.create({
            data: {
              clienteId: updatedTurno.clienteId,
              turnoId: updatedTurno.id,
              canal: 'WHATSAPP',
              mensaje: `Error al enviar WhatsApp de cancelación: ${wppErr.message}`,
              estado: 'FALLIDO'
            }
          });
        }
      }
    }

    // Email and WhatsApp Notification Trigger for Rescheduling:
    // Only send notification when Fecha (Day) OR HoraInicio (Start Time) changes, or explicit status REPROGRAMADO.
    // Modifying only horaFin (duration), zones, prices, or observations will NOT send notifications.
    if (updatedTurno.estado !== 'CANCELADO' && updatedTurno.estado !== 'BLOQUEADO') {
      const isDateChanged = toUtcDateStr(updatedTurno.fecha) !== toUtcDateStr(oldTurn.fecha);
      const isStartTimeChanged = updatedTurno.horaInicio !== oldTurn.horaInicio;
      const isStateReprogrammed = updatedTurno.estado === 'REPROGRAMADO' && oldTurn.estado !== 'REPROGRAMADO';

      if (notificationsEnabled && (isDateChanged || isStartTimeChanged || isStateReprogrammed)) {
        try {
          const subjectConfig = await prisma.configuracion.findUnique({
            where: { key: 'email_reprogram_subject' }
          });
          const bodyConfig = await prisma.configuracion.findUnique({
            where: { key: 'email_reprogram_body' }
          });

          if (canSendNotification(updatedTurno.cliente, 'EMAIL', 'REPROGRAMACION') && updatedTurno.cliente.email && !updatedTurno.cliente.email.includes('bloqueo')) {
            await sendRescheduleEmail(
              updatedTurno.cliente.email,
              updatedTurno.cliente.nombreCompleto,
              {
                fecha: updatedTurno.fecha,
                horaInicio: updatedTurno.horaInicio,
                zonas: updatedTurno.zonas,
                valorSeña: updatedTurno.valorSeña,
                valorTotal: updatedTurno.valorTotal
              },
              subjectConfig?.value,
              bodyConfig?.value
            );

            await prisma.notificacion.create({
              data: {
                clienteId: updatedTurno.clienteId,
                turnoId: updatedTurno.id,
                canal: 'EMAIL',
                mensaje: `Te informamos que tu turno para depilación láser ha sido reprogramado con éxito.\n\nA continuación te detallamos los nuevos datos de tu turno:\n\n- Fecha: ${formatDate(updatedTurno.fecha)}\n- Horario: ${updatedTurno.horaInicio} hs\n\nDirección: Paraná 597, Piso 8, Depto 48 (Tribunales, CABA)\n\nRecordá que tenés que venir afeitado al ras. Si tenés alguna duda, comunicate con nosotros.\n\n¡Te esperamos!`,
                estado: 'ENVIADO'
              }
            });
            console.log(`Email rescheduling notification automatically sent to ${updatedTurno.cliente.nombreCompleto}.`);
          }
        } catch (rescheduleMailErr) {
          console.error('Failed to send rescheduling email:', rescheduleMailErr);
          if (updatedTurno.cliente.email && !updatedTurno.cliente.email.includes('bloqueo')) {
            await prisma.notificacion.create({
              data: {
                clienteId: updatedTurno.clienteId,
                turnoId: updatedTurno.id,
                canal: 'EMAIL',
                mensaje: `Error al enviar correo de reprogramación: ${rescheduleMailErr.message}`,
                estado: 'FALLIDO'
              }
            });
          }
        }

        // WhatsApp Reschedule Trigger
        if (canSendNotification(updatedTurno.cliente, 'WHATSAPP', 'REPROGRAMACION')) {
          try {
            const wppRescheduleConfig = await prisma.configuracion.findUnique({
              where: { key: 'wtsp_reschedule_template' }
            });
            const addressConfig = await prisma.configuracion.findUnique({
              where: { key: 'address' }
            });
            const templateVal = wppRescheduleConfig?.value || "¡Hola [Nombre]! Tu turno fue reprogramado con éxito para el día [FechaTurno] a las [Horario] para [Zonas]. Recordá venir afeitado al ras. ¡Te esperamos!";
            const wppMsg = parseWppTemplate(templateVal, updatedTurno.cliente, updatedTurno, addressConfig?.value);
            
            if (updatedTurno.cliente.whatsapp && !updatedTurno.cliente.whatsapp.includes('bloqueo')) {
              await sendWhatsAppMessage(updatedTurno.cliente.whatsapp, wppMsg);
              
              await prisma.notificacion.create({
                data: {
                  clienteId: updatedTurno.clienteId,
                  turnoId: updatedTurno.id,
                  canal: 'WHATSAPP',
                  mensaje: wppMsg,
                  estado: 'ENVIADO'
                }
              });
              console.log(`WhatsApp rescheduling notification automatically sent to ${updatedTurno.cliente.nombreCompleto}.`);
            }
          } catch (wppErr) {
            console.error('Failed to send WhatsApp rescheduling notification:', wppErr);
            await prisma.notificacion.create({
              data: {
                clienteId: updatedTurno.clienteId,
                turnoId: updatedTurno.id,
                canal: 'WHATSAPP',
                mensaje: `Error al enviar WhatsApp de reprogramación: ${wppErr.message}`,
                estado: 'FALLIDO'
              }
            });
          }
        }
      }
    }

    const response = NextResponse.json({
      ...updatedTurno,
      syncedNextTurnosCount,
      syncedNextTurnosDates
    });
    const isHttps = request.headers.get('x-forwarded-proto') === 'https' || request.url.startsWith('https:');
    setSessionCookie(response, sessionCookie.value, isHttps);
    return response;
  } catch (error) {
    console.error('Error updating appointment:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

// DELETE: Cancel/Remove appointment
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');
    const sessionUser = sessionCookie ? verifySessionToken(sessionCookie.value) : null;
    if (!sessionCookie || !sessionUser) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    const isOperator = sessionUser.rol === 'OPERADOR';

    await prisma.turno.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting appointment:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
