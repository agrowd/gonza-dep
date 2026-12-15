import crypto from 'crypto';
import prisma from './db.js';

const SECRET = process.env.NEXTAUTH_SECRET || 'fallback-secret-for-development-only-123456';

export const SESSION_COOKIE_NAME = 'session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 90; // 90 days (3 months for operators)
const REVOCATION_CACHE_TTL_MS = 2000;

function getRevocationStore() {
  if (!globalThis.__authRevocationState) {
    globalThis.__authRevocationState = {
      loaded: false,
      lastFetchedAt: 0,
      inFlight: null,
      minGlobalIat: 0,
      minUserIat: new Map(),
      usersById: new Map()
    };
  }
  return globalThis.__authRevocationState;
}

export function invalidateAuthRevocationCache() {
  const store = getRevocationStore();
  store.lastFetchedAt = 0;
}

export async function refreshAuthRevocationState(force = false) {
  const store = getRevocationStore();
  const now = Date.now();
  if (!force && store.loaded && (now - store.lastFetchedAt < REVOCATION_CACHE_TTL_MS)) {
    return store;
  }
  if (store.inFlight) {
    return store.inFlight;
  }

  store.inFlight = (async () => {
    try {
      const [configs, usuarios] = await Promise.all([
        prisma.configuracion.findMany({
          where: {
            OR: [
              { key: 'auth_min_iat_global' },
              { key: { startsWith: 'auth_min_iat_user_' } }
            ]
          }
        }),
        prisma.usuario.findMany({
          select: {
            id: true,
            usuario: true,
            nombre: true,
            rol: true,
            activo: true
          }
        })
      ]);

      let nextGlobalIat = 0;
      const nextUserIat = new Map();
      for (const cfg of configs) {
        if (cfg.key === 'auth_min_iat_global') {
          nextGlobalIat = Number(cfg.value) || 0;
        } else if (cfg.key.startsWith('auth_min_iat_user_')) {
          const uid = cfg.key.slice('auth_min_iat_user_'.length);
          nextUserIat.set(uid, Number(cfg.value) || 0);
        }
      }

      const nextUsersById = new Map();
      for (const u of usuarios) {
        nextUsersById.set(String(u.id), {
          activo: u.activo !== false,
          usuario: u.usuario,
          nombre: u.nombre,
          rol: u.rol
        });
      }

      store.minGlobalIat = nextGlobalIat;
      store.minUserIat = nextUserIat;
      store.usersById = nextUsersById;
      store.loaded = true;
      store.lastFetchedAt = Date.now();
    } catch (err) {
      console.error('[Auth] Error refreshing revocation state:', err?.message || err);
    } finally {
      store.inFlight = null;
    }
    return store;
  })();

  return store.inFlight;
}

export async function revokeUserSessions(userId, timestampMs = Date.now()) {
  if (!userId) return;
  const key = `auth_min_iat_user_${String(userId)}`;
  await prisma.configuracion.upsert({
    where: { key },
    update: { value: String(timestampMs) },
    create: { key, value: String(timestampMs) }
  });
  invalidateAuthRevocationCache();
  await refreshAuthRevocationState(true);
}

export async function revokeAllSessions(timestampMs = Date.now()) {
  await prisma.configuracion.upsert({
    where: { key: 'auth_min_iat_global' },
    update: { value: String(timestampMs) },
    create: { key, value: String(timestampMs) }
  });
  invalidateAuthRevocationCache();
  await refreshAuthRevocationState(true);
}

/**
 * Signs a session payload with HMAC-SHA256.
 * Always attaches issued-at timestamp (iat) for revocation checks.
 * @param {Object} payload 
 * @returns {string} Signed token
 */
export function createSessionToken(payload) {
  const tokenPayload = {
    ...payload,
    iat: typeof payload?.iat === 'number' ? payload.iat : Date.now()
  };
  const data = Buffer.from(JSON.stringify(tokenPayload)).toString('base64');
  const signature = crypto
    .createHmac('sha256', SECRET)
    .update(data)
    .digest('hex');
  return `${data}.${signature}`;
}

function checkPayloadAgainstStore(payload) {
  if (!payload || !payload.id) return null;
  const store = getRevocationStore();
  if (!store.loaded) {
    return payload;
  }

  const dbUser = store.usersById.get(String(payload.id));
  if (!dbUser || dbUser.activo === false) {
    return null;
  }

  const tokenIat = Number(payload.iat || 0);
  if (store.minGlobalIat > 0 && tokenIat < store.minGlobalIat) {
    return null;
  }

  const minUserIat = store.minUserIat.get(String(payload.id)) || 0;
  if (minUserIat > 0 && tokenIat < minUserIat) {
    return null;
  }

  return {
    ...payload,
    usuario: dbUser.usuario,
    nombre: dbUser.nombre,
    rol: dbUser.rol
  };
}

/**
 * Verifies a signed session token (and enforces DB revocation cache synchronously).
 * @param {string} token 
 * @returns {Object|null} Verified payload or null
 */
export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [data, signature] = parts;
  const expectedSignature = crypto
    .createHmac('sha256', SECRET)
    .update(data)
    .digest('hex');

  if (signature.length !== expectedSignature.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(expectedSignature, 'utf8'))) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(data, 'base64').toString('utf8'));
    refreshAuthRevocationState(false).catch(() => {});
    return checkPayloadAgainstStore(payload);
  } catch (e) {
    return null;
  }
}

/**
 * Verifies a signed session token against fresh PostgreSQL revocation state.
 * @param {string} token
 * @param {boolean} forceRefresh
 * @returns {Promise<Object|null>}
 */
export async function verifySessionTokenFresh(token, forceRefresh = false) {
  if (!token || typeof token !== 'string') return null;
  await refreshAuthRevocationState(forceRefresh);
  return verifySessionToken(token);
}

/**
 * Sets or refreshes the session cookie on a NextResponse object.
 * @param {import('next/server').NextResponse} response
 * @param {string} token
 * @param {boolean} isHttps
 */
export function setSessionCookie(response, token, isHttps = true) {
  if (!response || !response.cookies) return response;
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE
  });
  return response;
}

export function clearSessionCookie(response, isHttps = true) {
  if (!response || !response.cookies) return response;
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
