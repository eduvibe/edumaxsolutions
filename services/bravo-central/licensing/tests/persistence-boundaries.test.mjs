// Local persistence and production-payment boundaries for the transferred registry.
// These tests exercise only synthetic IDs, keys, accounts and provider responses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPublicKey } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { initialize } from '../src/init.mjs';
import { DB } from '../src/core.mjs';
import { registry } from '../src/registry.mjs';
import { verifyLease } from '../src/core.mjs';
import { PRODUCT } from '../shared/product.mjs';

const WORKSPACE = 'a'.repeat(48);
const OPERATOR = 'b'.repeat(48);
const NOW = Date.UTC(2027, 0, 15) / 1000;
const credential = 'c'.repeat(64);
const clean = (dir) => rmSync(dir, { recursive: true, force: true });

async function registered(dir, payments, clock = () => NOW) {
  await initialize(dir, { mode: 'registry' });
  const reg = registry(dir, { payments, clock });
  const issued = reg.action(WORKSPACE, {
    op: 'register', product: 'SCH-BOUNDARY01', name: 'Synthetic Boundary School',
    plan: 'termly', start: NOW,
  }, OPERATOR);
  const binding = { school: 'SCH-BOUNDARY01', server: 'DEVSRV-BOUNDARY', credential };
  reg.internal('enrol', { ...binding, key: issued.key });
  return { reg, binding, issued };
}

const noPayments = {
  options: { currency: 'NGN', prices: { termly: null, yearly: null }, online: false, bank: null, channels: [], test: false },
  mode: 'live', realm: null,
  signature: () => false,
  initialize: async () => { throw Error('not configured'); },
  verify: async () => { throw Error('not configured'); },
  send: async () => { throw Error('not configured'); },
};

test('local registry records survive restart while signing identity stays in a private file', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bravo-boundary-'));
  try {
    const first = await registered(dir, noPayments);
    first.reg.close();
    const privatePath = path.join(dir, 'registry.signing.key');
    const publicPath = path.join(dir, 'registry.public.pem');
    const dbPath = path.join(dir, 'vendor.sqlite');
    assert.equal(statSync(privatePath).mode & 0o777, 0o600);
    assert.equal(statSync(path.dirname(privatePath)).mode & 0o777, 0o700);
    const originalPublic = createPublicKey(readFileSync(publicPath));

    const reopened = registry(dir, { payments: noPayments, clock: () => NOW });
    try {
      const rows = reopened.list(WORKSPACE, OPERATOR);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].id, first.binding.school);
      assert.equal(rows[0].paid, first.issued.paid);
      const { envelope } = reopened.internal('refresh', first.binding);
      assert.equal(verifyLease(envelope, originalPublic, {
        id: first.binding.school, server: first.binding.server, floor: 0,
      }, NOW).paid, first.issued.paid);
    } finally {
      reopened.close();
    }

    // Guard against a future adapter accidentally putting the signing secret in its records.
    const db = new DB(dbPath);
    try {
      const allBodies = db.conn.prepare('SELECT body FROM records').all().map((r) => r.body).join('\n');
      assert.equal(allBodies.includes('PRIVATE KEY'), false);
      assert.equal(allBodies.includes(readFileSync(privatePath, 'utf8').trim()), false);
      assert.throws(() => db.tx(() => {
        db.put('boundary-test', 'rolled-back', { marker: true });
        throw Error('rollback test');
      }), /rollback test/);
      assert.equal(db.get('boundary-test', 'rolled-back'), null);
    } finally {
      db.conn.close();
    }
  } finally {
    clean(dir);
  }
});

