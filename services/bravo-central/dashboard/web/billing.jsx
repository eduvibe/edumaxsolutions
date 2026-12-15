import { checkoutOK } from '../shared/billing.mjs';
import React, { useState } from 'react';
import { Banknote, CreditCard, ExternalLink, ShieldCheck } from './icons.jsx';
import { useDesk, Btn, Form, Field } from './ui.jsx';
import { planOptions, planLabel, licenseDate, termEnd } from '../shared/license-plans.mjs';
export const money = (n, c = 'NGN') =>
  Number.isSafeInteger(n)
    ? new Intl.NumberFormat('en-NG', { style: 'currency', currency: c }).format(n / 100)
    : 'Not configured';
function Facts({ rows }) {
  return (
    <dl className="facts">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
function Checkout({ url }) {
  const d = useDesk();
  const valid = checkoutOK(url);
  return (
    <div className="stack">
      <p>
        {valid
          ? 'Paystack collects your payment details. Leave this school tab open. The vendor verifies the payment independently; you do not paste a key.'
          : 'The checkout link is not available. Check payment status before retrying.'}
      </p>
      {valid && (
        <a className="btn btn-primary" href={url} target="_blank" rel="noreferrer">
          Open Paystack checkout <ExternalLink size={16} />
        </a>
      )}
      <Btn onClick={d.close}>Back to license</Btn>
    </div>
  );
}
export function PayOptions() {
  const d = useDesk(),
    s = d.s,
    g = s.gate,
    o = g.billing || {},
    [method, M] = useState(o.online && !(o.bank && o.channels?.length) ? 'online' : 'bank'),
    [plan, P] = useState(o.prices?.yearly && !o.prices?.termly ? 'yearly' : 'termly'),
    [channel, C] = useState(o.channels?.[0] || 'email'),
    bank = method === 'bank',
    amount = o.prices?.[plan],
    at = s.now,
    paid = g.paid || at,
    enabled = !!amount && (bank ? o.bank && o.channels?.includes(channel) : o.online);
  return (
    <div className="stack payment-sheet">
      <div className="payment-ways" aria-label="Payment method">
        {[
          ['bank', 'Bank transfer', Banknote],
          ['online', 'Pay online', CreditCard],
        ].map(([id, title, Icon]) => (
          <button key={id} type="button" aria-pressed={method === id} onClick={() => M(id)}>
            <Icon size={20} />
            {title}
          </button>
        ))}
      </div>
      <Form
        key={method}
        submit={bank ? 'I have paid' : 'Continue to checkout'}
        disabled={!enabled}
        onSave={(v) =>
          d.action('billing-start', {
            method,
            plan,
            amount,
            currency: 'NGN',
            previous: g.renewal?.id || null,
            contact: v.contact,
            channel: bank ? channel : 'email',
            ...(bank ? { bankRef: v.bankRef } : {}),
          })
        }
        after={(r) => {
          if (!bank && r.checkout) d.open('Your secure checkout', <Checkout url={r.checkout} />);
          else {
            d.close();
            d.toast(
              bank
                ? 'Transfer reported. The vendor must confirm receipt.'
                : 'Check the renewal status.',
            );
          }
        }}
      >
        <div className="renew-layout">
          <section className="renew-summary">
            <Field
              label="Renewal term"
              value={plan}
              options={planOptions}
              onChange={(e) => P(e.target.value)}
            />
            <div className="renew-quote">
              <small>Bravo Central · {s.school.name}</small>
              <strong>{money(amount)}</strong>
              <span>{planLabel(plan)} · one school server</span>
            </div>
            <Facts
              rows={[
                ['Current expiry', licenseDate(paid, s.school.zone)],
                [
                  'Effective if confirmed today',
                  licenseDate(Math.max(at, paid - 86400), s.school.zone),
                ],
                [
                  'Estimated new expiry',
                  licenseDate(termEnd(Math.max(at, paid), plan), s.school.zone),
                ],
              ]}
            />
            <p className="hint">
              Early renewals take effect 24 hours before expiry without shortening the current term.
            </p>
          </section>
          <section className="renew-method">
            {bank ? (
              <>
                <h3>Direct bank payment</h3>
                {enabled ? (
                  <Facts
                    rows={[
                      ['Bank', o.bank.bank],
                      ['Account name', o.bank.beneficiary],
                      ['Account number', o.bank.account],
                    ]}
                  />
                ) : (
                  <p className="policy-note">
                    Bank transfer is not available for this quote. Do not send money.
                  </p>
                )}
                <p className="hint">
                  On your transfer or deposit slip, write <b>{s.school.id}</b> as the narration or
                  reference, so the vendor can match the money to this school even when the bank
                  slips the rest of the text.
                </p>
                <Field label="Bank transaction reference" name="bankRef" maxLength={90} />
                <Field
                  label="Deliver activation key by"
                  value={channel}
                  onChange={(e) => C(e.target.value)}
                  options={(o.channels?.length ? o.channels : ['email', 'whatsapp']).map((n) => [
                    n,
                    n === 'email' ? 'Email' : 'WhatsApp',
                  ])}
                />
                <Field
                  key={channel}
                  label={channel === 'email' ? 'Delivery email' : 'WhatsApp number'}
                  type={channel === 'email' ? 'email' : 'tel'}
                  name="contact"
                  placeholder={channel === 'email' ? 'office@school.edu' : '+234…'}
                  maxLength={254}
                />
                <p className="hint">
                  Reporting sends your product, school, server, term, reference and contact to the
                  vendor. Only a verified transfer releases a key.
                </p>
                <details>
                  <summary>School details sent with this claim</summary>
                  <Facts
                    rows={[
                      ['School ID', s.school.id],
                      ['Registered server', g.server],
                    ]}
                  />
                </details>
              </>
            ) : (
              <>
                <h3>Online payment</h3>
                <p>
                  Pay on Paystack’s checkout page. Bravo never collects your card number or PIN.
                </p>
                <Field name="contact" type="email" label="Checkout email" maxLength={254} />
                <p className="hint">
                  Once the vendor verifies the payment, the renewal activates or is scheduled
                  automatically. No key is needed.
                </p>
              </>
            )}
            {o.test && <p className="policy-note">Test merchant · no live payments.</p>}
          </section>
        </div>
        {!enabled && (
          <p role="status" className="policy-note">
            {s.school.fixture
              ? 'Practice schools cannot take payments.'
              : `The vendor has not enabled ${bank ? 'bank transfer and key delivery' : 'online checkout'} for this term.`}{' '}
            You can still request a key from the registry.
          </p>
        )}
      </Form>
    </div>
  );
}
export function PaymentActions({ r }) {
  const d = useDesk();
  return (
    <div className="inline">
      <Btn
        onClick={() =>
          d.perform(async () => {
            const v = await d.action('billing-resume', { request: r.id });
            if (v.checkout) d.open('Your secure checkout', <Checkout url={v.checkout} />);
            else d.toast('Check the current renewal status.');
          })
        }
      >
        Reopen checkout
      </Btn>
      <Btn
        onClick={() =>
          d.perform(() => d.action('billing-check', { request: r.id }), 'Payment status verified.')
        }
      >
        Check payment
      </Btn>
    </div>
  );
}
export function RenewalStatus({ r, zone }) {
  return (
    <>
      {r.method && (
        <p>
          {r.method === 'bank' ? 'Bank transfer' : 'Online payment'} · {money(r.amount, r.currency)}
          {r.delivery ? ` · ${r.channel === 'whatsapp' ? 'WhatsApp' : 'Email'}: ${r.delivery}` : ''}
        </p>
      )}
      {r.status === 'Awaiting transfer review' && (
        <p>
          The vendor is checking the statement. Do not pay again. When your key arrives, choose
          Renew.
        </p>
      )}
      {r.status === 'Scheduled' && (
        <p role="status">
          <b>Renewal confirmed.</b> The current term stays in force until{' '}
          {licenseDate(r.effectiveAt, zone)}. New paid-through: {licenseDate(r.paidThrough, zone)}.
        </p>
      )}
    </>
  );
}
export function InvoiceReview({ t }) {
  const d = useDesk(),
    i = t.invoice,
    r = t.renewal;
  if (!i) return null;
  return (
    <div className="stack">
      <Facts
        rows={[
          ['School / server', `${i.school} · ${i.server}`],
          ['Product', 'Bravo Central · ' + i.product],
          ['Payment method', i.method === 'bank' ? 'Direct bank transfer' : 'Paystack checkout'],
          ['Quoted amount', money(i.amount, i.currency)],
          ['Current expiry at request', licenseDate(i.currentPaid)],
          ...(i.bankRef ? [['Transfer reference', i.bankRef]] : []),
          [i.channel === 'whatsapp' ? 'WhatsApp' : 'Email', i.contact],
        ]}
      />
      {r.status === 'Awaiting transfer review' && (
        <Btn
          tone="primary"
          onClick={() =>
            d.open(
              'Confirm received transfer',
              <Form
                submit="Confirm funds & send key"
                note={`Match ${money(i.amount, i.currency)} in your bank statement to this school and reference. Do not approve on the strength of the school’s claim alone.`}
                onSave={(v) =>
                  d.mut('confirmTransfer', {
                    school: t.id,
                    request: i.id,
                    amount: i.amount,
                    statementRef: v.statementRef,
                  })
                }
                after={() => {
                  d.close();
                  d.toast('Transfer confirmed. The activation key is queued for delivery.');
                }}
              >
                <Field
                  label="Verified bank statement reference"
                  name="statementRef"
                  minLength={3}
                  maxLength={90}
                />
              </Form>,
            )
          }
        >
          <ShieldCheck size={16} />
          Verify bank transfer
        </Btn>
      )}
    </div>
  );
}
