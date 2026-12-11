import { createHash } from 'node:crypto';
import { operatorIdentity } from './store-libsql.mjs';

const RESPONSE_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
};
const hash = (value) => createHash('sha256').update(value).digest('hex');
const json = (res, status, body) => {
  res.writeHead(status, RESPONSE_HEADERS);
  res.end(JSON.stringify(body));
};

async function durable(reg) {
  try {
    if (typeof reg.settled === 'function') await reg.settled();
    const health = typeof reg.health === 'function' ? reg.health() : { ok: true };
    if (!health.ok) throw Error('commit failed');
  } catch {
    throw Object.assign(Error('The registry could not save that. Nothing was changed; retry.'), { status: 503 });
  }
}

// API for the hosted dashboard. It accepts only the signed identity assertion minted by the
// trusted Edumax edge; browser-supplied operator/workspace headers are never consulted.
export function operatorApi(reg, { secret, now = () => Math.floor(Date.now() / 1000) } = {}) {
  const identity = operatorIdentity({ secret, now });
  return async function api(req, res, readBody) {
    try {
      const url = new URL(req.url, 'https://registry.invalid');
      const operation = url.pathname.startsWith('/api/') ? url.pathname.slice(5) : '';
      if (operation === 'app' && req.method === 'GET') {
        return json(res, 200, { role: 'vendor', hostedIssuer: true, store: process.env.BRAVO_STORE === 'libsql' ? 'libsql' : 'sqlite' });
      }
      if (!['state', 'action'].includes(operation)) return json(res, 404, { error: 'Not found.' });
      if (req.method !== 'POST') return json(res, 405, { error: 'Use POST for registry operations.' });
      if (req.headers.origin) return json(res, 403, { error: 'Browser requests must use the authenticated Edumax edge.' });

      const operator = identity.verify(req.headers['x-bravo-operator']);
      const space = hash(`vendor:${operator}`);
      const body = await readBody(req, 180_000);
      if (operation === 'state') {
        const tenants = reg.list(space, operator);
        await durable(reg); // list() applies scheduled updates and can write.
        return json(res, 200, { tenants, now: now() });
      }
      const result = reg.action(space, body, operator);
      await durable(reg);
      return json(res, 200, result);
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 500;
      const message = [400, 403, 413, 415].includes(status)
        ? error.message
        : status === 503
          ? error.message
          : 'The registry could not answer. Nothing was changed; retry.';
      return json(res, status, { error: message });
    }
  };
}
