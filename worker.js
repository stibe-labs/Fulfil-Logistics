/* ==========================================================================
   FULFIL EXPRESS LOGISTICS — CLOUDFLARE WORKER (SHARED PUBLIC + ADMIN API)
   Shares FULFIL_DATA KV namespace across fulfil-logistics & fulfil-admin
   ========================================================================== */

const ALLOWED_KEYS = new Set(['news', 'careers', 'quotes', 'applications']);

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. GET /api/store — fetch all 4 collections from shared KV
    if (url.pathname === '/api/store' && request.method === 'GET') {
      if (!env.FULFIL_DATA) {
        return jsonResponse({ error: 'KV binding FULFIL_DATA missing' }, 500);
      }
      const [news, careers, quotes, applications] = await Promise.all([
        readKey(env.FULFIL_DATA, 'news'),
        readKey(env.FULFIL_DATA, 'careers'),
        readKey(env.FULFIL_DATA, 'quotes'),
        readKey(env.FULFIL_DATA, 'applications'),
      ]);
      return jsonResponse({ news, careers, quotes, applications });
    }

    // 2. POST /api/sync — atomic collection overwrite or append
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

      if (body.op === 'append' && (key === 'quotes' || key === 'applications')) {
        const current = await readKey(env.FULFIL_DATA, key);
        const base = Array.isArray(current)
          ? current
          : Array.isArray(body.fallbackList)
            ? body.fallbackList
            : [];
        const updated = [body.item, ...base];
        await env.FULFIL_DATA.put(key, JSON.stringify(updated));
        return jsonResponse({ ok: true, count: updated.length });
      }

      if (body.op === 'save_all' && Array.isArray(body.value)) {
        await env.FULFIL_DATA.put(key, JSON.stringify(body.value));
        return jsonResponse({ ok: true, count: body.value.length });
      }

      return jsonResponse({ error: 'Unsupported operation' }, 400);
    }

    // 3. Static Asset Delivery
    return env.ASSETS.fetch(request);
  },
};
