export const DEFAULT_ZONAS_OTROS = [
  'Pies',
  'Cuello',
  '1/2 Brazo',
  '1/2 Pierna',
  'Cintura',
  'Nuca',
  'Ingle',
  'Hombros',
  'Laterales'
];

export const OTROS_COMENTARIO_SENTINEL = '__COMENTARIO__';

export function parseZonasOtrosLista(raw) {
  if (!raw) return [...DEFAULT_ZONAS_OTROS];
  if (Array.isArray(raw)) return raw.map(s => String(s).trim()).filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map(s => String(s).trim()).filter(Boolean);
    }
  } catch {}
  return [...DEFAULT_ZONAS_OTROS];
}

export function normalizeOtrosSubzonaKey(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(\s*bonificad[oa]\s*\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function findCanonicalOtrosSubzona(name, zonasOtrosList = DEFAULT_ZONAS_OTROS) {
  const norm = normalizeOtrosSubzonaKey(name);
  if (!norm) return null;
  for (const sz of (zonasOtrosList || [])) {
    if (normalizeOtrosSubzonaKey(sz) === norm) return sz;
  }
  return null;
}

/**
 * Limpia el string de otrosTexto antes de persistir o enviar en URLs:
 * quita el prefijo interno "__COMENTARIO__:" y descarta filas vacías o sin texto.
 */
export function cleanOtrosTextoForSave(raw) {
  if (!raw) return '';
  return String(raw)
    .split(/,\s*/)
    .map(part => {
      const trimmed = part.trim();
      if (!trimmed) return '';
      const isBonif = /\(\s*bonificad[oa]\s*\)/i.test(trimmed);
      let base = trimmed.replace(/\s*\(\s*bonificad[oa]\s*\)\s*/gi, '').trim();
      if (base === OTROS_COMENTARIO_SENTINEL) return '';
      if (base.startsWith(`${OTROS_COMENTARIO_SENTINEL}:`)) {
        base = base.slice(OTROS_COMENTARIO_SENTINEL.length + 1).trim();
      }
      if (!base) return '';
      return isBonif ? `${base} (Bonificado)` : base;
    })
    .filter(Boolean)
    .join(', ');
}
