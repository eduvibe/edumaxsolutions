import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { need, text, log, token, id, hash, knownFile, PRODUCT } from './core.mjs';
import { centsOK, emailOK, whatsappOK } from './billing-provider.mjs';
import { checkoutOK, outstanding } from '../shared/billing.mjs';
import { confirmGrant, grantDates } from './renewal-grants.mjs';

// Billing lives entirely on the registry. The small public renewal is signed into leases;
// merchant IDs, destinations, bank references and encrypted pending messages are not.
export function registryBilling(dir, db, pay, clock, authenticate, reply) {
  const booting = new Map(),
    checking = new Map(),
    sending = new Set();
  const encryption = () =>
    Buffer.from(knownFile(dir, 'billing-outbox.key', () => token(32)).trim(), 'hex');
  function single(map, k, fn) {
    if (!map.has(k)) {
      const p = Promise.resolve()
        .then(fn)
        .finally(() => map.delete(k));
      map.set(k, p);
    }
    return map.get(k);
  }
  const invoice = (id) => db.get('invoice', id);
  // A per-school price, if one is recorded: `t.price = { termly: kobo, yearly: kobo }`.
  // Absent means "charge the published table", which is every school today.
  const negotiated = (t, plan) => {
    const n = t?.price?.[plan];
    return centsOK(n) ? n : null;
  };
  const ownerInvoice = (t, i) =>
    i && t?.id === i.school && t.server === i.server && t.renewal?.id === i.id;
  const ready = (i) => (i?.method === 'online' && checkoutOK(i.url) ? { checkout: i.url } : {});
  const info = (t) => (t.renewal?.method ? invoice(t.renewal.id) : null);
  function begin(t, b) {
    need(
      t.status !== 'revoked' && !t.fixture,
      'Commerce requires a commissioned, non-revoked school.',
      403,
    );
    const o = pay.options,
      method = b.method,
      plan = b.plan;
    need(
      ['bank', 'online'].includes(method) && ['termly', 'yearly'].includes(plan),
      'Choose a payment method and term.',
    );
    const channel = method === 'online' ? 'email' : b.channel,
      contact = text(b.contact, 'Delivery address', 254);
    need(
      (channel === 'email' && emailOK(contact)) || (channel === 'whatsapp' && whatsappOK(contact)),
      'Enter a valid email or international WhatsApp number.',
    );
    const bankRef =
      method === 'bank' ? text(b.bankRef, 'Bank transaction reference', 90, 3) : undefined;
    if (bankRef)
      need(
        /^[\p{L}\p{N} ._\/-]+$/u.test(bankRef),
        'Enter the reference from your transfer receipt.',
      );
    if (outstanding(t.renewal)) {
      const i = info(t);
      need(
        ownerInvoice(t, i) &&
          ['Awaiting transfer review', 'Awaiting payment'].includes(t.renewal.status) &&
          i.method === method &&
          i.plan === plan &&
          i.channel === channel &&
          i.contact === contact &&
          i.bankRef === bankRef &&
          i.amount === b.amount &&
          i.currency === b.currency,
        'A renewal is already in progress. Review that request.',
        409,
      );
      return i;
    }
    need(
      (b.previous || null) === (t.renewal?.id || null),
      'Verify the current renewal first.',
      409,
    );
    // The price this school pays. A negotiated price on the school's record wins over the
    // published table, because a promotion, a bundle or a long-standing customer is a
    // decision about ONE school. A global table cannot express that: lowering it for a
    // promotion would lower it for every school paying at that moment, and raising it back
    // would raise it mid-term for schools that never agreed to it.
    const amount = negotiated(t, plan) ?? o.prices[plan];
    need(
      centsOK(amount) && (method === 'online' ? o.online : o.bank && o.channels.includes(channel)),
      'The vendor has not configured that payment or delivery option.',
      503,
    );
    need(
      amount === b.amount && b.currency === o.currency,
      negotiated(t, plan) !== null
        ? 'This school has an agreed price that differs from the amount quoted. Ask the vendor for the correct amount; do not pay again.'
        : 'The quote changed. Verify now. If you already transferred funds, give the vendor your reference; do not pay again.',
      409,
    );
    const i = {
      id: id('REN'),
      product: PRODUCT,
      school: t.id,
      server: t.server,
      schoolName: t.name,
      currentPaid: t.paid,
      method,
      plan,
      amount,
      currency: o.currency,
      contact,
      channel,
      bankRef,
      mode: pay.mode,
      at: clock(),
    };
    t.renewal = {
      id: i.id,
      status: method === 'online' ? 'Awaiting payment' : 'Awaiting transfer review',
      method,
      plan,
      amount,
      currency: i.currency,
      requested: i.at,
      channel,
    };
    db.put('invoice', i.id, i);
    log(
      t.events,
      'School server',
      method === 'bank' ? 'Bank transfer reported' : 'Checkout requested',
      i.id,
    );
    return i;
  }
  async function request(op, b) {
    let i = db.tx(() => {
      const t = authenticate(b);
      need(b.product === PRODUCT, 'This renewal request is not for Bravo Central.', 403);
      let i;
      if (op === 'billing-start') i = begin(t, b);
      else {
        i = info(t);
        need(
          ownerInvoice(t, i) &&
            i.method === 'online' &&
            i.id === b.request &&
            (t.renewal.status === 'Awaiting payment' ||
              (op === 'billing-check' && ['Scheduled', 'Activated'].includes(t.renewal.status))) &&
            t.status !== 'revoked',
          'No matching checkout for this registration.',
          409,
        );
      }
      db.put('tenant', t.id, t);
      return i;
    });
    if (i.method === 'online' && !i.settled) {
      if (op === 'billing-check') await verifyPayment(i.id);
      else if (!i.url)
        try {
          await single(booting, i.id, async () => {
            const url = await pay.initialize(i);
            need(checkoutOK(url), 'Unexpected checkout destination.', 503);
            db.tx(() => {
              const current = invoice(i.id);
              need(current, 'Order not found.', 404);
              current.url = url;
              db.put('invoice', i.id, current);
            });
          });
        } catch (e) {
          // No checkout means no order. The invoice was written before the provider was
          // asked, so it is withdrawn here rather than left behind: a half-made order
          // blocks the school's next attempt with "a renewal is already in progress",
          // and there is nothing to pay against. A bank transfer is untouched - it needs
          // no provider, and the operator may already be reading the statement.
          if (e && e.status === 503)
            db.tx(() => {
              const t = authenticate(b),
                current = invoice(i.id);
              if (!current || current.method !== 'online' || current.settled) return;
              db.del('invoice', i.id);
              if (t.renewal?.id === i.id && t.renewal.status === 'Awaiting payment') {
                // Withdraw the renewal as well. A `Pending` renewal is also "outstanding",
                // so leaving one would still block the retry - the school would be stuck
                // with a renewal it never made and cannot pay.
                t.renewal = {
                  id: i.id,
                  status: 'Withdrawn',
                  method: i.method,
                  plan: i.plan,
                  amount: i.amount,
                  currency: i.currency,
                  requested: i.at,
                  note: 'Checkout could not be created.',
                };
                db.put('tenant', t.id, t);
                log(t.events, 'Registry', 'Checkout not created', i.id);
              }
            });
          throw e;
        }
    }
    return db.tx(() => {
      const t = authenticate(b);
      i = invoice(i.id);
      need(ownerInvoice(t, i), 'Renewal changed.', 409);
      return {
        ...reply(t),
        order: i.id,
        ...(t.renewal.status === 'Awaiting payment' ? ready(i) : {}),
      };
    });
  }
  async function verifyPayment(ref) {
    return single(checking, ref, async () => {
      const i = invoice(ref);
      if (!i || i.method !== 'online') return; // unrelated merchant event
      if (i.settled) return;
      const d = await pay.verify(ref);
      let m = d?.metadata;
      if (typeof m === 'string') {
        try {
          m = JSON.parse(m);
        } catch {
          m = null;
        }
      }
      need(
        d?.status === 'success' &&
          d.reference === ref &&
          d.currency === i.currency &&
          d.amount === i.amount &&
          d.domain === i.mode &&
          Number.isSafeInteger(d.id) &&
          d.id > 0 &&
          m?.product === PRODUCT &&
          m.school === i.school &&
          m.server === i.server &&
          m.order === ref &&
          m.plan === i.plan,
        'Payment is not verified for this school, currency, amount and term.',
        409,
      );
      db.tx(() => {
        const actual = invoice(ref),
          t = db.get('tenant', i.school);
        if (actual.settled) return;
        const k = i.mode + ':' + d.id;
        need(!db.get('paid-charge', k), 'Payment reference was already allocated.', 409);
        const at = clock();
        db.put('paid-charge', k, { order: ref });
        db.put('invoice', ref, { ...actual, settled: at, charge: String(d.id) });
        if (
          !ownerInvoice(t, actual) ||
          t.renewal.status !== 'Awaiting payment' ||
          t.status === 'revoked' ||
          t.paid !== i.currentPaid
        ) {
          // The gateway may still settle an old checkout after the order was declined.
          // Acknowledge a verified charge durably but never apply it to a newer term.
          db.put('payment-review:' + i.school, ref, {
            order: ref,
            charge: String(d.id),
            amount: i.amount,
            currency: i.currency,
            at,
          });
          if (t) {
            log(t.events, 'Payment service', 'Paid order needs reconciliation', ref);
            db.put('tenant', t.id, t);
          }
          return;
        }
        Object.assign(t.renewal, grantDates(t, i.plan, at));
        confirmGrant(t, at);
        log(t.events, 'Payment service', 'Online payment verified', ref);
        db.put('tenant', i.school, t);
      });
    });
  }
  function recordTransfer(t, b) {
    const i = info(t);
    need(
      ownerInvoice(t, i) &&
        t.status !== 'revoked' &&
        i.method === 'bank' &&
        t.renewal.status === 'Awaiting transfer review' &&
        b.request === i.id &&
        b.amount === i.amount,
      'No matching transfer awaiting verification.',
      409,
    );
    const bankID = text(b.statementRef, 'Verified bank statement reference', 90, 3).toUpperCase();
    const k = hash(bankID);
    need(
      !db.get('paid-transfer', k),
      'This statement reference has already paid for a renewal.',
      409,
    );
    db.put('paid-transfer', k, { order: i.id });
    i.settled = clock();
    i.statementRef = bankID;
    db.put('invoice', i.id, i);
  }
  // Keep one sealed copy of the issued key so the authenticated school can read it on its own
  // screen, even when optional email/WhatsApp delivery is unavailable. Plaintext is never stored.
  function sealKey(t, key, plan) {
    const r = t.renewal,
      iv = randomBytes(12),
      c = createCipheriv('aes-256-gcm', encryption(), iv);
    c.setAAD(Buffer.from('renewal:' + r.issue));
    const box = Buffer.concat([c.update(key, 'utf8'), c.final()]);
    db.put('key-release', t.id, {
      issue: r.issue,
      plan,
      iv: iv.toString('base64'),
      box: box.toString('base64'),
      tag: c.getAuthTag().toString('base64'),
      redeemBy: r.redeemBy,
    });
  }
  function release(t) {
    const r = t.renewal;
    if (!r || !['Key issued', 'Scheduled'].includes(r.status) || r.redeemBy <= clock()) return null;
    if (!t.renewKey || t.renewKey.request !== r.id) return null;
    const sealed = db.get('key-release', t.id);
    if (!sealed || sealed.issue !== r.issue) return null;
    try {
      const c = createDecipheriv('aes-256-gcm', encryption(), Buffer.from(sealed.iv, 'base64'));
      c.setAAD(Buffer.from('renewal:' + r.issue));
      c.setAuthTag(Buffer.from(sealed.tag, 'base64'));
      const key = Buffer.concat([c.update(Buffer.from(sealed.box, 'base64')), c.final()]).toString();
      return { key, plan: sealed.plan, redeemBy: r.redeemBy, request: r.id };
    } catch {
      return null;
    }
  }
  function queue(t, key) {
    const r = t.renewal,
      iv = randomBytes(12),
      c = createCipheriv('aes-256-gcm', encryption(), iv);
    c.setAAD(Buffer.from(r.issue));
    const box = Buffer.concat([c.update(key, 'utf8'), c.final()]);
    db.put('key-mail', r.id, {
      id: r.id,
      issue: r.issue,
      school: t.id,
      iv: iv.toString('base64'),
      box: box.toString('base64'),
      tag: c.getAuthTag().toString('base64'),
      tries: 0,
      next: clock(),
    });
    r.delivery = 'Queued';
  }
  async function deliver(job) {
    const t = db.get('tenant', job.school),
      r = t?.renewal;
    if (
      !r ||
      r.issue !== job.issue ||
      r.status !== 'Key issued' ||
      t.status === 'revoked' ||
      r.redeemBy <= clock()
    ) {
      db.tx(() => {
        if (r?.issue === job.issue && r.status === 'Key issued' && r.redeemBy <= clock()) {
          r.delivery = 'Key expired before delivery';
          db.put('tenant', t.id, t);
        }
        db.del('key-mail', job.id);
      });
      return;
    }
    let accepted = false;
    try {
      const c = createDecipheriv('aes-256-gcm', encryption(), Buffer.from(job.iv, 'base64'));
      c.setAAD(Buffer.from(job.issue));
      c.setAuthTag(Buffer.from(job.tag, 'base64'));
      const key = Buffer.concat([c.update(Buffer.from(job.box, 'base64')), c.final()]).toString();
      await pay.send({ ...invoice(job.id), issue: r.issue, redeemBy: r.redeemBy }, key);
      accepted = true;
    } catch {
      /* retain the same encrypted key; never log message content or a provider response */
    }
    db.tx(() => {
      const t = db.get('tenant', job.school);
      if (db.get('key-mail', job.id)?.issue !== job.issue) return;
      if (t?.renewal?.issue !== job.issue || t.renewal.status !== 'Key issued') {
        db.del('key-mail', job.id);
        return;
      }
      t.renewal.delivery = accepted ? 'Accepted by provider' : 'Retry pending';
      if (accepted) db.del('key-mail', job.id);
      else
        db.put('key-mail', job.id, {
          ...job,
          tries: job.tries + 1,
          next: clock() + Math.min(3600, 15 * 2 ** Math.min(8, job.tries)),
        });
      db.put('tenant', t.id, t);
    });
  }
  async function drain() {
    for (const j of db.all('key-mail')) {
      if (j.next > clock() || sending.has(j.id)) continue;
      sending.add(j.id);
      try {
        await deliver(j);
      } finally {
        sending.delete(j.id);
      }
    }
  }
  function summary(t) {
    const i = info(t);
    if (!i) return null;
    return Object.fromEntries(
      [
        'id',
        'product',
        'school',
        'server',
        'schoolName',
        'currentPaid',
        'contact',
        'channel',
        'bankRef',
        'amount',
        'currency',
        'method',
        'plan',
      ].map((k) => [k, i[k]]),
    );
  }
  return {
    release,
    sealKey,
    request,
    verifyPayment,
    recordTransfer,
    queue,
    drain,
    summary,
    signature: pay.signature,
    options: pay.options,
  };
}
