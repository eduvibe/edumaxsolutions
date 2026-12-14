// Synchronous read model with asynchronous, atomic libSQL writes.
//
// The registry's transaction callback performs synchronous reads and branches on them, so a
// remote client cannot replace its store with asynchronous reads without changing licensing
// semantics. This adapter loads a snapshot at startup, preserves that read contract, and queues
// each registry transaction as one atomic libSQL batch. The service must await settled() before
// acknowledging a write. Run exactly one process per database: multiple in-memory snapshots can
// diverge and this adapter intentionally does not pretend otherwise.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const CREATE = `CREATE TABLE IF NOT EXISTS records (
  kind TEXT NOT NULL,
  k TEXT NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY (kind, k)
)`;
const keyOf = (kind, key) => `${kind}\0${key}`;
const UPSERT = 'INSERT INTO records VALUES(?,?,?) ON CONFLICT(kind,k) DO UPDATE SET body=excluded.body';

export class LibsqlStore {
  constructor(client, { batchMode = 'write' } = {}) {
    this.client = client;
    this.batchMode = batchMode;
    this.mem = new Map();
    this.txDepth = 0;
    this.buffer = null;
    this.prior = null;
    this.issued = 0;
    this.savedThrough = 0;
    this.failedThrough = 0;
    this.lastError = null;
    this.pending = null;
  }

  async open() {
    await this.client.execute(CREATE);
    const result = await this.client.execute('SELECT kind, k, body FROM records');
    this.mem.clear();
    for (const row of result.rows) this.mem.set(keyOf(row.kind, row.k), String(row.body));
    return this;
  }

  close() {
    this.client.close?.();
  }

  get(kind, key) {
    const body = this.mem.get(keyOf(kind, key));
    return body === undefined ? null : JSON.parse(body);
  }

  all(kind) {
    const prefix = `${kind}\0`;
    const result = [];
    for (const [key, body] of this.mem) if (key.startsWith(prefix)) result.push(JSON.parse(body));
    return result;
  }

  bytes(kind) {
    const prefix = `${kind}\0`;
    let total = 0;
    for (const [key, body] of this.mem) if (key.startsWith(prefix)) total += Buffer.byteLength(body);
    return total;
  }

  put(kind, key, value) {
    const body = JSON.stringify(value);
    this.#write('put', kind, key, body);
    return value;
  }

  del(kind, key) {
    this.#write('del', kind, key, null);
  }

  clear(kind) {
    if (this.txDepth) throw Error('clear() cannot run inside a libSQL transaction.');
    const prefix = `${kind}\0`;
    for (const key of [...this.mem.keys()]) if (key.startsWith(prefix)) this.mem.delete(key);
    this.#queue(() => this.client.execute({ sql: 'DELETE FROM records WHERE kind=?', args: [kind] }));
  }

  #write(operation, kind, key, body) {
    const recordKey = keyOf(kind, key);
    const statement = operation === 'put'
      ? { sql: UPSERT, args: [kind, key, body] }
      : { sql: 'DELETE FROM records WHERE kind=? AND k=?', args: [kind, key] };
    if (this.txDepth) {
      if (!this.prior.has(recordKey)) this.prior.set(recordKey, this.mem.get(recordKey));
      if (operation === 'put') this.mem.set(recordKey, body);
      else this.mem.delete(recordKey);
      this.buffer.push(statement);
      return;
    }
    this.#queue(() => this.client.execute(statement));
    if (operation === 'put') this.mem.set(recordKey, body);
    else this.mem.delete(recordKey);
  }

  #queue(run, rollback) {
    const sequence = ++this.issued;
    const previous = this.pending || Promise.resolve();
    this.pending = previous.then(async () => {
      try {
        await run();
        this.savedThrough = Math.max(this.savedThrough, sequence);
      } catch (error) {
        rollback?.();
        this.failedThrough = Math.max(this.failedThrough, sequence);
        this.lastError = error;
        throw error;
      }
    });
    // Observe the rejection now; settled() rethrows it at the HTTP durability boundary.
    this.pending.catch(() => {});
  }

  async settled() {
    while (this.pending) {
      const pending = this.pending;
      try {
        await pending;
      } finally {
        if (this.pending === pending) this.pending = null;
      }
    }
  }

  health() {
    return this.failedThrough > this.savedThrough
      ? { ok: false, error: this.lastError || Error('a write did not reach the database') }
      : { ok: true };
  }

  tx(callback) {
    if (this.txDepth) throw Error('Nested libSQL transactions are not supported.');
    this.txDepth = 1;
    this.buffer = [];
    this.prior = new Map();
    let value;
    try {
      value = callback();
    } catch (error) {
      this.#rollbackMemory();
      this.txDepth = 0;
      this.buffer = null;
      this.prior = null;
      throw error;
    }
    const statements = this.buffer;
    const before = this.prior;
    this.txDepth = 0;
    this.buffer = null;
    this.prior = null;
    if (statements.length) {
      this.#queue(
        () => this.client.batch(statements, this.batchMode),
        () => {
          for (const [key, oldValue] of before) {
            if (oldValue === undefined) this.mem.delete(key);
            else this.mem.set(key, oldValue);
          }
        },
      );
    }
    return value;
  }

  #rollbackMemory() {
    for (const [key, oldValue] of this.prior) {
      if (oldValue === undefined) this.mem.delete(key);
      else this.mem.set(key, oldValue);
    }
  }
}

// Operator assertion contract for the trusted Edumax auth edge. The edge signs a stable staff
// subject, while the registry derives its own opaque operator hash from the verified identity.
export function operatorIdentity({ secret, now = () => Math.floor(Date.now() / 1000), windowSeconds = 120 } = {}) {
  if (typeof secret !== 'string' || secret.length < 32) {
    throw Error('BRAVO_OPERATOR_SECRET must be a random string of at least 32 characters.');
  }
  const hashOf = (subject) => createHash('sha256')
    .update(`operator:${subject.trim().toLowerCase()}`)
    .digest('hex')
    .slice(0, 48);
  const mac = (value) => createHmac('sha256', secret).update(value).digest('hex');

  return {
    hashOf,
    assertion(subject) {
      const encoded = Buffer.from(String(subject), 'utf8').toString('base64url');
      const issuedAt = String(now());
      const payload = `${encoded}.${issuedAt}`;
      return `${payload}.${mac(payload)}`;
    },
    verify(assertion) {
      const fail = (message) => Object.assign(Error(message), { status: 403 });
      if (typeof assertion !== 'string' || assertion.length > 400) throw fail('Not a signed operator assertion.');
      const parts = assertion.split('.');
      if (parts.length !== 3) throw fail('Not a signed operator assertion.');
      const [encoded, issuedAt, signature] = parts;
      if (!encoded || encoded.length > 400 || !/^[0-9]{1,12}$/.test(issuedAt)) {
        throw fail('Not a signed operator assertion.');
      }
      let subject;
      try {
        subject = Buffer.from(encoded, 'base64url').toString('utf8');
      } catch {
        throw fail('Not a signed operator assertion.');
      }
      if (!subject || subject.length > 200) throw fail('Not a signed operator assertion.');
      if (Math.abs(now() - Number(issuedAt)) > windowSeconds) throw fail('This operator assertion has expired. Sign in again.');
      if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) {
        throw fail('This operator assertion is not signed by the trusted edge.');
      }
      const supplied = Buffer.from(signature, 'hex');
      const expected = Buffer.from(mac(`${encoded}.${issuedAt}`), 'hex');
      if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
        throw fail('This operator assertion is not signed by the trusted edge.');
      }
      return hashOf(subject);
    },
  };
}

export async function openStore(_dir, env = process.env, { loadClient } = {}) {
  const mode = String(env.BRAVO_STORE || 'sqlite').toLowerCase();
  if (mode === 'sqlite') return { mode, store: null, close() {} };
  if (mode !== 'libsql') throw Error(`BRAVO_STORE must be "sqlite" or "libsql", not "${env.BRAVO_STORE}".`);

  const url = env.BRAVO_TURSO_URL || '';
  if (!url) throw Error('Set BRAVO_TURSO_URL when BRAVO_STORE=libsql.');
  if (!/^(libsql|https|wss|file):/.test(url)) throw Error('BRAVO_TURSO_URL must be a libsql:, https:, wss: or file: URL.');
  const remote = !url.startsWith('file:');
  if (remote && (typeof env.BRAVO_TURSO_TOKEN !== 'string' || env.BRAVO_TURSO_TOKEN.length < 20)) {
    throw Error('Set BRAVO_TURSO_TOKEN when BRAVO_STORE=libsql uses a hosted database.');
  }

  let client;
  try {
    // Keep this optional Node-only dependency out of Next's webpack graph. Hosted app routes
    // inject their client loader; standalone registry processes use native Node resolution.
    const module = loadClient ? await loadClient() : await import(/* webpackIgnore: true */ '@libsql/client');
    client = module.createClient(remote
      ? { url, authToken: env.BRAVO_TURSO_TOKEN }
      : { url, ...(env.BRAVO_TURSO_TOKEN ? { authToken: env.BRAVO_TURSO_TOKEN } : {}) });
  } catch (error) {
    throw Error(`BRAVO_STORE=libsql but the libSQL client could not be opened: ${error.message}. Install @libsql/client, or keep BRAVO_STORE=sqlite.`);
  }

  const store = new LibsqlStore(client);
  try {
    await store.open();
  } catch (error) {
    try { client.close?.(); } catch {}
    throw Error(`BRAVO_STORE=libsql but the database could not be read: ${error.message}. The registry will not start against a database it cannot read.`);
  }
  return { mode, store, close: () => store.close() };
}
