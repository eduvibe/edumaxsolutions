import test from 'node:test';
import assert from 'node:assert/strict';
import https from 'node:https';
import { createPublicKey } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { access, holdCredit, verifyLease } from '../src/core.mjs';
import { initialize } from '../src/init.mjs';
import { issuerClient, issuerClientFromEnv, serveIssuer } from '../src/issuer.mjs';
import { operatorApi } from '../src/operator-api.mjs';
import { registry } from '../src/registry.mjs';
import { operatorIdentity } from '../src/store-libsql.mjs';
import { readLicenseKey } from '../src/license-key.mjs';
import { PRODUCT } from '../shared/product.mjs';

const SCHOOL = 'SCH-E2EFLOW01';
const SERVER = 'DEVSRV-E2E-FLOW';
const CREDENTIAL = 'e2e-school-registration-secret-0123456789';
const OPERATOR_SECRET = 'e2e-operator-secret-with-more-than-thirty-two-characters';

async function certificate(dir) {
  const { generate } = await import('selfsigned');
  const pair = await generate([{ name: 'commonName', value: '127.0.0.1' }], {
    keyType: 'ec',
    algorithm: 'sha256',
    extensions: [{ name: 'subjectAltName', altNames: [{ type: 7, ip: '127.0.0.1' }] }],
  });
  const cert = path.join(dir, 'registry.crt');
  const key = path.join(dir, 'registry.key');
  writeFileSync(cert, pair.cert);
  writeFileSync(key, pair.private);
  return { cert, ca: Buffer.from(pair.cert) };
}

function readBody(req, max) {
  return new Promise((resolve, reject) => {
    if (req.method !== 'POST' || req.headers['content-type']?.split(';')[0] !== 'application/json') {
      return reject(Object.assign(Error('Expected a JSON action.'), { status: 415 }));
    }
    if (Number(req.headers['content-length'] || 0) > max) {
      req.resume();
      return reject(Object.assign(Error('Document exceeds the size limit.'), { status: 413 }));
    }
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > max) {
        req.resume();
        reject(Object.assign(Error('Document exceeds the size limit.'), { status: 413 }));
      } else chunks.push(chunk);
    });
    req.on('error', () => reject(Object.assign(Error('Invalid JSON action.'), { status: 400 })));
    req.on('end', () => {
      try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('not an object');
        resolve(value);
      } catch {
        reject(Object.assign(Error('Invalid JSON action.'), { status: 400 }));
      }
    });
  });
}

function dashboardRequest(port, assertion, route, body, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const payload = Buffer.from(JSON.stringify(body));
    const req = https.request({
      host: '127.0.0.1',
      port,
      path: `/api/${route}`,
      method: 'POST',
      ca: dashboardRequest.ca,
      headers: {
        'content-type': 'application/json',
        'content-length': payload.length,
        'x-bravo-operator': assertion,
        ...extraHeaders,
      },
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) });
        } catch (error) {
          reject(error);
        }
      });
    });
    req.on('error', reject);
    req.end(payload);
  });
}

