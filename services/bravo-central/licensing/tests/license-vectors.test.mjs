// The published test vectors from docs/edumax-integration-answers.md §5.4. The private key
// here is a fixed seed, published on purpose, and used nowhere else: it is what lets Edumax
// reproduce these exact bytes without anyone sending a real key. Do not derive a production
// identity from it - it is worthless by design.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPrivateKey, createPublicKey, createHash } from 'node:crypto';
import { makeLicenseKey, readLicenseKey, isLicenseKey, licenseAccess } from '../src/license-key.mjs';
import { makeLease, verifyLease } from '../src/core.mjs';
import { termEnd } from '../shared/license-plans.mjs';
import { PRODUCT } from '../shared/product.mjs';

// A 32-byte seed of 0x42 as an Ed25519 PKCS#8 key: reproducible, and obviously a test value.
const PUBLISHED = createPrivateKey({
  key: Buffer.concat([
    Buffer.from('302e020100300506032b657004220420', 'hex'),
    Buffer.alloc(32, 0x42),
  ]),
  format: 'der',
  type: 'pkcs8',
});
const privatePem = PUBLISHED.export({ format: 'pem', type: 'pkcs8' });
const publicPem = createPublicKey(PUBLISHED).export({ format: 'pem', type: 'spki' });
const fingerprint = createHash('sha256')
  .update(createPublicKey(PUBLISHED).export({ format: 'der', type: 'spki' }))
  .digest('hex');

const START = 1796342400; // 2026-12-04T00:00:00Z
const END = 1806796800; // 2027-04-04T00:00:00Z
const PAYLOAD =
  'eyJ2IjoxLCJwcm9kdWN0Ijoic2Nob29sLWxhbi1zdHVkaW8vbG9jYWwtb25seS92MSIsInNjaG9vbCI6IlNDSC1URVNUMDAwMSIsInNlcnZlciI6IkRFVlNSVi1URVNUIiwicGxhbiI6InRlcm1seSIsInN0YXJ0IjoxNzk2MzQyNDAwLCJlbmQiOjE4MDY3OTY4MDAsImlzc3VlZCI6MTc5NjM0MjQwMH0';
const SIG =
  'elmUuYxVu66jAIB-gLL-B6Vqyy-alNS1oc0z4Nr5lxhL6383miIa-DWWVEaAe444NYyOyhQP9FZlcfU_WnoGCw';

test('the published key and its fingerprint are what the document says', () => {
  assert.equal(
    publicPem.trim(),
    '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAIVL40Zt5HSRFMkLhXy6rbLfP+ntqXtMAl5YOBpiB2xI=\n-----END PUBLIC KEY-----',
  );
  assert.equal(fingerprint, '9a82517f9af19416d98fdbcf193726b3a95c0b6fec1d51884bf3e1b739ba2ef4');
  // Spelled in two pieces so the file itself never contains a PEM private-key header: the
  // only private key in this repository is generated here, from a seed, at test time.
  assert.ok(privatePem.startsWith('-----BEGIN ' + 'PRIVATE KEY-----'));
  assert.ok(privatePem.trim().endsWith('-----END ' + 'PRIVATE KEY-----'));
});

test('vector A: the activation key signs to these exact bytes and reads back unchanged', () => {
  const key = makeLicenseKey(
    {
      productId: 'SCH-TEST0001',
      server: 'DEVSRV-TEST',
      plan: 'termly',
      start: START,
      end: END,
      issued: START,
    },
    PUBLISHED,
  );
  assert.equal(key, `BRAVO-A1-${PAYLOAD}.${SIG}`);
  assert.ok(isLicenseKey(key));
  assert.deepEqual(readLicenseKey(key, publicPem), {
    v: 1,
    product: PRODUCT,
    school: 'SCH-TEST0001',
    server: 'DEVSRV-TEST',
    plan: 'termly',
    start: START,
    end: END,
    issued: START,
  });
  // The published end date is the plan maths for the published start date, not a typing.
  assert.equal(termEnd(START, 'termly'), END);
});

