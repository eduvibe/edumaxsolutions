import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { initialize } from '../src/init.mjs';
import { registry } from '../src/registry.mjs';
import { verifyLease } from '../src/core.mjs';
import { PRODUCT } from '../shared/product.mjs';

const START = Date.UTC(2027, 0, 15) / 1000;
const SCHOOL = 'SCH-SELF0001';
const SERVER = 'DEVSRV-SELF-SERVICE';
const CREDENTIAL = 'self-service-registration-credential-0123456789';
const clean = (dir) => rmSync(dir, { recursive: true, force: true });

test('a school server can start and complete first activation checkout, then renew online', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bravo-self-service-billing-'));
  let now = START;
  let chargeId = 4000;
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
      assert.ok(invoice, 'only an invoice created by this school-server session can verify');
      chargeId += 1;
      return {
        status: 'success',
        reference,
        currency: invoice.currency,
        amount: invoice.amount,
        domain: invoice.mode,
        id: chargeId,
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

  await initialize(dir, { mode: 'registry' });
  const reg = registry(dir, { payments, clock: () => now });
  try {
    // Commissioning claims the school's product ID and binds its server credentials, but
    // grants no paid term. This is the identity the server then presents for checkout.
    const claim = reg.internal('claim', {
      product: SCHOOL,
      server: SERVER,
      credential: CREDENTIAL,
      name: 'Self-service Synthetic School',
      plan: 'termly',
    });
    const publicKey = await import('node:fs').then(({ readFileSync }) =>
      readFileSync(path.join(dir, 'registry.public.pem')),
    );
    const before = verifyLease(claim.envelope, publicKey, { id: SCHOOL, server: SERVER, floor: 0 }, now);
    assert.equal(before.paid, now);
    assert.equal(before.status, 'expired');

    // A per-school promotion is an authoritative quote for both the initial activation
    // checkout and the subsequent renewal; the browser cannot substitute the published rate.
    reg.action('operator-workspace', {
      op: 'setPrice',
      school: SCHOOL,
      price: { termly: 2_000_000, yearly: 6_000_000 },
      why: 'Launch partner discount',
    }, 'operator-hash');
    const schoolRequest = {
      product: PRODUCT,
      school: SCHOOL,
      server: SERVER,
      credential: CREDENTIAL,
      method: 'online',
      plan: 'termly',
      contact: 'bursar@example.test',
      channel: 'email',
      amount: 2_000_000,
      currency: 'NGN',
      previous: null,
    };
    await assert.rejects(
      () => reg.internal('billing-start', { ...schoolRequest, amount: payments.options.prices.termly }),
      /agreed price that differs/,
    );
    const first = await reg.internal('billing-start', schoolRequest);
    assert.match(first.checkout, /^https:\/\/checkout\.paystack\.com\//);
    const waiting = verifyLease(first.envelope, publicKey, {
      id: SCHOOL,
      server: SERVER,
      floor: before.revision,
    }, now);
    assert.equal(waiting.paid, now);

    const activated = await reg.internal('billing-check', {
      ...schoolRequest,
      request: first.order,
    });
    const firstTerm = verifyLease(activated.envelope, publicKey, {
      id: SCHOOL,
      server: SERVER,
      floor: waiting.revision,
    }, now);
    assert.ok(firstTerm.paid > now);
    assert.equal(firstTerm.renewal.status, 'Activated');

    // The same school server starts a yearly renewal through billing-start after the
    // first term is paid. The registry itself supplies and validates the quoted amount.
    now = firstTerm.paid - 86400;
    const nextRequest = {
      ...schoolRequest,
      plan: 'yearly',
      amount: 6_000_000,
      previous: first.order,
    };
    await assert.rejects(
      () => reg.internal('billing-start', { ...nextRequest, amount: payments.options.prices.yearly }),
      /agreed price that differs/,
    );
    const renewal = await reg.internal('billing-start', nextRequest);
    assert.match(renewal.checkout, /^https:\/\/checkout\.paystack\.com\//);
    const renewed = await reg.internal('billing-check', {
      ...nextRequest,
      request: renewal.order,
    });
    const secondTerm = verifyLease(renewed.envelope, publicKey, {
      id: SCHOOL,
      server: SERVER,
      floor: firstTerm.revision,
    }, now);
    assert.ok(secondTerm.paid > firstTerm.paid);
    assert.equal(secondTerm.plan, 'yearly');
    assert.equal(secondTerm.renewal.status, 'Activated');
  } finally {
    reg.close();
    clean(dir);
  }
});
