/* ==========================================================================
   FULFIL EXPRESS LOGISTICS — SINGLE CLOUDFLARE WORKER
   Serves Public Site on main domain & Secure Admin Console on admin.* domain
   Zero links/redirects between public site and admin console
   ========================================================================== */

import adminHtml from './admin.html';

const ALLOWED_KEYS = new Set(['news', 'careers', 'quotes', 'applications']);
const PUBLIC_ASSET_ALLOW_ON_ADMIN = new Set([
  '/styles.css',
  '/store.js',
  '/logo.png',
  '/favicon.png',
  '/favicon.ico',
]);
const SESSION_COOKIE = 'fulfil_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const encoder = new TextEncoder();

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function isAdminHostname(hostname, env) {
  const host = String(hostname || '').toLowerCase();
  if (env.ADMIN_HOST && host === String(env.ADMIN_HOST).toLowerCase()) return true;
  return host.startsWith('admin.');
}

function toBase64Url(bytes) {
  let bin = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const padded = String(str).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function sha256Bytes(value) {
  const buf = await crypto.subtle.digest('SHA-256', encoder.encode(String(value || '')));
  return new Uint8Array(buf);
}

async function constantTimeEqual(a, b) {
  const [da, db] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
  let diff = 0;
  for (let i = 0; i < da.length; i++) diff |= da[i] ^ db[i];
  return diff === 0;
}

async function getSigningKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function signSessionToken(username, secret) {
  const payload = JSON.stringify({ u: username, exp: Date.now() + SESSION_TTL_MS });
  const encodedPayload = toBase64Url(encoder.encode(payload));
  const key = await getSigningKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(encodedPayload));
  return `${encodedPayload}.${toBase64Url(sig)}`;
}

async function verifySessionToken(token, secret) {
  if (!token || !secret || !token.includes('.')) return null;
  const [encodedPayload, sigPart] = token.split('.', 2);
  if (!encodedPayload || !sigPart) return null;

  try {
    const key = await getSigningKey(secret);
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(sigPart),
      encoder.encode(encodedPayload)
    );
    if (!ok) return null;

    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(encodedPayload)));
    if (!payload || !payload.u || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const eq = part.indexOf('=');
    if (eq > 0) {
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      out[k] = v;
    }
  });
  return out;
}

async function getAuthenticatedSession(request, env) {
  if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) return null;
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[SESSION_COOKIE];
  return verifySessionToken(token, env.ADMIN_SESSION_SECRET);
}

