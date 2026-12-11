import test from 'node:test';
import assert from 'node:assert/strict';
import { operatorApi } from '../src/operator-api.mjs';
import { operatorIdentity } from '../src/store-libsql.mjs';

const SECRET = 'operator-api-durability-test-secret-at-least-32';
const NOW = 1_800_000_000;

function reply() {
  return {
    status: null,
    headers: null,
    body: '',
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    end(body) { this.body = body; },
  };
}
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((ok, no) => { resolve = ok; reject = no; });
  return { promise, resolve, reject };
}
function request(operation, assertion) {
  return {
    method: 'POST',
    url: `/api/${operation}`,
    headers: { 'x-bravo-operator': assertion, 'content-type': 'application/json' },
  };
}

for (const operation of ['state', 'action']) {
  test(`operator ${operation} waits for writes caused by the request`, async () => {
    const commit = deferred();
    const reg = {
      list: () => [{ id: 'SCH-SYNTHETIC' }],
      action: () => ({ ok: true }),
      settled: () => commit.promise,
      health: () => ({ ok: true }),
    };
    const identity = operatorIdentity({ secret: SECRET, now: () => NOW });
    const handler = operatorApi(reg, { secret: SECRET, now: () => NOW });
    const res = reply();
    let completed = false;
    const pending = handler(request(operation, identity.assertion('staff-123')), res, async () => ({}))
      .then(() => { completed = true; });

    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(completed, false);
    assert.equal(res.status, null);
    commit.resolve();
    await pending;
    assert.equal(res.status, 200);
    assert.equal(res.headers['Cache-Control'], 'no-store');
  });
}

test('operator state returns 503 when applying a due state change cannot commit', async () => {
  const identity = operatorIdentity({ secret: SECRET, now: () => NOW });
  const handler = operatorApi({
    list: () => [{ id: 'SCH-SYNTHETIC' }],
    settled: async () => { throw Error('commit rejected'); },
    health: () => ({ ok: false }),
  }, { secret: SECRET, now: () => NOW });
  const res = reply();
  await handler(request('state', identity.assertion('staff-123')), res, async () => ({}));
  assert.equal(res.status, 503);
  assert.deepEqual(JSON.parse(res.body), { error: 'The registry could not save that. Nothing was changed; retry.' });
});

test('operator API refuses unsigned and browser-origin requests before reading state', async () => {
  let calls = 0;
  const handler = operatorApi({ list: () => { calls++; return []; } }, { secret: SECRET, now: () => NOW });
  const invalid = reply();
  await handler(request('state', 'forged'), invalid, async () => ({}));
  assert.equal(invalid.status, 403);
  assert.equal(calls, 0);

  const browser = reply();
  const req = request('state', 'forged');
  req.headers.origin = 'https://untrusted.example';
  await handler(req, browser, async () => ({}));
  assert.equal(browser.status, 403);
  assert.equal(calls, 0);
});
