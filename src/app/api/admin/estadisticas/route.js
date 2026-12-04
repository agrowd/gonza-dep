import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionToken } from '@/lib/auth.js';
import prisma from '@/lib/db.js';
import { parseZonasOtrosLista } from '@/lib/zonasOtros.js';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function normalizeZoneKey(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(\s*bonificad[oa]\s*\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function parseAllowedWorkDays(rawDays) {
  const raw = String(rawDays || '1,2,3,4,5');
  const parsed = raw
    .split(',')
    .map(d => parseInt(d.trim(), 10))
    .filter(d => !isNaN(d) && d >= 0 && d <= 7);
  const uniqueIso = [...new Set(parsed.map(d => (d === 0 ? 7 : d)))].sort((a, b) => a - b);
  const finalIso = uniqueIso.length > 0 ? uniqueIso : [1, 2, 3, 4, 5];
  const jsDaysSet = new Set(finalIso.map(d => (d === 7 ? 0 : d)));
  const key = finalIso.join(',');
  let label = 'Lunes a Viernes';
  if (key === '1,2,3,4,5') label = 'Lunes a Viernes';
  else if (key === '1,2,3,4,5,6') label = 'Lunes a Sábado';
  else if (key === '1,2,3,4,5,6,7') label = 'Lunes a Domingo';
  else {
    const names = { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie', 6: 'Sáb', 7: 'Dom' };
    label = finalIso.map(d => names[d]).filter(Boolean).join(', ');
  }
  return { jsDaysSet, label };
}

function parseTurnoZonas(zonasRaw) {
  if (!zonasRaw) return [];
  if (Array.isArray(zonasRaw)) return zonasRaw;
  if (typeof zonasRaw !== 'string') return [];
  const trimmed = zonasRaw.trim();
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      // fallback
    }
  }
  return trimmed.split(',').map(s => ({ nombre: s.trim() })).filter(z => z.nombre);
}

function getZonasLabel(zonasRaw) {
  const list = parseTurnoZonas(zonasRaw);
  return list.map(z => typeof z === 'string' ? z : (z.nombre || z.name || '')).filter(Boolean).join(' / ') || 'Sin zonas especificadas';
}

function mapOrigenCategoria(canalRaw) {
  const c = (canalRaw || 'ORGANICO').toUpperCase();
  if (['PUBLICIDAD', 'PUBLICIDAD_IG', 'PUBLICIDAD_FB', 'GOOGLE'].includes(c)) return 'Publicidad';
  if (['REDES', 'INSTAGRAM', 'FACEBOOK', 'TIKTOK', 'REDES_SOCIALES'].includes(c)) return 'Redes sociales';
  return 'Orgánico';
}

function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const parts = String(timeStr).split(':');
  return (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
}

function mergeIntervals(intervals) {
  if (!intervals || intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    const last = merged[merged.length - 1];
    if (current[0] <= last[1]) {
      last[1] = Math.max(last[1], current[1]);
    } else {
      merged.push(current);
    }
  }
  return merged;
}

function formatTurnoItem(t, extra = {}) {
  const valorTotal = Number(t.valorTotal || 0);
  const valorSeña = Number(t.valorSeña || 0);
  const saldoDelTurno = Math.max(0, valorTotal - valorSeña);
  const metodoPagoRaw = t.metodoPago || 'TRANSFERENCIA';
  const mEf = Number(t.montoEfectivo || 0);
  const mTr = Number(t.montoTransferencia || 0);
  const metodoPagoLabel = metodoPagoRaw === 'AMBOS'
    ? `Ambos (Ef: $${mEf.toLocaleString('es-AR')} + Tr: $${mTr.toLocaleString('es-AR')})`
    : (metodoPagoRaw === 'EFECTIVO' ? 'Efectivo' : 'Transferencia');
  const canalAdquisicion = t.cliente?.canalAdquisicion || 'ORGANICO';
  const origenCategoria = mapOrigenCategoria(canalAdquisicion);
  const operadorNombre = t.operador?.nombre || 'Gonzalo';

  // Campos para Informe de Cancelaciones y Seguimiento (Modelo B)
  const esSeguimiento = Boolean(extra.esSeguimiento);
  const tipoValor = esSeguimiento ? 'Última sesión' : 'Turno no realizado';

  let ultimoEstadoLabel = t.estado || '';
  if (extra.ultimoEstadoLabel) {
    ultimoEstadoLabel = extra.ultimoEstadoLabel;
  } else if (t.estado === 'CANCELADO') {
    ultimoEstadoLabel = 'Cancelado';
  } else if (t.estado === 'NO_ASISTIO') {
    ultimoEstadoLabel = 'Ausente';
  } else if (t.subEstado === 'VA_A_AVISAR') {
    ultimoEstadoLabel = 'Va a avisar';
  } else if (t.subEstado === 'MANTENIMIENTO') {
    ultimoEstadoLabel = 'Mantenimiento';
  } else if (t.subEstado === 'FINALIZADO') {
    ultimoEstadoLabel = 'Finalizó';
  } else if (t.estado === 'REALIZADO') {
    ultimoEstadoLabel = 'Realizado';
  }

  let estadoTurnoLabel = 'Realizado';
  if (extra.subtipoGanancia) {
    if (extra.subtipoGanancia.includes('siguiente') && !extra.subtipoGanancia.includes('sin siguiente')) {
      estadoTurnoLabel = 'Turno siguiente';
    } else if (extra.subtipoGanancia.includes('sin siguiente')) {
      estadoTurnoLabel = 'Realizado (Sin sig. turno)';
    } else if (extra.subtipoGanancia.includes('nuevo')) {
      estadoTurnoLabel = 'Turno nuevo (Señado)';
    }
  } else if (t.subEstado === 'SIGUIENTE_TURNO') {
    estadoTurnoLabel = 'Turno siguiente';
  } else if (t.subEstado === 'VA_A_AVISAR') {
    estadoTurnoLabel = 'Va a avisar';
  } else if (t.subEstado === 'MANTENIMIENTO') {
    estadoTurnoLabel = 'Mantenimiento';
  } else if (t.subEstado === 'FINALIZADO') {
    estadoTurnoLabel = 'Finalizó';
  } else if (t.estado === 'SEÑADO') {
    estadoTurnoLabel = 'Señado';
  } else if (t.estado === 'REPROGRAMADO') {
    estadoTurnoLabel = 'Reprogramado';
  } else if (t.estado === 'PENDIENTE_AUTORIZACION') {
    estadoTurnoLabel = 'Pendiente aut.';
  } else if (t.estado === 'CANCELADO') {
    estadoTurnoLabel = 'Cancelado';
  } else if (t.estado === 'NO_ASISTIO') {
    estadoTurnoLabel = 'Ausente';
  } else if (t.estado === 'REALIZADO') {
    if (extra.hasFutureTurno) {
      estadoTurnoLabel = 'Turno siguiente';
    } else {
      estadoTurnoLabel = 'Realizado';
    }
  }

  let señaDelTurnoReporte = valorSeña;
  let señaRetenida = 0;
  let oportunidadNoConcretada = valorTotal;

  if (esSeguimiento) {
    // En seguimiento se muestra la seña que tuvo ese turno, seña retenida es 0,
    // y se toma el valor completo de la última sesión sin descontar su seña (como en captura 7.png)
    señaDelTurnoReporte = valorSeña;
    señaRetenida = 0;
    oportunidadNoConcretada = valorTotal;
  } else if (t.estado === 'CANCELADO' || t.estado === 'NO_ASISTIO') {
    // Si la seña quedó guardada (CONSERVADA), seña retenida es 0 y la pérdida es el valor total
    // Si la seña se perdió (retenida por el centro), se resta del valor del turno
    if (t.señaEstado === 'CONSERVADA') {
      señaRetenida = 0;
    } else {
      señaRetenida = valorSeña;
    }
    oportunidadNoConcretada = Math.max(0, valorTotal - señaRetenida);
  }

  return {
    id: extra.customId || t.id,
    turnoOriginalId: t.id,
    clienteId: t.clienteId,
    clienteNombre: t.cliente?.nombreCompleto || 'Sin nombre',
    clienteWhatsapp: t.cliente?.whatsapp || '',
    clienteEmail: t.cliente?.email || '',
    canalAdquisicion,
    origenCategoria,
    metodoPago: metodoPagoRaw,
    metodoPagoLabel,
    montoEfectivo: mEf,
    montoTransferencia: mTr,
    dineroAFavor: Number(t.dineroAFavor || 0),
    operadorId: t.operadorId || null,
    operadorNombre,
    fecha: typeof t.fecha === 'string' ? t.fecha.split('T')[0] : t.fecha.toISOString().split('T')[0],
    horaInicio: t.horaInicio,
    horaFin: t.horaFin,
    duracionMinutos: t.duracionMinutos,
    zonasTexto: getZonasLabel(t.zonas),
    zonas: parseTurnoZonas(t.zonas),
    valorTotal: extra.overrideValorTotal !== undefined ? extra.overrideValorTotal : valorTotal,
    valorSeña: extra.overrideValorSeña !== undefined ? extra.overrideValorSeña : valorSeña,
    saldoPendiente: extra.overrideSaldo !== undefined ? extra.overrideSaldo : saldoDelTurno,
    ingresoCobradoPeriodo: extra.ingresoCobradoPeriodo !== undefined ? Number(extra.ingresoCobradoPeriodo) : (extra.overrideValorTotal !== undefined ? Number(extra.overrideValorTotal) : valorTotal),
    señaCobradaPeriodo: extra.señaCobradaPeriodo !== undefined ? Number(extra.señaCobradaPeriodo) : 0,
    saldoCobradoPeriodo: extra.saldoCobradoPeriodo !== undefined ? Number(extra.saldoCobradoPeriodo) : 0,
    estado: t.estado,
    subEstado: t.subEstado || null,
    señaEstado: t.señaEstado || null,
    hasFutureTurno: extra.hasFutureTurno !== undefined ? !!extra.hasFutureTurno : false,
    ultimoEstadoLabel,
    estadoTurnoLabel,
    tipoValor,
    señaDelTurnoReporte,
    señaRetenida,
    oportunidadNoConcretada,
    subtipoGanancia: extra.subtipoGanancia || null,
    notasGonzalo: t.notasGonzalo || t.cliente?.notasGonzalo || '',
    observaciones: t.observaciones || '',
    comisionUsuarioId: t.comisionUsuarioId || null,
    comisionUsuarioNombre: t.comisionUsuario?.nombre || null,
    comisionPorcentaje: Number(t.comisionPorcentaje || 0),
    comisionMonto: Number(t.comisionMonto || 0),
    comisionGestion: t.comisionGestion || null,
    comisionGestionLabel: t.comisionGestion === 'RECUPERADO' ? 'Recuperado' : (t.comisionGestion === 'ALTA_POR_REDES' ? 'Alta por Redes' : null)
  };
}

export async function GET(request) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');
    if (!sessionCookie || !verifySessionToken(sessionCookie.value)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    // Argentina local date (UTC-3)
    const now = new Date();
    const todayStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(now);
    const currentHourMin = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Argentina/Buenos_Aires',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(now);

    const [currentYear, currentMonth] = todayStr.split('-').map(Number);

    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const monthParam = searchParams.get('month');
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');

    let startPeriodStr, endPeriodStr;
    let year, month;

    if (startParam && endParam) {
      startPeriodStr = startParam;
      endPeriodStr = endParam;
      const parts = startParam.split('-').map(Number);
      year = parts[0];
      month = parts[1];
    } else {
      year = yearParam ? parseInt(yearParam, 10) : currentYear;
      month = monthParam ? parseInt(monthParam, 10) : currentMonth;
      const monthStr = String(month).padStart(2, '0');
      const lastDayOfMonth = new Date(year, month, 0).getDate();
      const lastDayStr = String(lastDayOfMonth).padStart(2, '0');
      startPeriodStr = `${year}-${monthStr}-01`;
      endPeriodStr = `${year}-${monthStr}-${lastDayStr}`;
    }

    // 1. Rango para 'fecha' (almacenado como fecha normalizada a las 00:00:00.000Z en PostgreSQL)
    const startFechaPeriodo = new Date(`${startPeriodStr}T00:00:00.000Z`);
    const endFechaPeriodo = new Date(`${endPeriodStr}T23:59:59.999Z`);

    // 2. Rango para 'createdAt' (timestamps reales UTC en zona horaria Argentina UTC-3)
    // El día en Argentina arranca a las 00:00:00-03:00 (03:00:00Z) y cierra a las 23:59:59.999-03:00 (02:59:59.999Z del día siguiente)
    // Esto evita que turnos agendados o realizados después de las 21:00 hs (00:00 UTC) se salten al día siguiente
    const startCreatedPeriodo = new Date(`${startPeriodStr}T00:00:00.000-03:00`);
    const endCreatedPeriodo = new Date(`${endPeriodStr}T23:59:59.999-03:00`);

    // Rangos para 'Hoy' (Argentina)
    const startFechaToday = new Date(`${todayStr}T00:00:00.000Z`);
    const endFechaToday = new Date(`${todayStr}T23:59:59.999Z`);
    const startCreatedToday = new Date(`${todayStr}T00:00:00.000-03:00`);
    const endCreatedToday = new Date(`${todayStr}T23:59:59.999-03:00`);

    // Rangos para 'Esta Semana' (Lunes a Domingo en Argentina)
    const [y, m, d] = todayStr.split('-').map(Number);
    const todayDateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const dayOfWeek = todayDateObj.getUTCDay();
    const diffToMonday = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
    const mondayObj = new Date(todayDateObj);
    mondayObj.setUTCDate(todayDateObj.getUTCDate() + diffToMonday);
    const mondayStr = mondayObj.toISOString().split('T')[0];
    const sundayObj = new Date(mondayObj);
    sundayObj.setUTCDate(mondayObj.getUTCDate() + 6);
    const sundayStr = sundayObj.toISOString().split('T')[0];

    const startFechaSemana = new Date(`${mondayStr}T00:00:00.000Z`);
    const endFechaSemana = new Date(`${sundayStr}T23:59:59.999Z`);
    const startCreatedSemana = new Date(`${mondayStr}T00:00:00.000-03:00`);
    const endCreatedSemana = new Date(`${sundayStr}T23:59:59.999-03:00`);

    // Parallel DB Queries
    const [
      turnosPeriodo,
      turnosCreatedPeriodo,
      turnosHoyFecha,
      turnosHoyCreated,
      turnosSemanaFecha,
      turnosSemanaCreated,
      allClients,
      zonasCatalog,
      serviciosList,
      configRows,
      bloqueosPeriodo
    ] = await Promise.all([
      prisma.turno.findMany({
        where: { fecha: { gte: startFechaPeriodo, lte: endFechaPeriodo } },
        include: { cliente: true, operador: true, comisionUsuario: true },
        orderBy: [{ fecha: 'asc' }, { horaInicio: 'asc' }]
      }),
      prisma.turno.findMany({
        where: { createdAt: { gte: startCreatedPeriodo, lte: endCreatedPeriodo } },
        include: { cliente: true, operador: true, comisionUsuario: true },
        orderBy: [{ createdAt: 'asc' }]
      }),
      prisma.turno.findMany({
        where: { fecha: { gte: startFechaToday, lte: endFechaToday } },
        include: { cliente: true, operador: true, comisionUsuario: true }
      }),
      prisma.turno.findMany({
        where: { createdAt: { gte: startCreatedToday, lte: endCreatedToday } },
        include: { cliente: true, operador: true, comisionUsuario: true }
      }),
      prisma.turno.findMany({
        where: { fecha: { gte: startFechaSemana, lte: endFechaSemana } },
        include: { cliente: true, operador: true, comisionUsuario: true }
      }),
      prisma.turno.findMany({
        where: { createdAt: { gte: startCreatedSemana, lte: endCreatedSemana } },
        include: { cliente: true, operador: true, comisionUsuario: true }
      }),
      prisma.cliente.findMany({
        include: {
          turnos: {
            include: { operador: true },
            orderBy: [{ fecha: 'desc' }, { horaInicio: 'desc' }]
          }
        }
      }),
      prisma.zona.findMany({
        include: { servicio: true },
        orderBy: { nombre: 'asc' }
      }),
      prisma.servicio.findMany({
        orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }]
      }),
      prisma.configuracion.findMany({
        where: {
          key: {
            in: ['alta_turno_work_start', 'alta_turno_work_end', 'alta_turno_work_days', 'zonas_otros_lista']
          }
        }
      }),
      prisma.bloqueo.findMany({
        where: {
          OR: [
            { tipo: 'FIJO' },
            { fecha: { gte: startFechaPeriodo, lte: endFechaPeriodo } },
            { fechaMovida: { gte: startFechaPeriodo, lte: endFechaPeriodo } }
          ]
        }
      })
    ]);

    const cfgMap = {};
    (configRows || []).forEach(c => { cfgMap[c.key] = c.value; });
    const altaWorkStartStr = cfgMap.alta_turno_work_start || '15:00';
    const altaWorkEndStr = cfgMap.alta_turno_work_end || '22:00';
    const altaWorkStartMin = timeToMinutes(altaWorkStartStr) || 900;
    const altaWorkEndMin = timeToMinutes(altaWorkEndStr) || 1320;
    const dailyCapacityMin = Math.max(60, altaWorkEndMin - altaWorkStartMin);
    const { jsDaysSet: altaWorkDaysSet, label: altaWorkDaysLabel } = parseAllowedWorkDays(cfgMap.alta_turno_work_days);

    // ==========================================
    // REVENUE & CASHFLOW ACCOUNTING (GONZALO RULE)
    // Señas se computan en fecha de creación (createdAt)
    // Saldos de turnos se computan en fecha de sesión (fecha)
    // ==========================================

    // Helper: calculate session balance collected (valorTotal - valorSeña) + dineroAFavor fresco (excluyendo seña excedente)
    const isCompletedSession = (t) => {
      if (!t || t.estado === 'CANCELADO' || t.estado === 'NO_ASISTIO' || t.estado === 'BLOQUEADO') {
        return false;
      }
      return t.estado === 'REALIZADO';
    };

    // Helper sincronizado con senas-dia/route.js (D-157 / D-182 / D-191):
    // Excluir señas provenientes de saldo a favor o seña guardada/conservada de un turno previo (no ingresó dinero nuevo a caja)
    const isFreshSenaCash = (t) => {
      if (!t || Number(t.valorSeña || 0) <= 0) return false;
      if (t.estado === 'BLOQUEADO') return false;
      if (t.estado === 'CANCELADO' && t.señaEstado !== 'PERDIDA') return false;
      if (t.señaEstado === 'SALDO_A_FAVOR' || t.señaEstado === 'CONSERVADA') return false;
      if (t.estado !== 'REALIZADO' && Number(t.dineroAFavor || 0) > 0) return false;
      const obs = (t.observaciones || '').toLowerCase();
      if (obs.includes('seña guardada') || obs.includes('saldo a favor') || obs.includes('seña conservada') || obs.includes('conservada')) return false;
      return true;
    };

    const getSessionCashCollected = (t) => {
      const vTotal = Number(t.valorTotal || 0);
      const vSena = Number(t.valorSeña || 0);
      const saldo = Math.max(0, vTotal - vSena);
      const senaExcedente = Math.max(0, vSena - vTotal);
      const dineroAFavorFresco = Math.max(0, Number(t.dineroAFavor || 0) - senaExcedente);
      return { saldo, dineroAFavorFresco, totalCobradoLocal: saldo + dineroAFavorFresco };
    };

    // Hoy
    const entradasTurnosHoy = turnosHoyFecha
      .filter(t => isCompletedSession(t))
      .reduce((acc, t) => acc + getSessionCashCollected(t).totalCobradoLocal, 0);

    const entradasSenasHoy = turnosHoyCreated
      .filter(t => isFreshSenaCash(t))
      .reduce((acc, t) => acc + Number(t.valorSeña || 0), 0);

    const totalHoy = entradasTurnosHoy + entradasSenasHoy;

    // Esta Semana
    const entradasTurnosSemana = turnosSemanaFecha
      .filter(t => isCompletedSession(t))
      .reduce((acc, t) => acc + getSessionCashCollected(t).totalCobradoLocal, 0);

    const entradasSenasSemana = turnosSemanaCreated
      .filter(t => isFreshSenaCash(t))
      .reduce((acc, t) => acc + Number(t.valorSeña || 0), 0);

    const totalSemana = entradasTurnosSemana + entradasSenasSemana;

    // Período Seleccionado
    const entradasTurnosPeriodo = turnosPeriodo
      .filter(t => isCompletedSession(t))
      .reduce((acc, t) => acc + getSessionCashCollected(t).totalCobradoLocal, 0);

    const entradasSenasPeriodo = turnosCreatedPeriodo
      .filter(t => isFreshSenaCash(t))
      .reduce((acc, t) => acc + Number(t.valorSeña || 0), 0);

    const totalPeriodo = entradasTurnosPeriodo + entradasSenasPeriodo;

    const bonificacionPeriodo = turnosPeriodo.reduce((acc, t) => acc + (t.bonificacion || 0), 0);

    // ==========================================
    // CÁLCULO DE % DE OCUPACIÓN DE AGENDA
    // Criterio solicitado por Gonzalo Siri:
    // Ocupación = (minutos ocupados ÷ minutos disponibles) × 100
    // 1) Minutos ocupados: Realizado + Cancelado + Ausente (+ Señados/Activos)
    //    Los turnos antes de las 14 suman como ocupados.
    //    Los cancelados se cuentan si no hay un turno ya agendado en ese espacio (unión de intervalos).
    // 2) Minutos disponibles: Lunes a Viernes del período × 480 min (14 a 22).
    //    Menos minutos cargados en Bloqueos (solo la parte entre 14 y 22).
    //    Si empieza antes de las 14, se considera jornada de 8 horas.
    // ==========================================
    const bloqueosByDate = new Map();
    for (const b of (bloqueosPeriodo || [])) {
      if (b.tipo === 'MOVIL' && b.fechaMovida) {
        const movedStr = new Date(b.fechaMovida).toISOString().split('T')[0];
        if (movedStr >= startPeriodStr && movedStr <= endPeriodStr) {
          if (!bloqueosByDate.has(movedStr)) bloqueosByDate.set(movedStr, []);
          bloqueosByDate.get(movedStr).push(b);
        }
      } else if (b.tipo === 'FIJO') {
        const bDate = new Date(b.fecha);
        const m = (b.mes || (bDate.getMonth() + 1));
        const d = (b.dia || bDate.getDate());
        const mStr = String(m).padStart(2, '0');
        const dStr = String(d).padStart(2, '0');
        const startYear = parseInt(startPeriodStr.slice(0, 4), 10);
        const endYear = parseInt(endPeriodStr.slice(0, 4), 10);
        for (let y = startYear; y <= endYear; y++) {
          const dateKey = `${y}-${mStr}-${dStr}`;
          if (dateKey >= startPeriodStr && dateKey <= endPeriodStr) {
            if (!bloqueosByDate.has(dateKey)) bloqueosByDate.set(dateKey, []);
            bloqueosByDate.get(dateKey).push(b);
          }
        }
      } else {
        const bDateStr = new Date(b.fecha).toISOString().split('T')[0];
        if (bDateStr >= startPeriodStr && bDateStr <= endPeriodStr) {
          if (!bloqueosByDate.has(bDateStr)) bloqueosByDate.set(bDateStr, []);
          bloqueosByDate.get(bDateStr).push(b);
        }
      }
    }

    const turnosByDate = new Map();
    for (const t of turnosPeriodo) {
      if (t.estado === 'BLOQUEADO') continue;
      const tDateStr = new Date(t.fecha).toISOString().split('T')[0];
      if (!turnosByDate.has(tDateStr)) turnosByDate.set(tDateStr, []);
      turnosByDate.get(tDateStr).push(t);
    }

    let totalMinutosDisponibles = 0;
    let totalMinutosOcupados = 0;

    const [sy, sm, sd] = startPeriodStr.split('-').map(Number);
    const [ey, em, ed] = endPeriodStr.split('-').map(Number);
    const currentCursor = new Date(Date.UTC(sy, sm - 1, sd, 12, 0, 0));
    const endCursor = new Date(Date.UTC(ey, em - 1, ed, 12, 0, 0));

    while (currentCursor.getTime() <= endCursor.getTime()) {
      const dateStr = currentCursor.toISOString().split('T')[0];
      const dayOfWeek = currentCursor.getUTCDay(); // 0 = Sun, 1 = Mon, ..., 5 = Fri, 6 = Sat
      const isWorkingDay = altaWorkDaysSet.has(dayOfWeek);

      if (isWorkingDay) {
        const dayBlocks = bloqueosByDate.get(dateStr) || [];
        let isFullDayBlocked = false;
        const clampedBlockIntervals = [];

        for (const b of dayBlocks) {
          if (b.esDiaCompleto) {
            isFullDayBlocked = true;
            break;
          }
          const bStart = timeToMinutes(b.horaInicio);
          const bEnd = timeToMinutes(b.horaFin);
          const overlapStart = Math.max(altaWorkStartMin, bStart);
          const overlapEnd = Math.min(altaWorkEndMin, bEnd);
          if (overlapEnd > overlapStart) {
            clampedBlockIntervals.push([overlapStart, overlapEnd]);
          }
        }

        let minutosBloqueados = 0;
        if (isFullDayBlocked) {
          minutosBloqueados = dailyCapacityMin;
        } else {
          const mergedBlocks = mergeIntervals(clampedBlockIntervals);
          minutosBloqueados = mergedBlocks.reduce((acc, [s, e]) => acc + (e - s), 0);
        }

        const availableDay = Math.max(0, dailyCapacityMin - minutosBloqueados);
        totalMinutosDisponibles += availableDay;
      }

      const dayTurnos = turnosByDate.get(dateStr) || [];
      const turnoIntervals = [];

      for (const t of dayTurnos) {
        // Excluir CANCELADO de los minutos ocupados; los turnos NO_ASISTIO (ausentes) siguen contando (D-200)
        if (!['REALIZADO', 'NO_ASISTIO', 'SEÑADO', 'REPROGRAMADO', 'CONSULTA', 'PENDIENTE_AUTORIZACION', 'PENDIENTE_PAGO'].includes(t.estado)) {
          continue;
        }
        const startM = timeToMinutes(t.horaInicio);
        let endM = timeToMinutes(t.horaFin);
        if (!endM || endM <= startM) {
          endM = startM + Number(t.duracionMinutos || 30);
        }
        if (endM > startM) {
          turnoIntervals.push([startM, endM]);
        }
      }

      const mergedTurnos = mergeIntervals(turnoIntervals);
      const occupiedDay = mergedTurnos.reduce((acc, [s, e]) => acc + (e - s), 0);
      totalMinutosOcupados += occupiedDay;

      currentCursor.setUTCDate(currentCursor.getUTCDate() + 1);
    }

    const porcentajeOcupacion = totalMinutosDisponibles > 0
      ? Math.round((totalMinutosOcupados / totalMinutosDisponibles) * 1000) / 10
      : 0;

    const porcentajeFormateado = porcentajeOcupacion % 1 === 0
      ? `${porcentajeOcupacion}%`
      : `${porcentajeOcupacion.toFixed(1)}%`;

    const ocupacionAgenda = {
      porcentaje: porcentajeOcupacion,
      porcentajeFormateado,
      minutosOcupados: totalMinutosOcupados,
      minutosDisponibles: totalMinutosDisponibles,
      horasOcupadas: Math.round((totalMinutosOcupados / 60) * 10) / 10,
      horasDisponibles: Math.round((totalMinutosDisponibles / 60) * 10) / 10,
      horarioInicio: altaWorkStartStr,
      horarioFin: altaWorkEndStr,
      diasLaboralesLabel: altaWorkDaysLabel
    };

    // ==========================================
    // 12 CATEGORÍAS DE ESTADÍSTICAS AVANZADAS
    // ==========================================

    // Helper: verificar si un cliente tiene un turno activo/señado posterior a su última sesión realizada o agendado en el futuro
    const hasFutureActiveTurno = (c, refFecha) => {
      if (!c || !c.turnos || c.turnos.length === 0) return false;
      const refTime = refFecha ? new Date(refFecha).getTime() : 0;
      return (c.turnos || []).some(t => {
        const isActiveBooking = ['SEÑADO', 'REPROGRAMADO', 'PENDIENTE_AUTORIZACION', 'PENDIENTE_PAGO'].includes(t.estado);
        const isCompleted = t.estado === 'REALIZADO';
        const tTime = new Date(t.fecha).getTime();
        const tFechaStr = typeof t.fecha === 'string' ? t.fecha.split('T')[0] : t.fecha.toISOString().split('T')[0];

        // 1) Turno activo en el futuro (hoy o después de hoy)
        if (isActiveBooking && tFechaStr >= todayStr) return true;

        // 2) Turno activo o completado posterior a la fecha del turno analizado
        if ((isActiveBooking || isCompleted) && tTime > refTime) return true;

        return false;
      });
    };

    // 1. Turnos Realizados (Solo el valor de las sesiones realizadas en el período)
    const itemsRealizados = turnosPeriodo.filter(t => isCompletedSession(t)).map(t => {
      const fullClient = t.clienteId ? allClients.find(c => c.id === t.clienteId) : null;
      const hasFutureTurno = t.subEstado === 'SIGUIENTE_TURNO' || hasFutureActiveTurno(fullClient || t.cliente, t.fecha);
      return formatTurnoItem(t, { hasFutureTurno });
    });
    const totalRealizados = itemsRealizados.reduce((acc, item) => acc + item.valorTotal, 0);
    const ticketPromedioRealizados = itemsRealizados.length > 0 ? Math.round(totalRealizados / itemsRealizados.length) : 0;

    // 1B. Ganancia Neta (Dinero que realmente ingresa en el período seleccionado)
    // - Turnos nuevos: Si hoy se agenda un cliente y paga la seña, la seña se contabiliza en el período aunque el turno sea para otro día.
    // - Turnos siguientes: Si un cliente que se atendió en el período pidió nuevo turno, se suma el saldo pendiente del turno realizado + la seña del siguiente turno.
    // - Turnos sin siguiente: Si un cliente se atendió y no agendó nuevo turno, solo se suma el saldo pendiente abonado en la sesión.
    const createdInPeriodIds = new Set(
      turnosCreatedPeriodo
        .filter(t => isFreshSenaCash(t))
        .map(t => t.id)
    );
    const completedInPeriodIds = new Set(
      turnosPeriodo.filter(t => isCompletedSession(t)).map(t => t.id)
    );

    // Mapear señas de próximos turnos creados en el período por clienteId (que no sean sesiones ya realizadas en el período)
    const futureSenasByClient = new Map();
    turnosCreatedPeriodo
      .filter(t => isFreshSenaCash(t) && !completedInPeriodIds.has(t.id))
      .forEach(t => {
        const list = futureSenasByClient.get(t.clienteId) || [];
        list.push(t);
        futureSenasByClient.set(t.clienteId, list);
      });

    const itemsGananciaNeta = [];
    let montoTurnosNuevos = 0;
    let montoTurnosSiguientes = 0;
    let montoTurnosSinSiguiente = 0;
    const consumedFutureTurnoIds = new Set();

    // A) Sesiones realizadas dentro del período
    turnosPeriodo.filter(t => isCompletedSession(t)).forEach(t => {
      const vSena = Number(t.valorSeña || 0);
      const { saldo, dineroAFavorFresco, totalCobradoLocal } = getSessionCashCollected(t);
      const fueCreadoEnPeriodo = createdInPeriodIds.has(t.id);

      // Parse explicit selected future turnos if any were checked in this session (D-162)
      let selectedFutureIds = [];
      try {
        if (t.senasCobradasIds) {
          selectedFutureIds = JSON.parse(t.senasCobradasIds);
          if (!Array.isArray(selectedFutureIds)) selectedFutureIds = [];
        }
      } catch (e) {
        selectedFutureIds = [];
      }

      // Verificar turnos futuros activos del cliente creados en el período o marcados explícitamente (D-162 / D-191)
      // Excluye estrictamente turnos cuya seña provenga de SALDO_A_FAVOR / CONSERVADA
      const cl = t.clienteId ? allClients.find(c => c.id === t.clienteId) : null;
      const allActiveFutureTurnos = (cl?.turnos || []).filter(ft => {
        if (ft.id === t.id) return false;
        if (consumedFutureTurnoIds.has(ft.id)) return false;
        if (!['SEÑADO', 'REPROGRAMADO', 'PENDIENTE_AUTORIZACION', 'PENDIENTE_PAGO'].includes(ft.estado)) return false;
        if (!isFreshSenaCash(ft)) return false;
        const isInPeriodOrChecked = createdInPeriodIds.has(ft.id) || selectedFutureIds.includes(ft.id);
        return isInPeriodOrChecked && new Date(ft.fecha).getTime() > new Date(t.fecha).getTime();
      }).sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());

      let senaSiguiente = 0;
      const nextTurnosAdded = [];

      if (allActiveFutureTurnos.length > 1) {
        // Múltiples turnos futuros: SOLO se cobran las señas seleccionadas explícitamente con checkbox
        if (selectedFutureIds.length > 0) {
          const checkedTurnos = allActiveFutureTurnos.filter(ft => selectedFutureIds.includes(ft.id));
          checkedTurnos.forEach(ft => {
            consumedFutureTurnoIds.add(ft.id);
            senaSiguiente += Number(ft.valorSeña || 0);
            nextTurnosAdded.push(ft);
          });
        }
      } else if (allActiveFutureTurnos.length === 1) {
        // Un solo turno siguiente agendado en el período: mantiene el comportamiento automático habitual
        const singleTurno = allActiveFutureTurnos[0];
        consumedFutureTurnoIds.add(singleTurno.id);
        senaSiguiente = Number(singleTurno.valorSeña || 0);
        nextTurnosAdded.push(singleTurno);
      }

      const extraFavorSuffix = dineroAFavorFresco > 0 ? ` + Favor $${dineroAFavorFresco.toLocaleString('es-AR')}` : '';

      if (senaSiguiente > 0) {
        const senaPropiaEnPeriodo = fueCreadoEnPeriodo ? vSena : 0;
        const ingresoTotalFila = totalCobradoLocal + senaSiguiente + senaPropiaEnPeriodo;
        montoTurnosSiguientes += ingresoTotalFila;

        const subDesc = nextTurnosAdded.length > 1
          ? `Turno siguiente (Saldo $${saldo.toLocaleString('es-AR')}${extraFavorSuffix} + ${nextTurnosAdded.length} señas próx. $${senaSiguiente.toLocaleString('es-AR')})`
          : `Turno siguiente (Saldo $${saldo.toLocaleString('es-AR')}${extraFavorSuffix} + Seña próx. $${senaSiguiente.toLocaleString('es-AR')})`;

        itemsGananciaNeta.push(
          formatTurnoItem(t, {
            ingresoCobradoPeriodo: ingresoTotalFila,
            señaCobradaPeriodo: senaSiguiente + senaPropiaEnPeriodo,
            saldoCobradoPeriodo: totalCobradoLocal,
            subtipoGanancia: subDesc
          })
        );
      } else {
        const senaPropiaEnPeriodo = fueCreadoEnPeriodo ? vSena : 0;
        const ingresoTotalFila = totalCobradoLocal + senaPropiaEnPeriodo;
        montoTurnosSinSiguiente += ingresoTotalFila;

        itemsGananciaNeta.push(
          formatTurnoItem(t, {
            ingresoCobradoPeriodo: ingresoTotalFila,
            señaCobradaPeriodo: senaPropiaEnPeriodo,
            saldoCobradoPeriodo: totalCobradoLocal,
            subtipoGanancia: fueCreadoEnPeriodo
              ? `Turno realizado en período (Seña + Saldo${extraFavorSuffix})`
              : `Turno sin siguiente (Solo Saldo cobrado${extraFavorSuffix})`
          })
        );
      }
    });

    // B) Turnos nuevos / señas agendadas en el período (sin sesión realizada en el período)
    // Excluye estrictamente señas cubiertas con SALDO_A_FAVOR / CONSERVADA (D-191)
    turnosCreatedPeriodo
      .filter(t => isFreshSenaCash(t) && !completedInPeriodIds.has(t.id) && !consumedFutureTurnoIds.has(t.id))
      .forEach(t => {
        const vSena = Number(t.valorSeña || 0);
        montoTurnosNuevos += vSena;
        itemsGananciaNeta.push(
          formatTurnoItem(t, {
            customId: `sena-${t.id}`,
            overrideValorTotal: vSena,
            overrideValorSeña: vSena,
            overrideSaldo: 0,
            ingresoCobradoPeriodo: vSena,
            señaCobradaPeriodo: vSena,
            saldoCobradoPeriodo: 0,
            subtipoGanancia: 'Turno nuevo (Seña cobrada en el período)'
          })
        );
      });

    const totalGananciaNeta = montoTurnosNuevos + montoTurnosSiguientes + montoTurnosSinSiguiente;
    const ticketPromedioGananciaNeta = itemsGananciaNeta.length > 0 ? Math.round(totalGananciaNeta / itemsGananciaNeta.length) : 0;

    // 2. Turnos Señados / Confirmados (Solo turnos que están en estado SEÑADO / REPROGRAMADO / PENDIENTE_AUTORIZACION y aún NO fueron realizados)
    const itemsSenados = turnosPeriodo
      .filter(t => !isCompletedSession(t) && ['SEÑADO', 'REPROGRAMADO', 'PENDIENTE_AUTORIZACION'].includes(t.estado))
      .map(t => formatTurnoItem(t));
    const totalSenados = itemsSenados.reduce((acc, item) => acc + (item.valorSeña || 0), 0);
    const ticketPromedioSenados = itemsSenados.length > 0 ? Math.round(totalSenados / itemsSenados.length) : 0;

    // 3. Turnos Cancelados (Pérdida = Valor del turno - Seña retenida)
    const itemsCancelados = turnosPeriodo.filter(t => t.estado === 'CANCELADO').map(t => {
      const fullClient = t.clienteId ? allClients.find(c => c.id === t.clienteId) : null;
      const hasFuture = hasFutureActiveTurno(fullClient || t.cliente, t.fecha);
      return formatTurnoItem(t, { hasFutureTurno: hasFuture });
    });
    const totalPerdidaCancelados = itemsCancelados.reduce((acc, item) => acc + item.oportunidadNoConcretada, 0);

    // 4. Turnos Ausentes (No asistió: Pérdida = Valor del turno - Seña retenida)
    const itemsAusentes = turnosPeriodo.filter(t => t.estado === 'NO_ASISTIO').map(t => {
      const fullClient = t.clienteId ? allClients.find(c => c.id === t.clienteId) : null;
      const hasFuture = hasFutureActiveTurno(fullClient || t.cliente, t.fecha);
      return formatTurnoItem(t, { hasFutureTurno: hasFuture });
    });
    const totalPerdidaAusentes = itemsAusentes.reduce((acc, item) => acc + item.oportunidadNoConcretada, 0);

    // 5. Turnos Sin Marcar (ya pasaron de fecha/hora pero siguen en SEÑADO, PENDIENTE_PAGO o PENDIENTE_AUTORIZACION)
    const itemsSinMarcar = turnosPeriodo.filter(t => {
      if (!['SEÑADO', 'PENDIENTE_PAGO', 'PENDIENTE_AUTORIZACION', 'CONSULTA'].includes(t.estado)) return false;
      const tFechaStr = typeof t.fecha === 'string' ? t.fecha.split('T')[0] : t.fecha.toISOString().split('T')[0];
      if (tFechaStr < todayStr) return true;
      if (tFechaStr === todayStr && t.horaFin && t.horaFin < currentHourMin) return true;
      return false;
    }).map(t => formatTurnoItem(t));

    // 6. Clientes "Va a avisar" (Seguimiento de clientes cuyo último turno quedó en 'Va a avisar')
    const itemsVaAAvisar = [];
    let totalPerdidaVaAAvisar = 0;
    allClients.forEach(c => {
      const turnosRealizadosCliente = (c.turnos || []).filter(isCompletedSession);
      if (turnosRealizadosCliente.length > 0) {
        const lastRealizado = turnosRealizadosCliente[0]; // ordenado desc
        if (lastRealizado.subEstado === 'VA_A_AVISAR') {
          const hasFuture = hasFutureActiveTurno(c, lastRealizado.fecha);
          const item = formatTurnoItem(
            { ...lastRealizado, cliente: c },
            { esSeguimiento: true, ultimoEstadoLabel: 'Va a avisar', hasFutureTurno: hasFuture }
          );
          itemsVaAAvisar.push(item);
          totalPerdidaVaAAvisar += item.valorTotal;
        }
      }
    });

    // 7. Clientes "Mantenimiento" (Seguimiento de clientes en etapa de sesiones de mantenimiento periódico)
    const itemsMantenimiento = [];
    let totalValorMantenimiento = 0;
    allClients.forEach(c => {
      const turnosRealizadosCliente = (c.turnos || []).filter(isCompletedSession);
      if (turnosRealizadosCliente.length > 0) {
        const lastRealizado = turnosRealizadosCliente[0];
        if (lastRealizado.subEstado === 'MANTENIMIENTO') {
          const hasFuture = hasFutureActiveTurno(c, lastRealizado.fecha);
          const item = formatTurnoItem(
            { ...lastRealizado, cliente: c },
            { esSeguimiento: true, ultimoEstadoLabel: 'Mantenimiento', hasFutureTurno: hasFuture }
          );
          itemsMantenimiento.push(item);
          totalValorMantenimiento += item.valorTotal;
        }
      }
    });

    // 8. Clientes "Finalizó" (Clientes cuyo tratamiento fue marcado como finalizado; valor de última sesión)
    const itemsFinalizo = [];
    let totalValorFinalizo = 0;
    allClients.forEach(c => {
      const turnosRealizadosCliente = (c.turnos || []).filter(isCompletedSession);
      if (turnosRealizadosCliente.length > 0) {
        const lastRealizado = turnosRealizadosCliente[0];
        if (lastRealizado.subEstado === 'FINALIZADO' && !hasFutureActiveTurno(c, lastRealizado.fecha)) {
          const item = formatTurnoItem(
            { ...lastRealizado, cliente: c },
            { esSeguimiento: true, ultimoEstadoLabel: 'Finalizó' }
          );
          itemsFinalizo.push(item);
          totalValorFinalizo += item.valorTotal;
        }
      }
    });

    // 9. Clientes Nuevos en el período
    // Se contabilizan tanto los clientes agendados sin sesiones realizadas (0 sesiones)
    // como los que realizaron su primera sesión dentro del período (1 sesión)
    const clientesNuevosMap = new Map();
    turnosPeriodo.forEach(t => {
      if (t.estado === 'CANCELADO' || t.estado === 'NO_ASISTIO') return;
      const cl = t.cliente;
      if (!cl) return;
      const fullClient = allClients.find(c => c.id === cl.id) || cl;
      const previas = Number(fullClient.sesionesPrevias || 0);
      if (previas > 0) return;

      const allClientTurnos = fullClient.turnos || [];
      const completedTurnos = [...allClientTurnos]
        .filter(isCompletedSession)
        .sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

      // Caso A: Cliente agendado con 0 sesiones realizadas en total
      const isZeroSessionsBooked = completedTurnos.length === 0;
      // Caso B: Cliente cuya 1ra sesión realizada ocurre dentro del período (es este turno)
      const isFirstCompletedInPeriod = completedTurnos.length >= 1 && completedTurnos[0].id === t.id;

      if ((isZeroSessionsBooked || isFirstCompletedInPeriod) && !clientesNuevosMap.has(cl.id)) {
        clientesNuevosMap.set(cl.id, {
          cliente: cl,
          primerTurno: t
        });
      }
    });

    const itemsNuevos = Array.from(clientesNuevosMap.values()).map(({ primerTurno }) => formatTurnoItem(primerTurno));
    const totalNuevos = itemsNuevos.reduce((acc, item) => acc + item.valorTotal, 0);
    const ticketPromedioNuevos = itemsNuevos.length > 0 ? Math.round(totalNuevos / itemsNuevos.length) : 0;

    // Conteo por canal de adquisición
    const canalesStats = {
      ORGANICO: 0,
      PUBLICIDAD_IG: 0,
      PUBLICIDAD_FB: 0,
      GOOGLE: 0,
      RECOMENDACION: 0,
      OTRO: 0
    };

    itemsNuevos.forEach(item => {
      const canal = item.canalAdquisicion || 'ORGANICO';
      if (canalesStats[canal] !== undefined) {
        canalesStats[canal]++;
      } else {
        canalesStats.OTRO++;
      }
    });

    // 10. Zonas (Histograma y desglose por Servicio + zonas Otros configuradas en Depilación Láser - D-195)
    const depilacionServicio = (serviciosList || []).find(s => (s.nombre || '').toLowerCase().includes('depilaci'))
      || (serviciosList && serviciosList[0])
      || { id: 'depilacion', nombre: 'Depilación Láser', icono: '⚡' };

    const zonasOtrosConfigured = parseZonasOtrosLista(cfgMap.zonas_otros_lista);
    const otrosNormToCanonical = new Map();
    zonasOtrosConfigured.forEach(oName => {
      const clean = String(oName || '').trim();
      if (!clean) return;
      const norm = normalizeZoneKey(clean);
      if (norm && !otrosNormToCanonical.has(norm)) {
        otrosNormToCanonical.set(norm, clean);
      }
    });

    const zonasMap = {};
    const catalogKeyByNorm = new Map();

    zonasCatalog.forEach(z => {
      const sId = z.servicio?.id || z.servicioId || depilacionServicio.id;
      const sName = z.servicio?.nombre || depilacionServicio.nombre;
      zonasMap[z.nombre] = {
        nombre: z.nombre,
        servicioId: sId,
        servicioNombre: sName,
        esOtros: false,
        realizados: 0,
        senados: 0,
        cancelados: 0,
        total: 0,
        ingresos: 0,
        items: []
      };
      const norm = normalizeZoneKey(z.nombre);
      if (norm && !catalogKeyByNorm.has(norm)) {
        catalogKeyByNorm.set(norm, z.nombre);
      }
    });

    // Incorporar las zonas configuradas en el listado de Otros (Configuración -> Servicios) dentro de Depilación Láser
    zonasOtrosConfigured.forEach(oName => {
      const clean = String(oName || '').trim();
      if (!clean) return;
      const norm = normalizeZoneKey(clean);
      const existingCatalogKey = catalogKeyByNorm.get(norm);
      if (!existingCatalogKey && !zonasMap[clean]) {
        zonasMap[clean] = {
          nombre: clean,
          servicioId: depilacionServicio.id,
          servicioNombre: depilacionServicio.nombre,
          esOtros: true,
          realizados: 0,
          senados: 0,
          cancelados: 0,
          total: 0,
          ingresos: 0,
          items: []
        };
      }
    });

    const registerZoneHit = (targetKey, t, item, ingresoToAdd, countedInTurno) => {
      const entry = zonasMap[targetKey];
      if (!entry) return;
      if (!countedInTurno.has(targetKey)) {
        countedInTurno.add(targetKey);
        entry.total++;
        entry.items.push(item);
        if (isCompletedSession(t)) {
          entry.realizados++;
        } else if (t.estado === 'SEÑADO') {
          entry.senados++;
        } else if (t.estado === 'CANCELADO') {
          entry.cancelados++;
        }
      }
      if (isCompletedSession(t) && ingresoToAdd > 0) {
        entry.ingresos += ingresoToAdd;
      }
    };

    turnosPeriodo.forEach(t => {
      const parsedZ = parseTurnoZonas(t.zonas);
      const item = formatTurnoItem(t);
      const countedInTurno = new Set();

      parsedZ.forEach(pz => {
        const zName = (typeof pz === 'string' ? pz : (pz.nombre || pz.name || '')).trim();
        if (!zName) return;

        // Caso A: Zona extra "Otros: ..." -> contabilizar SOLO subzonas presentes en zonas_otros_lista
        if (/^otros\b/i.test(zName)) {
          const stripped = zName.replace(/^otros\s*:\s*/i, '').trim();
          if (!stripped) return;
          const rawParts = stripped.split(',').map(s => s.trim()).filter(Boolean);
          const matchedParts = [];
          rawParts.forEach(part => {
            const isBonif = /\(\s*bonificad[oa]\s*\)/i.test(part);
            const normPart = normalizeZoneKey(part);
            const canonicalOtros = otrosNormToCanonical.get(normPart);
            if (!canonicalOtros) return; // Ignorar texto libre que NO esté en el listado oficial de Otros
            const targetKey = catalogKeyByNorm.get(normPart) || canonicalOtros;
            matchedParts.push({ targetKey, isBonif });
          });

          const paidCount = matchedParts.filter(m => !m.isBonif).length;
          const rawOtrosPrecio = (typeof pz === 'object' && pz !== null && pz.precio !== undefined && pz.precio !== null && pz.precio !== '')
            ? Math.max(0, Number(pz.precio) || 0)
            : 0;

          matchedParts.forEach(({ targetKey, isBonif }) => {
            const ingresoSub = (!isBonif && paidCount > 0 && rawOtrosPrecio > 0)
              ? Math.round(rawOtrosPrecio / paidCount)
              : 0;
            registerZoneHit(targetKey, t, item, ingresoSub, countedInTurno);
          });
          return;
        }

        // Caso B: Zona de catálogo estándar
        const normName = normalizeZoneKey(zName);
        const matchedCatalogKey = zonasMap[zName] ? zName : catalogKeyByNorm.get(normName);
        const targetKey = matchedCatalogKey || zName;

        if (!zonasMap[targetKey]) {
          zonasMap[targetKey] = {
            nombre: targetKey,
            servicioId: depilacionServicio.id,
            servicioNombre: depilacionServicio.nombre,
            esOtros: false,
            realizados: 0,
            senados: 0,
            cancelados: 0,
            total: 0,
            ingresos: 0,
            items: []
          };
        }

        const pzPrecio = (typeof pz === 'object' && pz !== null && pz.precio !== undefined && pz.precio !== null && pz.precio !== '')
          ? Number(pz.precio)
          : null;
        const ingresoZona = pzPrecio !== null
          ? Math.max(0, pzPrecio)
          : Math.round(Number(t.valorTotal || 0) / (parsedZ.length || 1));

        registerZoneHit(targetKey, t, item, ingresoZona, countedInTurno);
      });
    });

    const histogramaZonas = Object.values(zonasMap).sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      if (a.esOtros !== b.esOtros) return a.esOtros ? 1 : -1;
      return a.nombre.localeCompare(b.nombre, 'es');
    });

    // 11. Operador (Gonzalo Siri)
    const itemsOperador = turnosPeriodo.map(t => formatTurnoItem(t));
    const operadorData = {
      nombre: 'Gonzalo Siri',
      rol: 'Administrador / Operador Principal',
      totalTurnos: itemsOperador.length,
      turnosRealizados: itemsRealizados.length,
      turnosSenados: itemsSenados.length,
      facturacionTotal: totalRealizados,
      comisionEstimada: totalRealizados, // 100% propio
      items: itemsOperador
    };

    // 11B. Comisiones de Captadores / Promotores en el Período (D-182)
    const turnosComisionadosPeriodo = turnosPeriodo.filter(t => t.estado !== 'CANCELADO' && Number(t.comisionMonto || 0) > 0);
    const itemsComisiones = turnosComisionadosPeriodo.map(t => formatTurnoItem(t));
    const totalComisiones = itemsComisiones.reduce((sum, item) => sum + (item.comisionMonto || 0), 0);

    const comisionesPorUsuarioMap = {};
    itemsComisiones.forEach(item => {
      const uName = item.comisionUsuarioNombre || 'Sin asignar';
      if (!comisionesPorUsuarioMap[uName]) {
        comisionesPorUsuarioMap[uName] = {
          nombre: uName,
          totalComision: 0,
          turnosCount: 0,
          items: []
        };
      }
      comisionesPorUsuarioMap[uName].totalComision += item.comisionMonto;
      comisionesPorUsuarioMap[uName].turnosCount++;
      comisionesPorUsuarioMap[uName].items.push(item);
    });
    const comisionesPorUsuario = Object.values(comisionesPorUsuarioMap).sort((a, b) => b.totalComision - a.totalComision);
    const comisionesData = {
      total: totalComisiones,
      count: itemsComisiones.length,
      items: itemsComisiones,
      porUsuario: comisionesPorUsuario
    };

    // ==========================================
    // 12. CUMPLEAÑOS DE CLIENTES EN EL PERÍODO
    // ==========================================
    const itemsCumpleanos = [];
    const MESES_NOMBRES = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];

    const [startYearPeriod, startMonthPeriod, startDayPeriod] = startPeriodStr.split('-').map(Number);
    const [endYearPeriod, endMonthPeriod, endDayPeriod] = endPeriodStr.split('-').map(Number);

    allClients.forEach(c => {
      if (!c.fechaNacimiento) return;
      const bDate = new Date(c.fechaNacimiento);
      if (isNaN(bDate.getTime())) return;

      const birthMonth = bDate.getUTCMonth() + 1; // 1-12
      const birthDay = bDate.getUTCDate();       // 1-31
      const birthYear = bDate.getUTCFullYear();

      // Verificar si el cumpleaños cae dentro del rango de fechas del período
      for (let y = startYearPeriod; y <= endYearPeriod; y++) {
        let safeDay = birthDay;
        if (birthMonth === 2 && birthDay === 29) {
          const isLeap = (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
          if (!isLeap) safeDay = 28;
        }

        const mStr = String(birthMonth).padStart(2, '0');
        const dStr = String(safeDay).padStart(2, '0');
        const candidateDateStr = `${y}-${mStr}-${dStr}`;

        if (candidateDateStr >= startPeriodStr && candidateDateStr <= endPeriodStr) {
          let edad = null;
          if (birthYear > 1900 && birthYear !== 2000) {
            edad = y - birthYear;
          }

          const mesNombre = MESES_NOMBRES[birthMonth - 1] || '';
          const fechaCumpleDisplay = `${safeDay} de ${mesNombre}`;
          const diaMesCompact = `${String(safeDay).padStart(2, '0')}/${mStr}`;

          itemsCumpleanos.push({
            id: `cumple-${c.id}-${y}`,
            clienteId: c.id,
            clienteNombre: c.nombreCompleto || 'Cliente',
            whatsapp: c.whatsapp || '',
            email: c.email || '',
            fechaNacimiento: c.fechaNacimiento,
            fechaCumpleanosPeriodo: candidateDateStr,
            fechaCumpleanosDisplay: fechaCumpleDisplay,
            diaMesCompact,
            diaCumple: safeDay,
            mesCumple: mesNombre,
            edad,
            canalAdquisicion: c.canalAdquisicion || 'ORGANICO',
            estado: c.estado || 'ACTIVO',
            notifEmail: Boolean(c.notifEmail && c.enviarNotificaciones),
            notifWhatsapp: Boolean(c.notifWhatsapp && c.enviarNotificaciones),
            turnosCount: (c.turnos || []).length,
            // Campos de compatibilidad con grilla y tarjetas
            fecha: candidateDateStr,
            horaInicio: '00:00',
            valorTotal: 0,
            valorSeña: 0,
            saldoPendiente: 0,
            zonasTexto: `Cumpleaños: ${fechaCumpleDisplay}`,
            estadoTurnoLabel: `🎂 Cumple ${diaMesCompact}`,
            ultimoEstadoLabel: c.estado === 'ACTIVO' ? 'Activo' : 'Inactivo',
            operadorNombre: 'Gonzalo'
          });
          break;
        }
      }
    });

    // Ordenar cronológicamente por día de cumpleaños dentro del período
    itemsCumpleanos.sort((a, b) => a.fechaCumpleanosPeriodo.localeCompare(b.fechaCumpleanosPeriodo));

    // ==========================================
    // ESTADÍSTICAS GENERALES (RENOVADAS)
    // ==========================================
    const turnosTotalesPeriodo = turnosPeriodo.length;
    const turnosRealizadosPeriodo = itemsRealizados.length;
    const turnosCanceladosPeriodo = itemsCancelados.length;
    const turnosNoAsistioPeriodo = itemsAusentes.length;
    const turnosSenadosPeriodo = itemsSenados.length;
    const turnosPendientesPagoPeriodo = turnosPeriodo.filter(t => t.estado === 'PENDIENTE_PAGO').length;
    const turnosPendientesAutPeriodo = turnosPeriodo.filter(t => t.estado === 'PENDIENTE_AUTORIZACION').length;
    const turnosReprogramadosPeriodo = turnosPeriodo.filter(t => t.estado === 'REPROGRAMADO').length;

    // Clientes clasificados
    const distinctClientIdsInPeriod = [...new Set(turnosPeriodo.map(t => t.clienteId))];
    const clientesRecurrentes = allClients.filter(c => {
      const completadas = (c.turnos || []).filter(isCompletedSession).length;
      return completadas > 1;
    }).length;
    const clientesNuevosTotales = allClients.filter(c => {
      const completadas = (c.turnos || []).filter(isCompletedSession).length;
      return completadas <= 1;
    }).length;

    // Ganancia por nuevos vs recurrentes en el período
    let gananciaNuevosPeriodo = 0;
    let gananciaRecurrentesPeriodo = 0;

    turnosPeriodo.forEach(t => {
      if (!isCompletedSession(t)) return;
      const cl = allClients.find(c => c.id === t.clienteId);
      const isNew = cl ? (cl.turnos || []).filter(isCompletedSession).length <= 1 : true;
      if (isNew) gananciaNuevosPeriodo += (t.valorTotal || 0);
      else gananciaRecurrentesPeriodo += (t.valorTotal || 0);
    });

    const gananciaPorClientePromedio = distinctClientIdsInPeriod.length > 0
      ? Math.round(totalRealizados / distinctClientIdsInPeriod.length)
      : 0;

    // Pérdidas globales
    const perdidasTotalesPeriodo = totalPerdidaCancelados + totalPerdidaAusentes;

    return NextResponse.json({
      selectedPeriod: {
        start: startPeriodStr,
        end: endPeriodStr,
        year,
        month
      },
      ocupacionAgenda,
      // Desglose de Caja Diaria, Semanal y Mensual (Gonzalo Rule)
      caja: {
        hoy: {
          entradasTurnos: entradasTurnosHoy,
          entradasSenas: entradasSenasHoy,
          total: totalHoy
        },
        semana: {
          entradasTurnos: entradasTurnosSemana,
          entradasSenas: entradasSenasSemana,
          total: totalSemana
        },
        periodo: {
          entradasTurnos: entradasTurnosPeriodo,
          entradasSenas: entradasSenasPeriodo,
          total: totalPeriodo,
          bonificaciones: bonificacionPeriodo
        }
      },
      // 12 Categorías de Estadísticas Avanzadas
      avanzadas: {
        realizados: {
          count: itemsRealizados.length,
          total: totalRealizados,
          ticketPromedio: ticketPromedioRealizados,
          items: itemsRealizados
        },
        gananciaNeta: {
          count: itemsGananciaNeta.length,
          total: totalGananciaNeta,
          ticketPromedio: ticketPromedioGananciaNeta,
          entradasTurnos: entradasTurnosPeriodo,
          entradasSenas: entradasSenasPeriodo,
          desglose: {
            turnosNuevos: montoTurnosNuevos,
            turnosSiguientes: montoTurnosSiguientes,
            turnosSinSiguiente: montoTurnosSinSiguiente
          },
          items: itemsGananciaNeta
        },
        senados: {
          count: itemsSenados.length,
          total: totalSenados,
          ticketPromedio: ticketPromedioSenados,
          items: itemsSenados
        },
        cancelados: {
          count: itemsCancelados.length,
          totalPerdida: totalPerdidaCancelados,
          items: itemsCancelados
        },
        ausentes: {
          count: itemsAusentes.length,
          totalPerdida: totalPerdidaAusentes,
          items: itemsAusentes
        },
        sinMarcar: {
          count: itemsSinMarcar.length,
          items: itemsSinMarcar
        },
        vaAAvisar: {
          count: itemsVaAAvisar.length,
          totalPerdida: totalPerdidaVaAAvisar,
          items: itemsVaAAvisar
        },
        mantenimiento: {
          count: itemsMantenimiento.length,
          totalValor: totalValorMantenimiento,
          items: itemsMantenimiento
        },
        finalizo: {
          count: itemsFinalizo.length,
          totalValor: totalValorFinalizo,
          items: itemsFinalizo
        },
        nuevos: {
          count: itemsNuevos.length,
          total: totalNuevos,
          ticketPromedio: ticketPromedioNuevos,
          canales: canalesStats,
          items: itemsNuevos
        },
        zonas: {
          histograma: histogramaZonas,
          servicios: (serviciosList || []).map(s => ({
            id: s.id,
            nombre: s.nombre,
            icono: s.icono || '✨'
          })),
          defaultServicioId: depilacionServicio.id,
          zonasOtrosConfigured,
          catalog: zonasCatalog.map(z => z.nombre)
        },
        operador: operadorData,
        comisiones: comisionesData,
        cumpleanos: {
          count: itemsCumpleanos.length,
          items: itemsCumpleanos
        }
      },
      // Estadísticas Generales (Renovadas)
      generales: {
        turnos: {
          total: turnosTotalesPeriodo,
          realizados: turnosRealizadosPeriodo,
          cancelados: turnosCanceladosPeriodo,
          ausentes: turnosNoAsistioPeriodo,
          senados: turnosSenadosPeriodo,
          reprogramados: turnosReprogramadosPeriodo,
          pendientesPago: turnosPendientesPagoPeriodo,
          pendientesAutorizacion: turnosPendientesAutPeriodo,
          vaAAvisar: itemsVaAAvisar.length,
          finalizado: itemsFinalizo.length
        },
        clientes: {
          nuevosCreados: itemsNuevos.length,
          activosConTurno: distinctClientIdsInPeriod.length,
          globalRecurrentes: clientesRecurrentes,
          globalNuevos: clientesNuevosTotales
        },
        ganancias: {
          deClientesNuevos: gananciaNuevosPeriodo,
          deClientesRecurrentes: gananciaRecurrentesPeriodo,
          promedioPorCliente: gananciaPorClientePromedio
        },
        perdidas: {
          porCancelaciones: totalPerdidaCancelados,
          porAusencias: totalPerdidaAusentes,
          total: perdidasTotalesPeriodo
        }
      }
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
      }
    });

  } catch (error) {
    console.error('Error generating statistics:', error);
    return NextResponse.json({ error: 'Error interno al generar estadísticas' }, { status: 500 });
  }
}