test('vector B: the lease signs to these exact bytes and verifies against its own school', () => {
  const tenant = {
    id: 'SCH-TEST0001',
    server: 'DEVSRV-TEST',
    seq: 0,
    paid: END,
    plan: 'termly',
    status: 'active',
    renewal: { id: 'REN-0123456789ABCDEF', status: 'Pending', plan: 'termly' },
  };
  const envelope = makeLease(tenant, PUBLISHED, START, {
    currency: 'NGN',
    prices: { termly: 2500000, yearly: 7000000 },
    online: false,
    bank: null,
    channels: [],
    test: true,
  });
  assert.equal(
    Buffer.from(envelope.payload, 'base64url').toString(),
    '{"product":"school-lan-studio/local-only/v1","school":"SCH-TEST0001","server":"DEVSRV-TEST","revision":1,"billing":{"currency":"NGN","prices":{"termly":2500000,"yearly":7000000},"online":false,"bank":null,"channels":[],"test":true},"issued":1796342400,"end":1806796800,"paid":1806796800,"plan":"termly","renewal":{"id":"REN-0123456789ABCDEF","status":"Pending","plan":"termly"},"status":"active","contact":"mailto:registry@bravo.example"}',
  );
  assert.equal(
    envelope.sig,
    '8NGO4wkDa7u9eIFVnAa8Xv-Fe3DeihMIXX-0-JBQdJvfZEmZ9v2bYqB4tVg5vfQcpsBa7ZTahmebNKm5YfFOCA',
  );
  const lease = verifyLease(envelope, createPublicKey(PUBLISHED), {
    id: 'SCH-TEST0001',
    server: 'DEVSRV-TEST',
    floor: 0,
  });
  assert.equal(lease.revision, 1);
  assert.equal(lease.school, 'SCH-TEST0001');
});

test('the negative vectors are refused, each for its own reason', () => {
  const pub = createPublicKey(PUBLISHED);
  // A flipped signature byte.
  const badSig = SIG.slice(0, -4) + (SIG.endsWith('AA') ? 'BBAA' : 'AA');
  assert.throws(() => readLicenseKey(`BRAVO-A1-${PAYLOAD}.${badSig}`, pub), /not signed by your vendor/);
  // A payload edited without re-signing: same signature, different bytes.
  const edited = Buffer.from(
    JSON.stringify({
      v: 1,
      product: PRODUCT,
      school: 'SCH-TEST0001',
      server: 'DEVSRV-TEST',
      plan: 'termly',
      start: START,
      end: END + 86400,
      issued: START,
    }),
  ).toString('base64url');
  assert.throws(() => readLicenseKey(`BRAVO-A1-${edited}.${SIG}`, pub), /not signed by your vendor/);
  // A key that is not a key at all.
  assert.throws(() => readLicenseKey('BRAVO-A1-nonsense', pub), /not an activation key|incomplete/);

  const lease = (over) => {
    const t = {
      id: 'SCH-TEST0001',
      server: 'DEVSRV-TEST',
      seq: 0,
      paid: END,
      plan: 'termly',
      status: 'active',
    };
    const env = makeLease(t, PUBLISHED, START);
    return { ...env, ...over };
  };
  const binding = { id: 'SCH-TEST0001', server: 'DEVSRV-TEST', floor: 0 };
  // Another school's lease.
  assert.throws(
    () => verifyLease(lease(), pub, { ...binding, id: 'SCH-OTHER0001' }),
    /does not match this registration/,
  );
  // Another server's lease.
  assert.throws(
    () => verifyLease(lease(), pub, { ...binding, server: 'DEVSRV-OTHER' }),
    /does not match this registration/,
  );
  // A revision below the floor: the school has seen a later statement.
  assert.throws(() => verifyLease(lease(), pub, { ...binding, floor: 2 }), /does not match/);
  // A lease dated in the future.
  assert.throws(() => verifyLease(lease(), pub, binding, START - 1), /does not match/);
  // A lease signed by a different identity.
  const other = createPublicKey(
    createPrivateKey({
      key: Buffer.concat([
        Buffer.from('302e020100300506032b657004220420', 'hex'),
        Buffer.alloc(32, 0x43),
      ]),
      format: 'der',
      type: 'pkcs8',
    }),
  );
  assert.throws(() => verifyLease(lease(), other, binding), /Untrusted development lease/);

  // A key whose signed window has passed is not "armed", whatever else is true.
  const expired = makeLicenseKey(
    { productId: 'SCH-TEST0001', plan: 'termly', start: START, end: END, issued: START },
    PUBLISHED,
  );
  const grant = readLicenseKey(expired, pub);
  // Armed and open inside its signed window, closed on the boundary itself.
  const inside = licenseAccess({ license: grant }, START + 1);
  assert.equal(inside.armed, true);
  assert.equal(inside.open, true);
  assert.equal(inside.end, END);
  assert.equal(licenseAccess({ license: grant }, END).open, false);
  assert.equal(licenseAccess({ license: grant }, START - 1).open, false);
  // A real epoch second, not a JavaScript millisecond count: the school compares seconds.
  assert.ok(END < 1e11, 'dates in a licence are seconds since the epoch');
});
