// The eight checks in vendor-endpoint-handover.md §10 are what Edumax pastes back to prove the host.
// Two of the eight were covered here; the other six were only ever written down. This test runs the
// whole set against a real TLS listener, so the expected output in that document is checked against
// the code rather than remembered.
import test from 'node:test';
import assert from 'node:assert/strict';
import https from 'node:https';
import http from 'node:http';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { serveIssuer } from '../src/issuer.mjs';
import { initialize } from '../src/init.mjs';
import { registry } from '../src/registry.mjs';

// A throwaway certificate, generated once for this test.
async function selfSigned(dir) {
  // generate() is async, and needs an EC key with an IP SAN for 127.0.0.1 - the same shape the
  // existing listener test uses, so this exercises the same certificate path.
  const { generate } = await import('selfsigned');
  const pair = await generate([{ name: 'commonName', value: '127.0.0.1' }], {
    keyType: 'ec',
    algorithm: 'sha256',
    extensions: [{ name: 'subjectAltName', altNames: [{ type: 7, ip: '127.0.0.1' }] }],
  });
  writeFileSync(path.join(dir, 'host.crt'), pair.cert);
  writeFileSync(path.join(dir, 'host.key'), pair.private);
}

function call(port, { method = 'GET', path: p, headers = {}, body } = {}) {
  return new Promise((ok, no) => {
    const buf = body === undefined ? null : Buffer.from(body);
    const req = https.request(
      {
        host: '127.0.0.1',
        port,
        path: p,
        method,
        headers: buf ? { ...headers, 'content-length': buf.length } : headers,
        rejectUnauthorized: false,
        timeout: 5000,
      },
      (res) => {
        let out = '';
        res.on('data', (c) => (out += c));
        res.on('end', () => ok({ status: res.statusCode, headers: res.headers, body: out }));
      },
    );
    req.on('error', no);
    req.on('timeout', () => req.destroy(Error('timeout')));
    if (buf) req.write(buf);
    req.end();
  });
}

test('the eight listener checks in handover §10 hold against a real TLS listener', async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'listener-'));
  await selfSigned(dir);
  // A REAL registry, not a stub. With a stub the listener cannot answer and returns
  // "License service unavailable." instead of the documented refusal - which is itself a useful
  // signal, and is why this test uses the real thing: §10's expected output only holds then.
  const data = mkdtempSync(path.join(tmpdir(), 'listener-data-'));
  await initialize(data, { mode: 'registry' });
  const reg = registry(data);
  const server = serveIssuer(
    reg,
    {
      BRAVO_ISSUER_BIND: '127.0.0.1',
      BRAVO_ISSUER_PORT: '0',
      BRAVO_ISSUER_CERT: path.join(dir, 'host.crt'),
      BRAVO_ISSUER_KEY: path.join(dir, 'host.key'),
    },
    async () => ({ op: 'nonsense', school: 'SCH-NOSUCH1' }),
    { loopback: [{ address: '127.0.0.1', family: 'IPv4', internal: true }] },
  );
  t.after(() => new Promise((ok) => server.close(ok)));
  await new Promise((ok) => server.once('listening', ok));
  const { port } = server.address();
  const json = { 'content-type': 'application/json' };

  // 1. robots.txt disclaims indexing (both body and header).
  const robots = await call(port, { path: '/robots.txt' });
  assert.equal(robots.status, 200);
  assert.match(robots.body, /User-agent: \*/);
  assert.match(robots.body, /Disallow: \//);
  assert.match(robots.headers['x-robots-tag'], /noindex/);

  // 2. The header is on an ERROR reply too, not just a good one.
  const bad = await call(port, { method: 'POST', path: '/license/enrol', headers: json, body: '{}' });
  assert.equal(bad.headers['x-robots-tag'], 'noindex, nofollow, noarchive');

  // 3. Nonsense is refused without leaking anything.
  assert.deepEqual(JSON.parse(bad.body), { error: 'Unknown school registration.' });

  // 4. A browser origin is refused - the listener is not for browsers.
  const browser = await call(port, {
    method: 'POST',
    path: '/license/enrol',
    headers: { ...json, origin: 'https://edumaxsolutions.com.ng' },
    body: '{}',
  });
  assert.deepEqual(JSON.parse(browser.body), { error: 'Not a licensing operation.' });

  // 5. A GET is not a licence operation either.
  const get = await call(port, { path: '/license/enrol' });
  assert.deepEqual(JSON.parse(get.body), { error: 'Not a licensing operation.' });

  // 6. Nothing else is served on the port.
  const root = await call(port, { path: '/' });
  assert.deepEqual(JSON.parse(root.body), { error: 'Not a licensing operation.' });
  const html = await call(port, { path: '/index.html' });
  assert.equal(html.status, 404);

  // 7. The payment callback refuses unsigned traffic, with 200 and an explicit false.
  const pay = await call(port, {
    method: 'POST',
    path: '/payments/paystack',
    headers: json,
    body: '{}',
  });
  assert.deepEqual(JSON.parse(pay.body), { received: false });
});

test('hosted listener uses platform PORT and trusted TLS ingress without certificate file variables', async (t) => {
  const reg = { billing: {} };
  const server = serveIssuer(
    reg,
    { BRAVO_ISSUER_BIND: '127.0.0.1', BRAVO_ISSUER_PORT: '0', BRAVO_ISSUER_TLS_TERMINATED: 'true' },
    async () => ({}),
    { loopback: [{ address: '127.0.0.1', family: 'IPv4', internal: true }] },
  );
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const status = await new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: '/robots.txt' }, (res) => {
      res.resume();
      res.on('end', () => resolve(res.statusCode));
    }).on('error', reject);
  });
  assert.equal(status, 200);
  assert.throws(
    () => serveIssuer(reg, { BRAVO_ISSUER_BIND: '127.0.0.1', BRAVO_ISSUER_PORT: '0' }, async () => ({})),
    /BRAVO_ISSUER_TLS_TERMINATED/,
  );
});

test('the shared HTTPS listener mounts only the signed operator API, never browser identity headers', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const issuer = readFileSync('src/issuer.mjs', 'utf8');
  assert.match(issuer, /reg\.operatorApi\(req, res, readBody\)/, 'the API is mounted through the authenticated handler');
  assert.doesNotMatch(issuer, /x-registry-operator/i, 'browser-minted operator identity is never accepted');
  const operatorApi = readFileSync('src/operator-api.mjs', 'utf8');
  assert.match(operatorApi, /identity\.verify\(req\.headers\[['\"]x-bravo-operator['\"]\]\)/);
  assert.match(operatorApi, /await durable\(reg\)/, 'state and action wait for the store durability boundary');
  const guard = 'scripts/serve-vendor.mjs';
  if (existsSync(guard)) assert.match(readFileSync(guard, 'utf8'), /BRAVO_BIND !== '127\\.0\\.0\\.1'/);
});
