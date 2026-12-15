// A standalone exercise of the registry, written for the transfer: no test harness, no school
// product, no network. It drives the real registry() and asserts the states and error strings
// an integration must reproduce. Everything here was measured against this repository's code
// on 2026-11-18; the comments say which behaviour each assertion protects.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPrivateKey, createPublicKey } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { initialize } from '../src/init.mjs';
import { readLicenseKey } from '../src/license-key.mjs';
import { registry } from '../src/registry.mjs';
import { vendorPayments } from '../src/billing-provider.mjs';
import { verifyLease } from '../src/core.mjs';
import { makeLicenseKey } from '../src/license-key.mjs';
import { termEnd } from '../shared/license-plans.mjs';
import { PRODUCT } from '../shared/product.mjs';

const at = (iso) => Date.parse(iso) / 1000;
const clock = () => at('2026-12-04T00:00:00Z');
const cred = (c) => c.repeat(64);
const WORKSPACE = 'a'.repeat(48);
const OPERATOR = 'b'.repeat(48);

async function fresh() {
  const dir = mkdtempSync(path.join(tmpdir(), 'bravo-registry-'));
  await initialize(dir, { mode: 'registry' });
  const reg = registry(dir, { payments: vendorPayments({}), clock });
  const pub = createPublicKey(readFileSync(path.join(dir, 'registry.public.pem')));
  return {
    dir,
    reg,
    pub,
    // A refusal, in the shape the listener sends it over the wire. Billing operations are
    // async (they talk to the provider), so every refusal is awaited the same way.
    refuses: async (fn, status, message) => {
      let err;
      try {
        await fn();
      } catch (e) {
        err = e;
      }
      assert.ok(err, `expected a ${status} refusal, the call returned normally`);
      assert.equal(err.status, status, `expected ${status}, got ${err.status}: ${err.message}`);
      if (message) assert.match(err.message, message);
    },
    lease: (envelope, school, server, floor = 0) =>
      verifyLease(envelope, pub, { id: school, server, floor }, clock()),
    done: () => {
      reg.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

test('two authenticated operators in one registry workspace can manage shared schools with per-operator audit attribution', async () => {
  const h = await fresh();
  try {
    const secondOperator = 'd'.repeat(48);
    const legacyWorkspace = 'f'.repeat(48);
    const issued = h.reg.action(legacyWorkspace, {
      op: 'register', product: 'SCH-SHARED001', name: 'Shared School', plan: 'termly',
    }, OPERATOR);
    assert.equal(issued.school, 'SCH-SHARED001');
    assert.equal(h.reg.list(WORKSPACE, secondOperator).some((t) => t.id === issued.school), false);
    assert.equal(h.reg.mergeWorkspace(WORKSPACE), 1);
    assert.equal(h.reg.list(WORKSPACE, secondOperator).some((t) => t.id === issued.school), true);
    h.reg.action(WORKSPACE, {
      op: 'setPrice', school: issued.school, price: { termly: 250000 }, why: 'Partner discount',
    }, secondOperator);
    const shared = h.reg.list(WORKSPACE, OPERATOR).find((t) => t.id === issued.school);
    assert.equal(shared.price.termly, 250000);
    assert.equal(shared.priceNote.by, secondOperator);
    await h.refuses(
      () => h.reg.action('e'.repeat(48), { op: 'revoke', school: issued.school }, secondOperator),
      404,
      /School not in this workspace/,
    );
  } finally {
    h.done();
  }
});

test('marked test schools can be fully removed before or after server-binding tests', async () => {
  const h = await fresh();
  try {
    const testSchool = h.reg.action(WORKSPACE, {
      op: 'register', product: 'SCH-TESTDEL01', name: 'Temporary QA School', plan: 'termly', testData: true,
    }, OPERATOR);
    assert.equal(h.reg.list(WORKSPACE, OPERATOR).find((t) => t.id === testSchool.school).testData, true);
    await h.refuses(
      () => h.reg.action(WORKSPACE, { op: 'deleteTestSchool', school: testSchool.school, confirmation: 'wrong' }, OPERATOR),
      400,
      /exact school ID/,
    );
    const removed = h.reg.action(WORKSPACE, {
      op: 'deleteTestSchool', school: testSchool.school, confirmation: testSchool.school,
    }, OPERATOR);
    assert.deepEqual(removed, { removed: true, school: testSchool.school });
    assert.equal(h.reg.list(WORKSPACE, OPERATOR).some((t) => t.id === testSchool.school), false);
    await h.refuses(
      () => h.reg.internal('enrol', { school: testSchool.school, server: 'DEVSRV-OLD', credential: cred('x'), key: testSchool.key }),
      404,
      /Unknown school registration/,
    );

    const productionSchool = h.reg.action(WORKSPACE, {
      op: 'register', product: 'SCH-PRODTEST01', name: 'Unmarked School', plan: 'termly',
    }, OPERATOR);
    await h.refuses(
      () => h.reg.action(WORKSPACE, { op: 'deleteTestSchool', school: productionSchool.school, confirmation: productionSchool.school }, OPERATOR),
      403,
      /explicitly marked as test data/,
    );

    const boundTestSchool = h.reg.action(WORKSPACE, {
      op: 'register', product: 'SCH-TESTBND01', name: 'Bound Test School', plan: 'termly', testData: true,
    }, OPERATOR);
    const binding = {
      school: boundTestSchool.school,
      server: 'DEVSRV-BOUND',
      credential: cred('y'),
    };
    h.reg.internal('enrol', { ...binding, key: boundTestSchool.key });
    assert.equal(h.reg.list(WORKSPACE, OPERATOR).find((t) => t.id === boundTestSchool.school).registered, true);
    const removedBound = h.reg.action(WORKSPACE, {
      op: 'deleteTestSchool', school: boundTestSchool.school, confirmation: boundTestSchool.school,
    }, OPERATOR);
    assert.deepEqual(removedBound, { removed: true, school: boundTestSchool.school });
    assert.equal(h.reg.list(WORKSPACE, OPERATOR).some((t) => t.id === boundTestSchool.school), false);
    await h.refuses(() => h.reg.internal('refresh', binding), 404, /Unknown school registration/);

    // The school ID comes from its installation and can be registered again after the test row is gone.
    const freshRegistration = h.reg.action(WORKSPACE, {
      op: 'register', product: boundTestSchool.school, name: 'Retested School', plan: 'termly',
    }, OPERATOR);
    assert.equal(freshRegistration.school, boundTestSchool.school);
    const freshRecord = h.reg.list(WORKSPACE, OPERATOR).find((t) => t.id === boundTestSchool.school);
    assert.equal(freshRecord.name, 'Retested School');
    assert.equal(freshRecord.registered, false);
  } finally {
    h.done();
  }
});

test('a school claimed with no key is registered but holds no term, and bytes no key', async () => {
  const h = await fresh();
  try {
    // This is the flow the Edumax request describes: Server ID, name, credential - no key.
    const { envelope, name } = h.reg.internal('claim', {
      product: 'SCH-TEST0001',
      server: 'DEVSRV-TEST',
      credential: cred('c'),
      name: 'Synthetic School',
      plan: 'termly',
    });
    assert.equal(name, 'Synthetic School');
    const lease = h.lease(envelope, 'SCH-TEST0001', 'DEVSRV-TEST');
    // Claiming is a registration, never a grant: the term is zero days, so the lease reports
    // `expired` from the moment it is issued. Pricing must decide the first term.
    assert.equal(lease.paid, clock());
    assert.equal(lease.end, clock());
    assert.equal(lease.status, 'expired');

    // Idempotent: the same claim again changes nothing and extends nothing.
    const second = h.reg.internal('claim', {
      product: 'SCH-TEST0001',
      server: 'DEVSRV-TEST',
      credential: cred('c'),
      name: 'Synthetic School',
      plan: 'termly',
    });
    const again = h.lease(second.envelope, 'SCH-TEST0001', 'DEVSRV-TEST', 1);
    assert.equal(again.paid, clock());
    assert.ok(again.revision > 1, 'revision increases on every lease');

    // A product ID that is not one.
    await h.refuses(
      () => h.reg.internal('claim', { product: 'nope', server: 'S', credential: cred('d'), name: 'X' }),
      400,
      /not a product ID/,
    );
  } finally {
    h.done();
  }
});

test('a purchased student seat limit is embedded in the signed activation key and listed by the registry', async () => {
  const h = await fresh();
  try {
    const result = h.reg.action(WORKSPACE, {
      op: 'register', product: 'SCH-SEATCAP01', name: 'Seat-capped School', plan: 'yearly', seats: 250,
    }, OPERATOR);
    const grant = readLicenseKey(result.key, h.pub);
    assert.equal(grant.seats, 250);
    assert.equal(h.reg.list(WORKSPACE, OPERATOR).find((t) => t.id === result.school).seats, 250);
    assert.equal(result.seats, 250);
  } finally {
    h.done();
  }
});

test('a key issued for a product ID binds once, and the same key never binds twice', async () => {
  const h = await fresh();
  try {
    const issued = h.reg.action(
      WORKSPACE,
      { op: 'register', product: 'SCH-TEST0002', name: 'Keyed School', plan: 'termly', start: clock() },
      OPERATOR,
    );
    assert.match(issued.key, /^BRAVO-A1-/);
    assert.equal(issued.paid, termEnd(clock(), 'termly'));

    const binding = { school: 'SCH-TEST0002', server: 'DEVSRV-K', credential: cred('e') };
    const { envelope } = h.reg.internal('enrol', { ...binding, key: issued.key });
    const lease = h.lease(envelope, binding.school, binding.server);
    assert.equal(lease.status, 'active');
    assert.equal(lease.plan, 'termly');
    assert.equal(lease.end, issued.paid);

    // A single-use key: replaying it is refused with this exact sentence.
    await h.refuses(
      () => h.reg.internal('enrol', { ...binding, key: issued.key }),
      403,
      /Enrollment key is invalid, expired or already used/,
    );
    // A different credential is a different school, not the same one.
    await h.refuses(
      () => h.reg.internal('refresh', { ...binding, credential: cred('f') }),
      403,
      /Registration not recognized/,
    );
    // An unknown product ID is a 404, not a 403.
    await h.refuses(
      () => h.reg.internal('refresh', { ...binding, school: 'SCH-NOSUCH01' }),
      404,
      /Unknown school registration/,
    );
  } finally {
    h.done();
  }
});

test('release-key lets the authenticated school recover a paid renewal until redemption', async () => {
  let now = at('2026-12-04T00:00:00Z');
  const dir = mkdtempSync(path.join(tmpdir(), 'bravo-registry-release-key-'));
  await initialize(dir, { mode: 'registry' });
  const reg = registry(dir, { payments: vendorPayments({}), clock: () => now });
  try {
    const issued = reg.action(WORKSPACE, {
      op: 'register', product: 'SCH-RELEASE01', name: 'Release Key School', plan: 'termly', start: now,
    }, OPERATOR);
    const binding = { school: 'SCH-RELEASE01', server: 'DEVSRV-RELEASE', credential: cred('r') };
    reg.internal('enrol', { ...binding, key: issued.key });
    assert.throws(
      () => reg.internal('release-key', {}),
      { status: 403, message: 'Registration not recognized.' },
    );
    assert.throws(
      () => reg.internal('release-key', { ...binding, credential: cred('w') }),
      { status: 403, message: 'Registration not recognized.' },
    );

    const expiry = issued.paid;
    now = expiry - 14 * 86400;
    const request = reg.internal('renewal-request', { ...binding, plan: 'yearly', previous: null }).envelope;
    assert.ok(request);
    const renewal = reg.list(WORKSPACE, OPERATOR)[0].renewal;
    const issuedRenewal = reg.action(WORKSPACE, {
      op: 'issueRenewal', school: binding.school, request: renewal.id,
    }, OPERATOR);
    assert.match(issuedRenewal.key, /^BRAVO-R-/);
    const issuedRecord = reg.list(WORKSPACE, OPERATOR)[0].renewal;

    now = Math.floor((issuedRecord.issued + issuedRecord.redeemBy) / 2);
    assert.deepEqual(reg.internal('release-key', binding), {
      key: issuedRenewal.key,
      plan: 'yearly',
      redeemBy: issuedRecord.redeemBy,
      request: renewal.id,
    });

    now = issuedRecord.redeemBy;
    assert.equal(reg.internal('release-key', binding), null);
    now = Math.floor((issuedRecord.issued + issuedRecord.redeemBy) / 2);
    reg.internal('activate-renewal', { ...binding, key: issuedRenewal.key });
    assert.equal(reg.internal('release-key', binding), null);
  } finally {
    reg.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a renewal is scheduled 24h before expiry and applied exactly once', async () => {
  let now = at('2026-12-04T00:00:00Z');
  const dir = mkdtempSync(path.join(tmpdir(), 'bravo-registry-'));
  await initialize(dir, { mode: 'registry' });
  const reg = registry(dir, { payments: vendorPayments({}), clock: () => now });
  try {
    const issued = reg.action(WORKSPACE, {
      op: 'register', product: 'SCH-TEST0003', name: 'Renewing School', plan: 'termly', start: now,
    }, OPERATOR);
    const b = { school: 'SCH-TEST0003', server: 'DEVSRV-R', credential: cred('a') };
    reg.internal('enrol', { ...b, key: issued.key });
    const expiry = issued.paid;

    now = expiry - 14 * 86400; // two weeks before expiry
    const request = reg.internal('renewal-request', { ...b, plan: 'yearly', previous: null }).envelope;
    assert.ok(request);
    const r = reg.list(WORKSPACE, OPERATOR)[0].renewal;
    assert.equal(r.status, 'Pending');

    const key = reg.action(WORKSPACE, { op: 'issueRenewal', school: b.school, request: r.id }, OPERATOR);
    assert.match(key.key, /^BRAVO-R-/);
    const confirmed = verifyLease(
      reg.internal('activate-renewal', { ...b, key: key.key }).envelope,
      createPublicKey(readFileSync(path.join(dir, 'registry.public.pem'))),
      { id: b.school, server: b.server, floor: 0 },
      now,
    );
    // Paid days are preserved: the new term starts in the last day of the old one.
    assert.equal(confirmed.paid, expiry);
    assert.equal(confirmed.renewal.status, 'Scheduled');
    assert.equal(confirmed.renewal.effectiveAt, expiry - 86400);
    assert.equal(confirmed.renewal.paidThrough, termEnd(expiry, 'yearly'));

    // The key is spent.
    assert.throws(() => reg.internal('activate-renewal', { ...b, key: key.key }), { status: 403 });

    const pub = createPublicKey(readFileSync(path.join(dir, 'registry.public.pem')));
    // Outside the last day, nothing has changed yet: the old term is still what the school holds.
    now = expiry - 3 * 86400;
    assert.equal(
      verifyLease(reg.internal('refresh', b).envelope, pub, { id: b.school, server: b.server, floor: 0 }, now).paid,
      expiry,
    );
    // Inside the last 24 hours the new decision is already in force - before the old term ends,
    // so a school never lapses between two paid periods.
    now = expiry - 1;
    const early = verifyLease(
      reg.internal('refresh', b).envelope, pub, { id: b.school, server: b.server, floor: 0 }, now,
    );
    assert.equal(early.paid, termEnd(expiry, 'yearly'));
    assert.equal(early.plan, 'yearly');
    assert.equal(early.renewal.status, 'Activated');
    // From here on it is applied once and only once: a later lease keeps the same term.
    now = expiry + 86400;
    assert.equal(
      verifyLease(reg.internal('refresh', b).envelope, pub, { id: b.school, server: b.server, floor: 0 }, now).paid,
      termEnd(expiry, 'yearly'),
    );
  } finally {
    reg.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('revocation is signed into the lease, not thrown as an error, and blocks renewal', async () => {
  const h = await fresh();
  try {
    const issued = h.reg.action(WORKSPACE, {
      op: 'register', product: 'SCH-TEST0004', name: 'Revoked School', plan: 'termly', start: clock(),
    }, OPERATOR);
    const b = { school: 'SCH-TEST0004', server: 'DEVSRV-X', credential: cred('b') };
    h.reg.internal('enrol', { ...b, key: issued.key });
    h.reg.action(WORKSPACE, { op: 'revoke', school: b.school }, OPERATOR);

    // The op succeeds. The refusal is inside the signature, which is what lets a school tell
    // revocation apart from an unreachable registry: an unreachable registry simply fails.
    const lease = h.lease(h.reg.internal('refresh', b).envelope, b.school, b.server, 1);
    assert.equal(lease.status, 'revoked');
    // The term itself is untouched: revocation bites by refusing to renew, not by rewriting dates.
    assert.equal(lease.paid, issued.paid);

    await h.refuses(() => h.reg.internal('renewal-request', { ...b, plan: 'termly', previous: null }), 403, /revoked/);
    await h.refuses(
      () => h.reg.internal('billing-start', {
        ...b, product: PRODUCT, plan: 'termly', method: 'bank', contact: 'a@b.co',
        channel: 'email', bankRef: 'REF 1', amount: 100, currency: 'NGN',
      }),
      403,
      /commissioned, non-revoked/,
    );
    // A claim cannot clear it.
    await h.refuses(
      () => h.reg.internal('claim', {
        product: 'SCH-TEST0004', server: 'DEVSRV-REVOKED', credential: cred('b'), name: 'Revoked School',
      }),
      403,
      /revoked/,
    );
  } finally {
    h.done();
  }
});

test('billing refuses an unconfigured vendor, a wrong product and a stale quote', async () => {
  const h = await fresh();
  try {
    const issued = h.reg.action(WORKSPACE, {
      op: 'register', product: 'SCH-TEST0005', name: 'Paying School', plan: 'termly', start: clock(),
    }, OPERATOR);
    const b = { school: 'SCH-TEST0005', server: 'DEVSRV-P', credential: cred('c') };
    h.reg.internal('enrol', { ...b, key: issued.key });
    const body = {
      ...b, product: PRODUCT, plan: 'termly', method: 'bank', contact: 'bursar@school.test',
      channel: 'email', bankRef: 'TRANSFER 1', amount: 2500000, currency: 'NGN', previous: null,
    };
    // The product string is required on every billing op.
    await h.refuses(() => h.reg.internal('billing-start', { ...body, product: 'other' }), 403, /not for Bravo Central/);
    // No payment variables in this test: the vendor offers nothing, and says so.
    await h.refuses(() => h.reg.internal('billing-start', body), 503, /not configured that payment or delivery option/);
  } finally {
    h.done();
  }
});

test('a lease is bound to one school, one server and a monotonic revision', async () => {
  const h = await fresh();
  try {
    const issued = h.reg.action(WORKSPACE, {
      op: 'register', product: 'SCH-TEST0006', name: 'Bound School', plan: 'yearly', start: clock(),
    }, OPERATOR);
    const b = { school: 'SCH-TEST0006', server: 'DEVSRV-B', credential: cred('d') };
    const { envelope } = h.reg.internal('enrol', { ...b, key: issued.key });
    const pub = h.pub;
    assert.ok(h.lease(envelope, b.school, b.server, 0));
    // The same signed bytes for another school or another server are refused.
    assert.throws(() => verifyLease(envelope, pub, { id: 'SCH-OTHER001', server: b.server, floor: 0 }, clock()), /does not match/);
    assert.throws(() => verifyLease(envelope, pub, { id: b.school, server: 'DEVSRV-OTHER', floor: 0 }, clock()), /does not match/);
    // Re-reading the identical envelope at its own revision is allowed, once.
    assert.ok(verifyLease(envelope, pub, { id: b.school, server: b.server, floor: 1, lease: envelope }, clock()));
    // A floor above the lease, or the same revision with different bytes, is a replay.
    assert.throws(() => verifyLease(envelope, pub, { id: b.school, server: b.server, floor: 2 }, clock()), /does not match/);
    assert.throws(
      () => verifyLease(envelope, pub, { id: b.school, server: b.server, floor: 1, lease: { payload: 'x' } }, clock()),
      /does not match/,
    );
    // An activation key signed by another identity is refused by the verifier that matters:
    // the school's, which holds only this registry's public key.
    const stranger = createPrivateKey({
      key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), Buffer.alloc(32, 1)]),
      format: 'der',
      type: 'pkcs8',
    });
    const forged = makeLicenseKey(
      { productId: b.school, plan: 'yearly', start: clock(), end: termEnd(clock(), 'yearly'), issued: clock() },
      stranger,
    );
    assert.throws(
      () => readLicenseKey(forged, createPublicKey(readFileSync(path.join(h.dir, 'registry.public.pem')))),
      /not signed by your vendor/,
    );
  } finally {
    h.done();
  }
});
