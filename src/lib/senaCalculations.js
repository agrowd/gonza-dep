/**
 * Shared helpers for calculating fresh cash collected on appointment deposits (señas).
 * Handles both full-credit deposits (SALDO_A_FAVOR / CONSERVADA -> $0 fresh cash)
 * and partial-credit deposits where a previous excess balance was added to a new seña
 * (`[Crédito aplicado a seña: $X]`, so fresh cash = valorSeña - X).
 */
export function extractAppliedCreditFromObs(observaciones) {
  const obs = String(observaciones || '');
  const match = obs.match(/\[Cr[eé]dito aplicado a seña:\s*\$?([\d.,]+)\]/i);
  if (!match || !match[1]) return 0;
  const cleaned = match[1].replace(/\./g, '').replace(/,/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export function getFreshSenaCashAmount(t) {
  if (!t) return 0;
  const valorSena = Math.max(0, Number(t.valorSeña || 0));
  if (valorSena <= 0) return 0;
  if (t.estado === 'BLOQUEADO') return 0;
  if (t.estado === 'CANCELADO' && t.señaEstado !== 'PERDIDA') return 0;

  if (t.señaEstado === 'SALDO_A_FAVOR' || t.señaEstado === 'CONSERVADA') {
    const appliedCredit = extractAppliedCreditFromObs(t.observaciones);
    if (appliedCredit > 0 && valorSena > appliedCredit) {
      return Math.max(0, valorSena - appliedCredit);
    }
    return 0;
  }

  if (t.estado !== 'REALIZADO' && Number(t.dineroAFavor || 0) > 0) return 0;
  const obs = String(t.observaciones || '').toLowerCase();
  if (
    obs.includes('seña guardada') ||
    obs.includes('saldo a favor') ||
    obs.includes('seña conservada') ||
    obs.includes('conservada')
  ) {
    return 0;
  }
  return valorSena;
}

export function isFreshSenaCash(t) {
  return getFreshSenaCashAmount(t) > 0;
}
