import test from 'node:test';
import assert from 'node:assert/strict';
import { licenseApi, paymentWebhook } from '../src/issuer.mjs';

function response() {
  return {
    headers: null,
    status: null,
    body: '',
    writeHead(status, headers) {
      this.status = status;
      this.headers = headers;
    },
    end(body) {
      this.body = body;
    },
  };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((ok, no) => {
    resolve = ok;
    reject = no;
  });
  return { promise, resolve, reject };
}

test('license API does not acknowledge a successful write before the store settles', async () => {
  const commit = deferred();
  const reg = {
    internal: () => ({ accepted: true }),
    settled: () => commit.promise,
    health: () => ({ ok: true }),
  };
  const handler = licenseApi(reg, async () => ({ school: 'SCH-TEST0001' }));
  const res = response();
  let completed = false;
  const pending = handler({
    method: 'POST',
    url: '/license/refresh',
    headers: { 'content-type': 'application/json' },
    socket: { remoteAddress: '127.0.0.1' },
  }, res).then(() => { completed = true; });

  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(completed, false);
  assert.equal(res.status, null);
  commit.resolve();
  await pending;
  assert.equal(res.status, 200);
  assert.deepEqual(JSON.parse(res.body), { accepted: true });
});

test('license API returns 503 when a commit fails instead of returning success', async () => {
  const reg = {
    internal: () => ({ accepted: true }),
    settled: async () => { throw Error('database unavailable'); },
    health: () => ({ ok: false }),
  };
  const handler = licenseApi(reg, async () => ({ school: 'SCH-TEST0001' }));
  const res = response();
  await handler({
    method: 'POST',
    url: '/license/refresh',
    headers: { 'content-type': 'application/json' },
    socket: { remoteAddress: '127.0.0.1' },
  }, res);
  assert.equal(res.status, 503);
  assert.deepEqual(JSON.parse(res.body), { error: 'License service unavailable.' });
});

test('Paystack webhook waits for the verified payment grant to settle', async () => {
  const commit = deferred();
  let verified = false;
  const billing = {
    signature: () => true,
    verifyPayment: async (reference) => {
      assert.equal(reference, 'REN-0123456789ABCDEF');
      verified = true;
    },
  };
  const durability = { settled: () => commit.promise, health: () => ({ ok: true }) };
  const req = {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'content-length': '75',
      'x-paystack-signature': 'verified',
    },
    iterator: async function* () {
      yield Buffer.from(JSON.stringify({ event: 'charge.success', data: { reference: 'REN-0123456789ABCDEF' } }));
    },
    resume() {},
  };
  const res = response();
  let completed = false;
  const pending = paymentWebhook(billing, req, res, durability).then(() => { completed = true; });

  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(verified, true);
  assert.equal(completed, false);
  assert.equal(res.status, null);
  commit.resolve();
  await pending;
  assert.equal(res.status, 200);
  assert.deepEqual(JSON.parse(res.body), { received: true });
});

test('Paystack webhook returns retryable failure when its payment commit fails', async () => {
  const billing = { signature: () => true, verifyPayment: async () => {} };
  const durability = { settled: async () => { throw Error('database unavailable'); }, health: () => ({ ok: false }) };
  const req = {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'content-length': '75',
      'x-paystack-signature': 'verified',
    },
    iterator: async function* () {
      yield Buffer.from(JSON.stringify({ event: 'charge.success', data: { reference: 'REN-0123456789ABCDEF' } }));
    },
    resume() {},
  };
  const res = response();
  await paymentWebhook(billing, req, res, durability);
  assert.equal(res.status, 503);
  assert.deepEqual(JSON.parse(res.body), { received: false });
});