test('online payment only grants the term after provider verification matches the stored invoice', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bravo-payment-boundary-'));
  const paid = [];
  let mismatch = true;
  let now = NOW;
  const invoiceBindings = new Map();
  const payments = {
    options: { currency: 'NGN', prices: { termly: 2500000, yearly: 7000000 }, online: true, bank: null, channels: ['email'], test: true },
    mode: 'test', realm: 'test', signature: () => true,
    initialize: async (invoice) => {
      invoiceBindings.set(invoice.id, invoice);
      return `https://checkout.paystack.com/${invoice.id}`;
    },
    verify: async (ref) => {
      const invoice = invoiceBindings.get(ref);
      return {
        status: 'success', reference: ref, currency: 'NGN', amount: mismatch ? 1 : invoice.amount,
        domain: 'test', id: 445566, metadata: {
          product: PRODUCT, school: invoice.school, server: invoice.server,
          order: ref, plan: invoice.plan,
        },
      };
    },
    send: async () => {},
  };
  let reg;
  try {
    const setup = await registered(dir, payments, () => now);
    reg = setup.reg;
    const body = {
      ...setup.binding, product: PRODUCT, plan: 'termly', method: 'online',
      contact: 'bursar@example.test', channel: 'email', amount: 2500000,
      currency: 'NGN', previous: null,
    };
    const started = await reg.internal('billing-start', body);
    const before = verifyLease(started.envelope, createPublicKey(readFileSync(path.join(dir, 'registry.public.pem'))), {
      id: setup.binding.school, server: setup.binding.server, floor: 0,
    }, NOW);
    const order = started.order;
    assert.ok(order);
    assert.equal(before.paid, setup.issued.paid);

    await assert.rejects(
      reg.internal('billing-check', { ...body, request: order }),
      (err) => err.status === 409 && /not verified for this school, currency, amount and term/.test(err.message),
    );
    assert.equal(reg.list(WORKSPACE, OPERATOR)[0].renewal.status, 'Awaiting payment');

    mismatch = false;
    const settled = await reg.internal('billing-check', { ...body, request: order });
    assert.equal(settled.order, order);
    const after = verifyLease(settled.envelope, createPublicKey(readFileSync(path.join(dir, 'registry.public.pem'))), {
      id: setup.binding.school, server: setup.binding.server, floor: 0,
    }, NOW);
    assert.equal(after.paid, before.paid);
    assert.equal(after.renewal.status, 'Scheduled');
    assert.ok(after.renewal.paidThrough > before.paid);
    assert.equal(reg.list(WORKSPACE, OPERATOR)[0].renewal.status, 'Scheduled');
    paid.push(order);

    // Apply at the scheduled effective time, then replay the same verified charge.
    now = after.renewal.effectiveAt;
    const onceReply = await reg.internal('billing-check', { ...body, request: order });
    const once = verifyLease(onceReply.envelope, createPublicKey(readFileSync(path.join(dir, 'registry.public.pem'))), {
      id: setup.binding.school, server: setup.binding.server, floor: 0,
    }, now).paid;
    assert.ok(once > before.paid);
    const repeated = await reg.internal('billing-check', { ...body, request: order });
    const again = verifyLease(repeated.envelope, createPublicKey(readFileSync(path.join(dir, 'registry.public.pem'))), {
      id: setup.binding.school, server: setup.binding.server, floor: 0,
    }, now);
    assert.equal(again.paid, once);

    // A different invoice cannot reuse the already allocated provider charge ID.
    const secondIssued = reg.action(WORKSPACE, {
      op: 'register', product: 'SCH-BOUNDARY02', name: 'Second Synthetic School',
      plan: 'termly', start: now,
    }, OPERATOR);
    const secondBinding = { school: 'SCH-BOUNDARY02', server: 'DEVSRV-BOUNDARY2', credential: 'd'.repeat(64) };
    reg.internal('enrol', { ...secondBinding, key: secondIssued.key });
    const secondBody = { ...body, ...secondBinding, previous: null };
    const secondStarted = await reg.internal('billing-start', secondBody);
    await assert.rejects(
      reg.internal('billing-check', { ...secondBody, request: secondStarted.order }),
      (err) => err.status === 409 && /already allocated/.test(err.message),
    );
    assert.equal(reg.list(WORKSPACE, OPERATOR).find((school) => school.id === secondBinding.school).renewal.status, 'Awaiting payment');
  } finally {
    reg?.close();
    clean(dir);
  }
  assert.equal(paid.length, 1);
});
