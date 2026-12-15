import dns from 'dns';

const FAKE_DOMAINS = new Set([
  'zz.com', 'aa.com', 'bb.com', 'xx.com', 'yy.com', 'a.com', 'b.com', 'x.com',
  'test.com', 'test.com.ar', 'example.com', 'example.org', 'fake.com', 'no.com',
  'asd.com', 'qwe.com', 'asdf.com', 'mailinator.com', 'yopmail.com',
  'guerrillamail.com', 'tempmail.com', '10minutemail.com', 'trashmail.com',
  'nada.com', 'ninguno.com', 'sinmail.com', 'nomail.com'
]);

const FAKE_LOCALS = new Set([
  'aa', 'a', 'ab', 'xx', 'x', 'zz', 'test', 'asd', 'asdf', 'qwe', 'fake', 'no', 'nada', 'none', 'null'
]);

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error('DNS_TIMEOUT'), { code: 'ETIMEOUT' })), ms))
  ]);
}

/**
 * Validates email format, rejects obvious dummy/disposable addresses (e.g. aa@zz.com),
 * and checks DNS MX (with A-record fallback) for real deliverability.
 */
export async function validateRealEmail(rawEmail) {
  const email = String(rawEmail || '').trim().toLowerCase();
  if (!email || email.length > 180 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { valid: false, reason: 'Ingresá un correo electrónico válido (ej: nombre@gmail.com).' };
  }

  const [local, domain] = email.split('@');
  const domainBase = domain.split('.')[0] || '';

  if (FAKE_DOMAINS.has(domain)) {
    return { valid: false, reason: 'Por favor, ingresá tu correo electrónico real para recibir la confirmación del turno.' };
  }

  if ((local.length <= 2 && domainBase.length <= 2) || (FAKE_LOCALS.has(local) && domainBase.length <= 4)) {
    return { valid: false, reason: 'Por favor, ingresá un correo electrónico real (no de prueba).' };
  }

  // Common typo check for popular providers
  if (domain === 'gmail.con' || domain === 'hotmal.com' || domain === 'gnail.com') {
    return { valid: false, reason: `Revisá el dominio de tu correo (${domain}), parece tener un error de tipeo.` };
  }

  try {
    const mxRecords = await withTimeout(dns.promises.resolveMx(domain), 2500);
    if (Array.isArray(mxRecords) && mxRecords.length > 0) {
      return { valid: true };
    }
  } catch (err) {
    if (err?.code === 'ETIMEOUT') {
      // Fail open on transient DNS timeout so real users are not blocked
      return { valid: true };
    }
    if (err?.code === 'ENOTFOUND') {
      return { valid: false, reason: `El dominio de correo "${domain}" no existe. Verificá que esté bien escrito.` };
    }
    // ENODATA / ENOENT: try A record fallback per RFC 5321
    try {
      const aRecords = await withTimeout(dns.promises.resolve4(domain), 2000);
      if (Array.isArray(aRecords) && aRecords.length > 0) {
        return { valid: true };
      }
    } catch (aErr) {
      if (aErr?.code === 'ETIMEOUT') return { valid: true };
      return { valid: false, reason: `El dominio de correo "${domain}" no puede recibir emails. Usá un correo real.` };
    }
  }

  return { valid: false, reason: `El dominio de correo "${domain}" no parece válido. Usá un correo real.` };
}

/**
 * Validates client name and normalized WhatsApp digits.
 */
export function validateClientIdentity(nombreCompleto, whatsappDigits) {
  const name = String(nombreCompleto || '').trim();
  const lettersOnly = name.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/g, '');
  if (lettersOnly.length < 2 || /https?:\/\/|<[^>]+>/i.test(name)) {
    return { valid: false, reason: 'Por favor, ingresá tu nombre y apellido reales.' };
  }

  const digits = String(whatsappDigits || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 16) {
    return { valid: false, reason: 'Ingresá un número de WhatsApp válido con código de área (ej: 11 1234-5678).' };
  }

  return { valid: true };
}

// In-memory sliding window rate limiter per IP
const rateBuckets = new Map();
let lastCleanup = Date.now();

export function getClientIp(request) {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  const xri = request.headers.get('x-real-ip');
  if (xri) return xri.trim();
  return 'unknown';
}

export function checkRateLimit(ip, { maxRequests = 6, windowMs = 15 * 60 * 1000 } = {}) {
  if (!ip || ip === 'unknown' || ip === '127.0.0.1' || ip === '::1') {
    return { allowed: true };
  }

  const now = Date.now();
  if (now - lastCleanup > windowMs) {
    for (const [key, timestamps] of rateBuckets.entries()) {
      const fresh = timestamps.filter(ts => now - ts < windowMs);
      if (fresh.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, fresh);
    }
    lastCleanup = now;
  }

  const timestamps = (rateBuckets.get(ip) || []).filter(ts => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    return { allowed: false };
  }

  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  return { allowed: true };
}
