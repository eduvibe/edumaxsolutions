// A loopback host for the transferred dashboard, with DEMO state.
//
// This is not the production listener: src/issuer.mjs is. This file exists so that `cd
// dashboard && npm run build && npm run serve` shows the operator screen without a registry
// directory, a signing key or a payment account. It answers the four routes the dashboard's
// transport calls, from memory, and says so in every response header it can.
//
// It binds 127.0.0.1 only. A vendor dashboard has no business on a public interface, and the
// real one is reached through /robots.txt-denied TLS on the registry's own port.
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const port = Number(process.env.BRAVO_DASHBOARD_PORT || 4320);
const bundle = path.join(here, 'dist/dashboard.js');

if (!existsSync(bundle))
  throw Error('Run `npm run build` first: dist/dashboard.js does not exist.');

const NOW = 1796342400; // 2026-12-04T00:00:00Z, the same instant the published vectors use.
// Two synthetic schools: one paid, one revoked. They are the states an operator must be able to
// tell apart at a glance, and neither is a real school.
const TENANTS = [
  {
    id: 'SCH-TEST0001', name: 'Synthetic Grammar School', status: 'active', registered: true,
    server: 'DEVSRV-TEST', servers: ['DEVSRV-TEST'], created: NOW, paid: 1806796800,
    plan: 'termly', keyState: 'Redeemed', lastCheck: NOW, reconciliation: [],
    events: [{ id: 'EV-TEST000000000001', at: NOW, actor: 'Registry', label: 'School claimed its product ID', detail: 'SCH-TEST0001' }],
  },
  {
    id: 'SCH-TEST0002', name: 'Second Synthetic School', status: 'revoked', registered: true,
    server: 'DEVSRV-TEST2', servers: ['DEVSRV-TEST2'], created: NOW - 86400, paid: NOW + 86400,
    plan: 'yearly', keyState: 'Revoked', lastCheck: NOW, reconciliation: [],
    events: [{ id: 'EV-TEST000000000002', at: NOW, actor: 'Registry operator', label: 'Registration revoked', detail: 'SCH-TEST0002' }],
  },
];

const json = (res, code, body) => {
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Bravo-Demo': 'synthetic state, not a registry',
  });
  res.end(JSON.stringify(body));
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const r = url.pathname;
  if (r === '/api/app')
    return json(res, 200, { role: 'vendor', hostedIssuer: true, demo: true, version: '0.22.1-transfer' });
  if (r === '/api/state') return json(res, 200, { tenants: TENANTS, now: NOW });
  if (r === '/api/action')
    return json(res, 403, {
      error: 'This demo host is read-only. Actions are served by the registry in licensing/.',
      demo: true,
    });
  if (r === '/robots.txt') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    return res.end('User-agent: *\nDisallow: /\n');
  }
  if (r === '/' || r === '/schools' || r === '/keys' || r === '/activity') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(readFileSync(path.join(here, 'index.html')));
  }
  // The same flat asset map the registry process uses (src/service.mjs): the page's URLs do not
  // depend on where a file sits in the tree, so nothing here has to be rewritten per host.
  const assets = {
    '/dashboard.js': ['dist/dashboard.js', 'text/javascript'],
    '/app.css': ['dist/dashboard.css', 'text/css'],
    '/bravo.png': ['web/brand/bravo.png', 'image/png'],
    '/desk.jpg': ['web/art/desk.jpg', 'image/jpeg'],
    '/campus.jpg': ['web/art/campus.jpg', 'image/jpeg'],
  };
  const hit = assets[r];
  if (!hit) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }
  const file = path.join(here, hit[0]);
  if (!existsSync(file)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end(`Run \`npm run build\` first: ${hit[0]} does not exist.`);
  }
  res.writeHead(200, { 'Content-Type': hit[1], 'Cache-Control': 'no-store' });
  return res.end(readFileSync(file));
});
server.listen(port, '127.0.0.1', () =>
  console.log(`Demo dashboard on http://127.0.0.1:${port} (synthetic state, read-only)`),
);