test('real school HTTPS client and authenticated dashboard API agree on one registry', async (t) => {
  const tlsDir = mkdtempSync(path.join(tmpdir(), 'bravo-e2e-tls-'));
  const dataDir = mkdtempSync(path.join(tmpdir(), 'bravo-e2e-data-'));
  const { cert, ca } = await certificate(tlsDir);
  dashboardRequest.ca = ca;

  let now = Date.UTC(2027, 0, 15) / 1000;
  let charge = 4000;
  const invoices = new Map();
  const payments = {
    options: {
      currency: 'NGN',
      prices: { termly: 2_500_000, yearly: 7_000_000 },
      online: true,
      bank: null,
      channels: ['email'],
      test: true,
    },
    mode: 'test',
    realm: 'test',
    signature: () => true,
    initialize: async (invoice) => {
      invoices.set(invoice.id, invoice);
      return `https://checkout.paystack.com/${invoice.id}`;
    },
    verify: async (reference) => {
      const invoice = invoices.get(reference);
      assert.ok(invoice, 'only a registry-created invoice can be verified');
      charge += 1;
      return {
        status: 'success',
        reference,
        currency: invoice.currency,
        amount: invoice.amount,
        domain: invoice.mode,
        id: charge,
        metadata: {
          product: PRODUCT,
          school: invoice.school,
          server: invoice.server,
          order: reference,
          plan: invoice.plan,
        },
      };
    },
    send: async () => {},
  };

  await initialize(dataDir, { mode: 'registry' });
  const reg = registry(dataDir, { payments, clock: () => now });
  const identity = operatorIdentity({ secret: OPERATOR_SECRET, now: () => now });
  reg.operatorApi = operatorApi(reg, { secret: OPERATOR_SECRET, now: () => now });
  const server = serveIssuer(reg, {
    BRAVO_ISSUER_BIND: '127.0.0.1',
    BRAVO_ISSUER_PORT: '0',
    BRAVO_ISSUER_CERT: cert,
    BRAVO_ISSUER_KEY: path.join(tlsDir, 'registry.key'),
  }, readBody, { loopback: [{ address: '127.0.0.1', family: 'IPv4', internal: true }] });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    reg.close();
    rmSync(tlsDir, { recursive: true, force: true });
    rmSync(dataDir, { recursive: true, force: true });
    delete dashboardRequest.ca;
  });
  await new Promise((resolve) => server.once('listening', resolve));

  const port = server.address().port;
  const school = issuerClientFromEnv({ BRAVO_ISSUER_URL: `https://127.0.0.1:${port}` }, ca);
  const publicKey = createPublicKey(readFileSync(path.join(dataDir, 'registry.public.pem')));
  const dashboard = async (route, body, extra) =>
    dashboardRequest(port, identity.assertion('staff-e2e-1'), route, body, extra);

  // Dashboard issuance reaches the real registry over the authenticated operator API.
  const issuedResponse = await dashboard('action', {
    op: 'register',
    product: SCHOOL,
    name: 'End-to-End Test School',
    plan: 'termly',
    start: now,
    seats: 25,
  });
  assert.equal(issuedResponse.status, 200);
  const issued = issuedResponse.body;
  assert.match(issued.key, /^BRAVO-A1-/);

  // The school-server client makes a real certificate-verified HTTPS request, redeems the key,
  // and verifies the registry's Ed25519 lease. The dashboard then reads the same school record.
  const binding = { school: SCHOOL, server: SERVER, credential: CREDENTIAL };
  const enrollment = await school('enrol', { ...binding, key: issued.key });
  const firstLease = verifyLease(enrollment.envelope, publicKey, { id: SCHOOL, server: SERVER, floor: 0 }, now);
  assert.equal(firstLease.status, 'active');
  assert.equal(firstLease.seats, 25);
  let state = await dashboard('state', {});
  assert.equal(state.status, 200);
  let schoolRecord = state.body.tenants.find((tenant) => tenant.id === SCHOOL);
  assert.equal(schoolRecord.status, 'active');
  assert.equal(schoolRecord.server, SERVER);
  assert.equal(schoolRecord.seats, firstLease.seats);

  // Run an online renewal through the actual school HTTPS API using a deterministic provider
  // fake. This proves invoice matching and signed-term propagation, not a live Paystack charge.
  now = firstLease.paid - 14 * 86400;
  const renewalRequest = {
    product: PRODUCT,
    ...binding,
    method: 'online',
    plan: 'yearly',
    contact: 'bursar@example.test',
    channel: 'email',
    amount: payments.options.prices.yearly,
    currency: 'NGN',
    previous: null,
  };
  const checkout = await school('billing-start', renewalRequest);
  assert.match(checkout.checkout, /^https:\/\/checkout\.paystack\.com\//);
  const waiting = verifyLease(checkout.envelope, publicKey, {
    id: SCHOOL, server: SERVER, floor: firstLease.revision,
  }, now);
  assert.equal(waiting.paid, firstLease.paid);
  assert.equal(waiting.renewal.status, 'Awaiting payment');

  const paid = await school('billing-check', { ...renewalRequest, request: checkout.order });
  const paidLease = verifyLease(paid.envelope, publicKey, {
    id: SCHOOL, server: SERVER, floor: waiting.revision,
  }, now);
  assert.equal(paidLease.renewal.status, 'Scheduled');
  assert.ok(paidLease.renewal.paidThrough > firstLease.paid);
  state = await dashboard('state', {});
  assert.equal(state.status, 200, JSON.stringify(state.body));
  assert.ok(Array.isArray(state.body.tenants), JSON.stringify(state.body));
  schoolRecord = state.body.tenants.find((tenant) => tenant.id === SCHOOL);
  assert.equal(schoolRecord.renewal.status, 'Scheduled');
  assert.equal(schoolRecord.renewal.paidThrough, paidLease.renewal.paidThrough);

  // A hold is reflected in both the operator view and the signed lease; resuming after two
  // days returns the same whole days in the lease for the school to credit exactly once.
  assert.equal((await dashboard('action', { op: 'hold', school: SCHOOL, reason: 'E2E hold test' })).status, 200);
  const held = verifyLease((await school('refresh', binding)).envelope, publicKey, {
    id: SCHOOL, server: SERVER, floor: paidLease.revision,
  }, now);
  assert.equal(held.status, 'expired');
  assert.equal(held.holdSince, now);
  state = await dashboard('state', {});
  assert.equal(state.body.tenants.find((tenant) => tenant.id === SCHOOL).status, 'held');

  now += 2 * 86400;
  assert.equal((await dashboard('action', { op: 'resume', school: SCHOOL })).status, 200);
  const resumed = verifyLease((await school('refresh', binding)).envelope, publicKey, {
    id: SCHOOL, server: SERVER, floor: held.revision,
  }, now);
  assert.equal(resumed.holdFrom, held.holdSince);
  assert.equal(resumed.holdUntil, now);
  const credited = holdCredit(resumed, { start: firstLease.issued, end: firstLease.paid });
  assert.equal(credited.end, firstLease.paid + 2 * 86400);

  // A school with a valid signed term remains usable if a separate registry request times out.
  // This unreachable local port is an intentional fault injection, not a production endpoint.
  const unreachablePort = port === 65535 ? port - 1 : port + 1;
  const disconnectedSchool = issuerClient(`https://127.0.0.1:${unreachablePort}`, ca);
  await assert.rejects(() => disconnectedSchool('refresh', binding), (error) => error.status === 503);
  const offline = access({ server: SERVER, license: readLicenseKey(issued.key, publicKey), offline: true }, publicKey, now);
  assert.equal(offline.status, 'offline-valid');
  assert.equal(offline.open, true);

  // Revocation is a signed state change that the school receives as a valid lease response;
  // it is distinct from an outage and prevents further renewal.
  assert.equal((await dashboard('action', { op: 'revoke', school: SCHOOL })).status, 200);
  const revoked = verifyLease((await school('refresh', binding)).envelope, publicKey, {
    id: SCHOOL, server: SERVER, floor: resumed.revision,
  }, now);
  assert.equal(revoked.status, 'revoked');
  await assert.rejects(() => school('renewal-request', { ...binding, plan: 'termly', previous: null }), /revoked/);

  // A browser cannot use the vendor API directly even with an otherwise valid assertion.
  const browser = await dashboard('state', {}, { origin: 'https://dashboard.example.test' });
  assert.equal(browser.status, 403);
});
