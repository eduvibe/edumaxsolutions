// Production dashboard asset host. Unlike serve-dashboard.mjs, this serves no synthetic data.
// The browser calls this same origin; the server forwards only the three allowlisted API paths
// to Edumax's authenticated edge, preserving the staff bearer token and stripping browser identity
// headers. The Edumax edge then validates the token and signs the operator assertion for registry.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.BRAVO_DASHBOARD_PORT || process.env.PORT || 4320);
const bind = process.env.BRAVO_DASHBOARD_BIND || '0.0.0.0';
const edgeOrigin = process.env.BRAVO_EDUMAX_EDGE_ORIGIN || 'https://www.edumaxsolutions.com.ng';
const allowedApi = new Set(['app', 'state', 'action']);
const assets = new Map([
  ['/dashboard.js', ['dist/dashboard.js', 'text/javascript; charset=utf-8']],
  ['/app.css', ['dist/dashboard.css', 'text/css; charset=utf-8']],
  ['/bravo.png', ['web/brand/bravo.png', 'image/png']],
  ['/desk.jpg', ['web/art/desk.jpg', 'image/jpeg']],
  ['/campus.jpg', ['web/art/campus.jpg', 'image/jpeg']],
]);
const security = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};

function parseEdgeOrigin(value) {
  let url;
  try { url = new URL(value); } catch { throw Error('BRAVO_EDUMAX_EDGE_ORIGIN must be an HTTPS origin.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw Error('BRAVO_EDUMAX_EDGE_ORIGIN must be an HTTPS origin without a path or credentials.');
  }
  return url;
}

const edge = parseEdgeOrigin(edgeOrigin);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Configure a valid BRAVO_DASHBOARD_PORT.');

async function sendJson(res, status, text) {
  res.writeHead(status, { ...security, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(text);
}

async function readLimited(req, limit = 180_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(Error('Request is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function proxyApi(req, res, operation) {
  const method = operation === 'app' ? 'GET' : 'POST';
  if (req.method !== method) return sendJson(res, 405, JSON.stringify({ error: 'Method not allowed.' }));
  const authorization = req.headers.authorization;
  if (operation !== 'app' && (typeof authorization !== 'string' || !/^Bearer\s+\S+$/i.test(authorization))) {
    return sendJson(res, 401, JSON.stringify({ error: 'Staff access is required.' }));
  }
  if (operation !== 'app' && req.headers['content-type']?.split(';')[0] !== 'application/json') {
    return sendJson(res, 415, JSON.stringify({ error: 'Expected a JSON request.' }));
  }

  let body;
  try {
    body = operation === 'app' ? undefined : await readLimited(req);
  } catch (error) {
    return sendJson(res, error.status || 413, JSON.stringify({ error: error.message || 'Request is too large.' }));
  }

  const target = new URL(`/api/bravo/registry/${operation}`, edge);
  const headers = new Headers({ accept: 'application/json' });
  if (operation !== 'app') {
    headers.set('authorization', authorization);
    headers.set('content-type', 'application/json');
  }
  // Deliberately do not forward cookies, Origin, X-Bravo-Operator, workspace or arbitrary headers.
  try {
    const upstream = await fetch(target, {
      method,
      headers,
      ...(body ? { body } : {}),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
    const responseText = await upstream.text();
    let json;
    try { json = JSON.stringify(JSON.parse(responseText)); }
    catch { return sendJson(res, 503, JSON.stringify({ error: 'The Edumax edge returned an invalid response.' })); }
    return sendJson(res, upstream.status, json);
  } catch {
    return sendJson(res, 503, JSON.stringify({ error: 'The Edumax authentication edge could not be reached.' }));
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://dashboard.invalid');
    const routeMatch = url.pathname.match(/^\/api\/bravo\/registry\/([^/]+)$/);
    if (routeMatch && allowedApi.has(routeMatch[1])) return await proxyApi(req, res, routeMatch[1]);
    if (url.pathname.startsWith('/api/')) return sendJson(res, 404, JSON.stringify({ error: 'Not found.' }));
    if (url.pathname === '/robots.txt') {
      res.writeHead(200, { ...security, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end('User-agent: *\nDisallow: /\n');
    }
    const asset = assets.get(url.pathname);
    const page = url.pathname === '/' || !path.extname(url.pathname);
    if (!asset && !page) {
      res.writeHead(404, { ...security, 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found.');
    }
    const [relativePath, contentType] = asset || ['index.html', 'text/html; charset=utf-8'];
    const file = path.join(here, relativePath);
    const content = await readFile(file);
    res.writeHead(200, {
      ...security,
      'Content-Type': contentType,
      'Cache-Control': asset ? 'no-cache' : 'no-store',
    });
    return res.end(content);
  } catch (error) {
    const missing = error?.code === 'ENOENT';
    res.writeHead(missing ? 503 : 500, { ...security, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(missing ? 'Dashboard build assets are missing. Run the dashboard build first.' : 'Dashboard request failed.');
  }
});

server.listen(port, bind, () => console.log(`Bravo Central dashboard host listening on ${bind}:${port}`));
