// A minimal licensing listener for the integration handoff.
//
// This file is NEW for the transfer and does not exist in the Bravo Central repository. It
// exists so that `licensing/` can be started and exercised on its own: the repository's own
// entry point (`scripts/serve-vendor.mjs` -> `src/service.mjs`) also mounts the school office,
// the student gateway and the operator dashboard, and pulling that in would mean shipping the
// whole exam product - which this handoff deliberately does not do.
//
// It mounts exactly what the hosted vendor must expose, using the real modules unchanged:
//   - src/init.mjs        bootstraps the registry directory (signing pair, loopback TLS)
//   - src/registry.mjs    the tenant/invoice/outbox store and the nine operations
//   - src/issuer.mjs      /license/*, /payments/paystack, /robots.txt and the signed /api/* handler
//   - src/operator-api.mjs verifies the Edumax-signed operator identity and awaits state/action writes
//   - src/store-libsql.mjs chooses the configured database before the listener starts
//   - src/registry-billing.mjs  the 5-second delivery drain
//
// The dashboard UI is served separately by `dashboard/serve-hosted.mjs`. Its API proxy reaches
// the Edumax auth edge, which validates staff sessions and signs assertions for this service.
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { initialize } from './src/init.mjs';
import { registry } from './src/registry.mjs';
import { serveIssuer } from './src/issuer.mjs';
import { need } from './src/core.mjs';
import { openStore } from './src/store-libsql.mjs';
import { operatorApi } from './src/operator-api.mjs';

// The same body reader src/service.mjs uses, with the same messages and limits. The licensing
// listener caps bodies at 4 KB; nothing about a licence request is large.
function readBody(req, max) {
  return new Promise((resolve, reject) => {
    if (
      req.method !== 'POST' ||
      req.headers['content-type']?.split(';')[0] !== 'application/json'
    )
      return reject(Object.assign(Error('Expected a JSON action.'), { status: 415 }));
    if (Number(req.headers['content-length'] || 0) > max) {
      req.resume();
      return reject(Object.assign(Error('Document exceeds the size limit.'), { status: 413 }));
    }
    const chunks = [];
    let size = 0;
    req.on('data', (b) => {
      size += b.length;
      if (size > max) {
        req.resume();
        reject(Object.assign(Error('Document exceeds the size limit.'), { status: 413 }));
        return;
      }
      chunks.push(b);
    });
    req.on('error', () => reject(Object.assign(Error('Invalid JSON action.'), { status: 400 })));
    req.on('end', () => {
      try {
        const v = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        need(v && typeof v === 'object' && !Array.isArray(v), 'Invalid action.');
        resolve(v);
      } catch (e) {
        reject(Object.assign(Error(e.status ? e.message : 'Invalid JSON action.'), {
          status: e.status || 400,
        }));
      }
    });
  });
}

const env = process.env;
const dir = env.BRAVO_STUDIO_DATA;
need(
  typeof dir === 'string' && path.isAbsolute(dir),
  'Set BRAVO_STUDIO_DATA to an absolute private directory for this registry.',
);
process.umask(0o077);
mkdirSync(dir, { recursive: true, mode: 0o700 });
await initialize(dir, { mode: 'registry' });
// Refuse to serve with a signing pair that does not match the public key this registry
// publishes: a mismatch means every issued key would fail at the school.
const { createPublicKey } = await import('node:crypto');
need(
  createPublicKey(readFileSync(path.join(dir, 'registry.signing.key'))).equals(
    createPublicKey(readFileSync(path.join(dir, 'registry.public.pem'))),
  ),
  'The vendor signing pair does not match. Restore the original registry identity.',
);

const opened = await openStore(dir, env);
const reg = registry(dir, { store: opened.store });
await reg.settled();
need(reg.health().ok, 'The registry store failed its startup write check.');
reg.operatorApi = operatorApi(reg, { secret: env.BRAVO_OPERATOR_SECRET || '' });
const listener = serveIssuer(reg, env, readBody);
const drain = () =>
  reg.billing
    .drain()
    .then(() => reg.settled())
    .catch(() => console.error('Key delivery will retry.'));
setInterval(drain, 5000).unref();
void drain();
console.log(`Licensing and authenticated dashboard API started (store: ${opened.mode}).`);

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  try {
    await reg.settled();
  } catch {
    console.error('The last registry write did not reach the database before shutdown.');
  }
  reg.close();
  listener.close();
}
process.once('SIGTERM', () => void shutdown());
process.once('SIGINT', () => void shutdown());
