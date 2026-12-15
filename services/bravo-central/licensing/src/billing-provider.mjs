import { checkoutOK } from '../shared/billing.mjs';
// Vendor process only. No browser-supplied host, amount, merchant account or callback.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { need, PRODUCT } from './core.mjs';
export const emailOK = (s) =>
  typeof s === 'string' && s.length <= 254 && /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(s);
export const whatsappOK = (s) => typeof s === 'string' && /^\+[1-9]\d{7,14}$/.test(s);
export const centsOK = (n) => Number.isSafeInteger(n) && n > 0 && n <= 99999999999;
export function vendorPayments(env = process.env, transport = fetch) {
  const enabled =
    env.BRAVO_INSTALL_MODE === 'registry' &&
    (!!env.BRAVO_ISSUER_BIND || env.BRAVO_HOSTED_ISSUER === 'true');
  const realm = env.BRAVO_BILLING_ENV || 'live';
  need(
    !enabled || ['test', 'live'].includes(realm),
    'Choose an isolated test or live vendor realm.',
  );
  const sk = enabled && env.BRAVO_PAYSTACK_SECRET;
  need(
    !sk || sk.startsWith('sk_' + realm + '_'),
    'The payment key does not match this vendor realm.',
  );
  const online = !!sk && /^sk_(live|test)_[A-Za-z0-9]+$/.test(sk);
  const email = enabled && !!env.BRAVO_RESEND_KEY && emailOK(env.BRAVO_BILLING_FROM);
  const wa =
    enabled &&
    !!env.BRAVO_WA_TOKEN &&
    /^\d{4,30}$/.test(env.BRAVO_WA_PHONE_ID || '') &&
    /^v\d+\.\d+$/.test(env.BRAVO_WA_VERSION || '') &&
    /^[a-z0-9_]{1,128}$/.test(env.BRAVO_WA_TEMPLATE || '') &&
    /^[a-z]{2,3}(_[A-Z]{2})?$/.test(env.BRAVO_WA_LANGUAGE || '');
  const bank =
    enabled &&
    /^\d{10}$/.test(env.BRAVO_BANK_ACCOUNT || '') &&
    [env.BRAVO_BANK_NAME, env.BRAVO_BANK_BENEFICIARY].every(
      (s) => typeof s === 'string' && s.trim().length > 0 && s.length <= 100,
    )
      ? {
          bank: env.BRAVO_BANK_NAME,
          beneficiary: env.BRAVO_BANK_BENEFICIARY,
          account: env.BRAVO_BANK_ACCOUNT,
        }
      : null;
  const prices = Object.fromEntries(
    ['termly', 'yearly'].map((k) => {
      const n = Number(env['BRAVO_BILLING_' + k.toUpperCase() + '_KOBO']);
      return [k, enabled && centsOK(n) ? n : null];
    }),
  );
  const options = {
    currency: 'NGN',
    prices,
    online,
    bank,
    channels: [...(email ? ['email'] : []), ...(wa ? ['whatsapp'] : [])],
    test: realm === 'test',
  };
  async function json(url, opts) {
    try {
      const res = await transport(url, {
        ...opts,
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        await res.body?.cancel();
        throw Error();
      }
      const chunks = [];
      let n = 0;
      for await (const b of res.body) {
        if ((n += b.length) > 128000) throw Error();
        chunks.push(b);
      }
      return JSON.parse(Buffer.concat(chunks));
    } catch {
      need(false, 'Provider did not confirm the request. Retry the same reference.', 503);
    }
  }
  const headers = (key) => ({ Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' });
  return {
    options,
    mode: realm,
    realm: enabled ? realm : null,
    signature(raw, sig) {
      if (!online || typeof sig !== 'string' || !/^[0-9a-f]{128}$/i.test(sig)) return false;
      return timingSafeEqual(
        createHmac('sha512', sk).update(raw).digest(),
        Buffer.from(sig, 'hex'),
      );
    },
    async initialize(i) {
      need(online, 'Online checkout is not configured.', 503);
      const v = await json('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: headers(sk),
        body: JSON.stringify({
          amount: i.amount,
          currency: 'NGN',
          email: i.contact,
          reference: i.id,
          metadata: {
            product: PRODUCT,
            school: i.school,
            server: i.server,
            order: i.id,
            plan: i.plan,
          },
        }),
      });
      need(
        v.status === true && v.data?.reference === i.id && checkoutOK(v.data?.authorization_url),
        'Checkout was not confirmed. Keep the reference and contact the vendor.',
        503,
      );
      return v.data.authorization_url;
    },
    async verify(ref) {
      need(online && /^REN-[0-9A-F]{16}$/.test(ref), 'Online checkout is not available.', 503);
      const v = await json('https://api.paystack.co/transaction/verify/' + ref, {
        headers: headers(sk),
      });
      need(v.status === true && v.data, 'The provider has not confirmed this transaction.', 409);
      return v.data;
    },
    async send(i, key) {
      if (i.channel === 'email') {
        need(email, 'Email delivery is not configured.', 503);
        const v = await json('https://api.resend.com/emails', {
          method: 'POST',
          headers: { ...headers(env.BRAVO_RESEND_KEY), 'Idempotency-Key': i.issue },
          body: JSON.stringify({
            from: env.BRAVO_BILLING_FROM,
            to: [i.contact],
            subject: 'Bravo Central · school renewal key',
            text: `School ${i.school}\nRegistered server ${i.server}\nRenewal ${i.id}\nKey: ${key}\nOpen Server & license → Renew and paste this key by ${new Date(i.redeemBy * 1000).toISOString()}. Do not share it.`,
          }),
        });
        need(typeof v.id === 'string' && v.id, 'Email was not accepted.', 503);
      } else {
        need(wa && i.channel === 'whatsapp', 'WhatsApp delivery is not configured.', 503);
        const v = await json(
          `https://graph.facebook.com/${env.BRAVO_WA_VERSION}/${env.BRAVO_WA_PHONE_ID}/messages`,
          {
            method: 'POST',
            headers: headers(env.BRAVO_WA_TOKEN),
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: i.contact.slice(1),
              type: 'template',
              template: {
                name: env.BRAVO_WA_TEMPLATE,
                language: { code: env.BRAVO_WA_LANGUAGE },
                components: [
                  {
                    type: 'body',
                    parameters: [
                      i.school,
                      i.id,
                      key,
                      new Date(i.redeemBy * 1000).toISOString(),
                    ].map((text) => ({ type: 'text', text })),
                  },
                ],
              },
            }),
          },
        );
        need(!!v.messages?.[0]?.id, 'WhatsApp message was not accepted.', 503);
      }
    },
  };
}
