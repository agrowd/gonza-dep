export function parseDiscountHistory(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendDiscountHistory(raw, entry) {
  const list = parseDiscountHistory(raw);
  const next = [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fechaIso: new Date().toISOString(),
      ...entry
    },
    ...list
  ].slice(0, 50);
  return JSON.stringify(next);
}

/**
 * Returns the active individual discount state for a client.
 * Active only when porcentaje > 0 and sesionesUsadas < sesionesTotal.
 */
export function getActiveIndividualDiscount(cliente) {
  if (!cliente) {
    return {
      active: false,
      porcentaje: 0,
      sesionesTotal: 0,
      sesionesUsadas: 0,
      sesionesRestantes: 0,
      historial: []
    };
  }
  const porcentaje = Math.max(0, Math.min(100, Number(cliente.descuentoIndividualPorcentaje || 0)));
  const sesionesTotal = Math.max(0, Number(cliente.descuentoIndividualSesionesTotal || 0));
  const sesionesUsadas = Math.max(0, Number(cliente.descuentoIndividualSesionesUsadas || 0));
  const sesionesRestantes = Math.max(0, sesionesTotal - sesionesUsadas);
  const active = porcentaje > 0 && sesionesTotal > 0 && sesionesRestantes > 0;

  return {
    active,
    porcentaje: active ? porcentaje : 0,
    configuredPorcentaje: porcentaje,
    sesionesTotal,
    sesionesUsadas,
    sesionesRestantes,
    historial: parseDiscountHistory(cliente.descuentoIndividualHistorial)
  };
}

/**
 * Applies zone promo first, then individual discount on top of the discounted subtotal.
 * Example: $100.000 list - 15% promo ($15.000) = $85.000 -> -20% individual ($17.000) = $68.000.
 */
export function applyIndividualDiscount({
  precioLista = 0,
  promoDescuentoMonto = 0,
  individualPorcentaje = 0
}) {
  const lista = Math.max(0, Math.round(Number(precioLista || 0)));
  const promo = Math.max(0, Math.min(lista, Math.round(Number(promoDescuentoMonto || 0))));
  const afterPromo = Math.max(0, lista - promo);
  const pct = Math.max(0, Math.min(100, Number(individualPorcentaje || 0)));
  const descuentoIndividualMonto = pct > 0 ? Math.round(afterPromo * (pct / 100)) : 0;
  const valorTotal = Math.max(0, afterPromo - descuentoIndividualMonto);
  const valorSeña = Math.round(valorTotal * 0.5);

  return {
    precioLista: lista,
    promoDescuentoMonto: promo,
    afterPromo,
    descuentoIndividualPorcentaje: pct,
    descuentoIndividualMonto,
    valorTotal,
    valorSeña
  };
}

const CONSUMING_STATES = new Set(['REALIZADO', 'NO_ASISTIO']);

/**
 * Synchronizes session quota consumption when a Turno enters or leaves REALIZADO / NO_ASISTIO.
 */
export async function syncIndividualDiscountConsumption(db, turnoId, newEstado) {
  if (!turnoId) return;
  const turno = await db.turno.findUnique({
    where: { id: turnoId },
    select: {
      id: true,
      clienteId: true,
      estado: true,
      descuentoIndividualPorcentaje: true,
      descuentoIndividualConsumido: true,
      cliente: {
        select: {
          id: true,
          descuentoIndividualPorcentaje: true,
          descuentoIndividualSesionesTotal: true,
          descuentoIndividualSesionesUsadas: true
        }
      }
    }
  });
  if (!turno || !turno.cliente) return;

  const shouldConsume = CONSUMING_STATES.has(newEstado);
  const cliente = turno.cliente;
  const total = Math.max(0, Number(cliente.descuentoIndividualSesionesTotal || 0));
  const usadas = Math.max(0, Number(cliente.descuentoIndividualSesionesUsadas || 0));
  const hasActiveOrApplied =
    Number(turno.descuentoIndividualPorcentaje || 0) > 0 ||
    (Number(cliente.descuentoIndividualPorcentaje || 0) > 0 && total > 0 && usadas < total);

  if (shouldConsume && !turno.descuentoIndividualConsumido && hasActiveOrApplied) {
    if (total > 0) {
      const nextUsadas = Math.min(total, usadas + 1);
      await db.turno.update({
        where: { id: turno.id },
        data: { descuentoIndividualConsumido: true }
      });
      await db.cliente.update({
        where: { id: cliente.id },
        data: { descuentoIndividualSesionesUsadas: nextUsadas }
      });
    }
  } else if (!shouldConsume && turno.descuentoIndividualConsumido) {
    const nextUsadas = Math.max(0, usadas - 1);
    await db.turno.update({
      where: { id: turno.id },
      data: { descuentoIndividualConsumido: false }
    });
    await db.cliente.update({
      where: { id: cliente.id },
      data: { descuentoIndividualSesionesUsadas: nextUsadas }
    });
  }
}
