import test from 'node:test';
import assert from 'node:assert/strict';
import { LibsqlStore, openStore, operatorIdentity } from '../src/store-libsql.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let libsql;
try { libsql = require('@libsql/client'); } catch {}

class FakeClient {
  constructor(rows = new Map()) {
    this.rows = rows;
    this.batches = [];
    this.failBatch = false;
  }
  async execute(statement) {
    if (typeof statement === 'string') {
      if (statement.startsWith('SELECT kind, k, body')) {
        return { rows: [...this.rows].map(([key, body]) => {
          const split = key.indexOf('\0');
          return { kind: key.slice(0, split), k: key.slice(split + 1), body };
        }) };
      }
      return { rows: [] };
    }
    this.apply(this.rows, statement);
    return { rows: [] };
  }
  async batch(statements, mode) {
    this.batches.push({ statements, mode });
    if (this.failBatch) throw Error('injected commit failure');
    const next = new Map(this.rows);
    for (const statement of statements) this.apply(next, statement);
    this.rows.clear();
    for (const [key, value] of next) this.rows.set(key, value);
    return [];
  }
  apply(rows, statement) {
    if (statement.sql.startsWith('INSERT INTO records')) {
      const [kind, key, body] = statement.args;
      rows.set(`${kind}\0${key}`, body);
    } else if (statement.sql.startsWith('DELETE FROM records WHERE kind=? AND k=?')) {
      rows.delete(`${statement.args[0]}\0${statement.args[1]}`);
    } else if (statement.sql.startsWith('DELETE FROM records WHERE kind=?')) {
      const prefix = `${statement.args[0]}\0`;
      for (const key of [...rows.keys()]) if (key.startsWith(prefix)) rows.delete(key);
    }
  }
}

test('libSQL store preserves synchronous reads and sends one atomic batch per tx', async () => {
  const client = new FakeClient();
  const store = await new LibsqlStore(client).open();
  const result = store.tx(() => {
    store.put('tenant', 'SCH-TEST0001', { id: 'SCH-TEST0001', status: 'active' });
    store.put('tenant', 'SCH-TEST0002', { id: 'SCH-TEST0002', status: 'held' });
    assert.equal(store.get('tenant', 'SCH-TEST0001').status, 'active');
    assert.equal(store.all('tenant').length, 2);
    return 'transaction result';
  });
  assert.equal(result, 'transaction result');
  await store.settled();
  assert.equal(client.batches.length, 1);
  assert.equal(client.batches[0].statements.length, 2);
  assert.equal(client.batches[0].mode, 'write');
  assert.equal(store.health().ok, true);

  const reopened = await new LibsqlStore(client).open();
  assert.equal(reopened.get('tenant', 'SCH-TEST0002').status, 'held');
  assert.ok(reopened.bytes('tenant') > 0);
});

test('failed transaction commit rolls the in-memory snapshot back and reports unhealthy', async () => {
  const client = new FakeClient();
  const store = await new LibsqlStore(client).open();
  store.put('tenant', 'SCH-OLD', { value: 'before' });
  await store.settled();
  client.failBatch = true;

  store.tx(() => {
    store.put('tenant', 'SCH-OLD', { value: 'after' });
    store.put('tenant', 'SCH-NEW', { value: 'new' });
  });
  await assert.rejects(store.settled(), /injected commit failure/);
  assert.deepEqual(store.get('tenant', 'SCH-OLD'), { value: 'before' });
  assert.equal(store.get('tenant', 'SCH-NEW'), null);
  assert.equal(store.health().ok, false);
});

test('operator assertions are short-lived, signed, and bind dots safely in staff subjects', () => {
  let now = 1_800_000_000;
  const identity = operatorIdentity({ secret: 'a sufficiently long test secret for assertions', now: () => now });
  const assertion = identity.assertion('staff.person@example.com');
  assert.equal(identity.verify(assertion), identity.hashOf('staff.person@example.com'));
  assert.throws(() => identity.verify(assertion + 'x'), { status: 403 });
  now += 121;
  assert.throws(() => identity.verify(assertion), /expired/);
});

test('openStore fails closed for missing hosted Turso credentials and keeps SQLite default', async () => {
  const local = await openStore('/tmp/not-used', {});
  assert.equal(local.mode, 'sqlite');
  assert.equal(local.store, null);

  await assert.rejects(openStore('/tmp/not-used', { BRAVO_STORE: 'libsql' }), /BRAVO_TURSO_URL/);
  await assert.rejects(
    openStore('/tmp/not-used', { BRAVO_STORE: 'libsql', BRAVO_TURSO_URL: 'libsql://example.turso.io' }, {
      loadClient: async () => ({ createClient: () => { throw Error('should not create'); } }),
    }),
    /BRAVO_TURSO_TOKEN/,
  );
});

test('openStore calls its injected client loader once and the real adapter round-trips data', { skip: !libsql && 'install @libsql/client to run this integration check' }, async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'open-store-loader-'));
  const env = {
    BRAVO_STORE: 'libsql',
    BRAVO_TURSO_URL: 'file:' + path.join(dir, 'registry.db'),
  };
  let loaderCalls = 0;
  let first;
  let reopened;
  try {
    first = await openStore(dir, env, {
      loadClient: async () => {
        loaderCalls += 1;
        return libsql;
      },
    });
    assert.equal(loaderCalls, 1);
    assert.ok(first.store instanceof LibsqlStore);
    first.store.put('loader-contract', 'persisted', { version: 1, status: 'active' });
    await first.store.settled();
    first.close();
    first = null;

    loaderCalls = 0;
    reopened = await openStore(dir, env, {
      loadClient: async () => {
        loaderCalls += 1;
        return libsql;
      },
    });
    assert.equal(loaderCalls, 1);
    assert.ok(reopened.store instanceof LibsqlStore);
    assert.deepEqual(reopened.store.get('loader-contract', 'persisted'), { version: 1, status: 'active' });
  } finally {
    first?.close();
    reopened?.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
