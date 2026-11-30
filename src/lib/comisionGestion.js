/**
 * Reglas de elegibilidad para las opciones de "Gestión" en Turno Comisionable (D-197):
 *
 * 1) RECUPERADO:
 *    Solo aparece si el turno inmediatamente anterior del cliente fue:
 *    - Cancelado (estado === 'CANCELADO')
 *    - Va a avisar (subEstado === 'VA_A_AVISAR')
 *    - Finalizado (subEstado === 'FINALIZADO')
 *    - Mantenimiento (subEstado === 'MANTENIMIENTO')
 *    - No asistió (estado === 'NO_ASISTIO')
 *    - Realizado (estado === 'REALIZADO') SIEMPRE QUE NO haya sido agendado con Siguiente Turno (subEstado !== 'SIGUIENTE_TURNO')
 *    Nunca aparece si el turno se está agendando como Siguiente Turno (prevTurnoId).
 *
 * 2) ALTA_POR_REDES:
 *    Solo aparece si el cliente tiene Canal de Adquisición por Redes (REDES_SOCIALES, REDES, INSTAGRAM, FACEBOOK, TIKTOK, PUBLICIDAD_IG, PUBLICIDAD_FB)
 *    Y es su PRIMER turno (0 turnos previos antes de este turno y sesionesPrevias === 0).
 *
 * Si no cumple ninguna de las dos condiciones, no aparecen opciones de Gestión.
 */

export function isRedesCanal(canal) {
  const c = String(canal || '').trim().toUpperCase();
  if (!c) return false;
  return (
    c.includes('REDES') ||
    c === 'INSTAGRAM' ||
    c === 'FACEBOOK' ||
    c === 'TIKTOK' ||
    c === 'PUBLICIDAD_IG' ||
    c === 'PUBLICIDAD_FB'
  );
}

function getDateKey(fecha) {
  if (!fecha) return '';
  if (typeof fecha === 'string') return fecha.slice(0, 10);
  try {
    return new Date(fecha).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

function getChronoKey(t) {
  const d = getDateKey(t?.fecha || t?.fechaStr);
  const h = String(t?.horaInicio || '00:00').padStart(5, '0');
  const c = t?.createdAt ? new Date(t.createdAt).toISOString() : '';
  return `${d}|${h}|${c}`;
}

export function isPrevTurnoRecuperable(prevTurno) {
  if (!prevTurno) return false;
  if (prevTurno.estado === 'BLOQUEADO') return false;
  if (prevTurno.subEstado === 'SIGUIENTE_TURNO') return false;

  if (
    prevTurno.estado === 'CANCELADO' ||
    prevTurno.estado === 'NO_ASISTIO' ||
    prevTurno.estado === 'REALIZADO'
  ) {
    return true;
  }

  if (['VA_A_AVISAR', 'FINALIZADO', 'MANTENIMIENTO'].includes(prevTurno.subEstado)) {
    return true;
  }

  return false;
}

export function getEligibleComisionGestiones({
  currentTurno = null,
  cliente = null,
  clientTurnos = null,
  fallbackPrevTurno = null,
  isSiguienteTurno = false
} = {}) {
  const canal = cliente?.canalAdquisicion || fallbackPrevTurno?.clienteCanalAdquisicion || null;
  const sesionesPrevias = Number(
    cliente?.sesionesPrevias !== undefined && cliente?.sesionesPrevias !== null
      ? cliente.sesionesPrevias
      : (fallbackPrevTurno?.clienteSesionesPrevias || 0)
  );
  const currentId = currentTurno?.id ? String(currentTurno.id) : null;
  const currentDateKey = getDateKey(currentTurno?.fecha || currentTurno?.fechaStr);
  const currentHora = String(currentTurno?.horaInicio || '23:59').padStart(5, '0');
  const currentCreated = currentTurno?.createdAt
    ? new Date(currentTurno.createdAt).toISOString()
    : '9999-99-99T99:99:99.999Z';
  const currentChrono = currentDateKey ? `${currentDateKey}|${currentHora}|${currentCreated}` : null;

  const rawList = Array.isArray(clientTurnos)
    ? clientTurnos
    : (Array.isArray(cliente?.turnos) ? cliente.turnos : []);

  const otherTurnos = rawList.filter(t => {
    if (!t || t.estado === 'BLOQUEADO') return false;
    if (currentId && String(t.id) === currentId) return false;
    return true;
  });

  const previousTurnos = otherTurnos.filter(t => {
    if (!currentChrono) return true;
    const tDateKey = getDateKey(t.fecha);
    if (!tDateKey) return false;
    if (tDateKey < currentDateKey) return true;
    if (tDateKey > currentDateKey) return false;
    const tHora = String(t.horaInicio || '00:00').padStart(5, '0');
    if (tHora < currentHora) return true;
    if (tHora > currentHora) return false;
    if (t.createdAt && currentTurno?.createdAt) {
      return new Date(t.createdAt).getTime() < new Date(currentTurno.createdAt).getTime();
    }
    return false;
  });

  previousTurnos.sort((a, b) => getChronoKey(b).localeCompare(getChronoKey(a)));

  let prevTurno = previousTurnos[0] || null;
  if (!prevTurno && fallbackPrevTurno && fallbackPrevTurno.found) {
    if (!currentId || String(fallbackPrevTurno.turnoId) !== currentId) {
      prevTurno = {
        id: fallbackPrevTurno.turnoId,
        fecha: fallbackPrevTurno.fecha,
        estado: fallbackPrevTurno.estado,
        subEstado: fallbackPrevTurno.subEstado || null
      };
    }
  }

  const canRecuperado = !isSiguienteTurno && isPrevTurnoRecuperable(prevTurno);

  const hasAnyPriorTurno = previousTurnos.length > 0 || Boolean(prevTurno) || sesionesPrevias > 0;
  const canAltaPorRedes = !isSiguienteTurno && isRedesCanal(canal) && !hasAnyPriorTurno;

  const options = [];
  if (canRecuperado) {
    options.push({ value: 'RECUPERADO', label: '🔄 Recuperado' });
  }
  if (canAltaPorRedes) {
    options.push({ value: 'ALTA_POR_REDES', label: '📱 Alta por Redes' });
  }

  return {
    canRecuperado,
    canAltaPorRedes,
    options,
    prevTurno
  };
}