async function readKey(kv, key) {
  const raw = await kv.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function buildCookieHeader(value, maxAgeSeconds) {
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSeconds}`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const adminHost = isAdminHostname(url.hostname, env);
    const authConfigured = Boolean(env.ADMIN_USERNAME && env.ADMIN_PASSWORD && env.ADMIN_SESSION_SECRET);

    // ======================================================================
    // AUTH ENDPOINTS (Protected Admin Portal — /admin or admin.* domain)
    // ======================================================================
    if (url.pathname === '/api/auth/session' && request.method === 'GET') {
      const session = await getAuthenticatedSession(request, env);
      return jsonResponse({
        configured: authConfigured,
        authenticated: Boolean(session),
        user: session ? session.u : null,
      });
    }

    if (url.pathname === '/api/auth/login' && request.method === 'POST') {
      if (!authConfigured) {
        return jsonResponse({ error: 'Admin secrets not configured on server.' }, 503);
      }
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: 'Invalid request body.' }, 400);
      }

      const userMatch = await constantTimeEqual(String(body.username || '').trim(), env.ADMIN_USERNAME);
      const passMatch = await constantTimeEqual(String(body.password || ''), env.ADMIN_PASSWORD);

      if (!userMatch || !passMatch) {
        return jsonResponse({ error: 'Invalid username or password.' }, 401);
      }

      const token = await signSessionToken(env.ADMIN_USERNAME, env.ADMIN_SESSION_SECRET);
      return jsonResponse(
        { authenticated: true, user: env.ADMIN_USERNAME },
        200,
        { 'Set-Cookie': buildCookieHeader(token, Math.floor(SESSION_TTL_MS / 1000)) }
      );
    }

    if (url.pathname === '/api/auth/logout' && request.method === 'POST') {
      return jsonResponse(
        { authenticated: false },
        200,
        { 'Set-Cookie': buildCookieHeader('', 0) }
      );
    }

    // ======================================================================
    // DATA API (Public gets news/careers; Quotes & Applications require Auth)
    // ======================================================================
    if (url.pathname === '/api/store' && request.method === 'GET') {
      if (!env.FULFIL_DATA) {
        return jsonResponse({ error: 'KV binding FULFIL_DATA missing' }, 500);
      }
      const wantsAdminScope = adminHost || url.searchParams.get('scope') === 'admin';
      const session = await getAuthenticatedSession(request, env);

      if (wantsAdminScope) {
        if (!session) {
          return jsonResponse({ error: 'Authentication required' }, 401);
        }
        const [news, careers, quotes, applications] = await Promise.all([
          readKey(env.FULFIL_DATA, 'news'),
          readKey(env.FULFIL_DATA, 'careers'),
          readKey(env.FULFIL_DATA, 'quotes'),
          readKey(env.FULFIL_DATA, 'applications'),
        ]);
        return jsonResponse({ news, careers, quotes, applications, authenticated: true });
      }

      const [news, careers] = await Promise.all([
        readKey(env.FULFIL_DATA, 'news'),
        readKey(env.FULFIL_DATA, 'careers'),
      ]);
      return jsonResponse({ news, careers, authenticated: false });
    }

    if (url.pathname === '/api/sync' && request.method === 'POST') {
      if (!env.FULFIL_DATA) {
        return jsonResponse({ error: 'KV binding FULFIL_DATA missing' }, 500);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: 'Invalid JSON payload' }, 400);
      }

      const key = String(body.key || '');
      if (!ALLOWED_KEYS.has(key)) {
        return jsonResponse({ error: 'Invalid collection key' }, 400);
      }

      // Public intake forms (Quotes & Career Applications)
      if (body.op === 'append' && (key === 'quotes' || key === 'applications')) {
        if (!body.item || typeof body.item !== 'object') {
          return jsonResponse({ error: 'Invalid entry' }, 400);
        }
        const current = await readKey(env.FULFIL_DATA, key);
        const base = Array.isArray(current)
          ? current
          : Array.isArray(body.fallbackList)
            ? body.fallbackList
            : [];
        const updated = [body.item, ...base].slice(0, 500);
        await env.FULFIL_DATA.put(key, JSON.stringify(updated));
        return jsonResponse({ ok: true, count: updated.length });
      }

      // Admin writes require valid authenticated session cookie
      if (body.op === 'save_all' && Array.isArray(body.value)) {
        const session = await getAuthenticatedSession(request, env);
        if (!session) {
          return jsonResponse({ error: 'Unauthorized' }, 401);
        }
        await env.FULFIL_DATA.put(key, JSON.stringify(body.value));
        return jsonResponse({ ok: true, count: body.value.length });
      }

      return jsonResponse({ error: 'Unsupported operation' }, 400);
    }

    // ======================================================================
    // HOST & PATH ROUTING (Single Worker)
    // ======================================================================
    if (adminHost) {
      if (url.pathname === '/' || url.pathname === '/index.html' || url.pathname === '/admin') {
        return new Response(adminHtml, {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex, nofollow',
          },
        });
      }

      if (PUBLIC_ASSET_ALLOW_ON_ADMIN.has(url.pathname) || url.pathname.startsWith('/assets/')) {
        return env.ASSETS.fetch(request);
      }

      return new Response('Not Found', { status: 404 });
    }

    // Direct /admin portal route on main Worker domain (also supports separate admin.* domain)
    if (url.pathname === '/admin' || url.pathname === '/admin/') {
      return new Response(adminHtml, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }

    if (url.pathname === '/admin.html') {
      return new Response('Not Found', { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },
};
