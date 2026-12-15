import { need, log } from './core.mjs';
import { termEnd } from '../shared/license-plans.mjs';

// Keep the paid period intact. The new decision becomes effective in the last 24h,
// not on the payment date. An expired registration can be restored immediately.
export function grantDates(t, plan, at) {
  const basePaid = t.paid;
  return {
    basePaid,
    paidThrough: termEnd(Math.max(basePaid, at), plan),
    effectiveAt: Math.max(at, basePaid - 86400),
  };
}
export function applyDue(t, at) {
  const r = t.renewal;
  if (
    r?.status !== 'Scheduled' ||
    at < r.effectiveAt ||
    t.status === 'revoked' ||
    r.basePaid !== t.paid
  )
    return false;
  t.status = 'active';
  t.paid = r.paidThrough;
  t.plan = r.plan;
  Object.assign(r, { status: 'Activated', activated: r.effectiveAt });
  log(t.events, 'Registry', 'Renewal effective', r.id);
  return true;
}
export function confirmGrant(t, at) {
  const r = t.renewal;
  need(
    t.status !== 'revoked' && Number.isSafeInteger(r.paidThrough) && r.paidThrough > at,
    'This grant is not usable.',
    409,
  );
  // Compatibility: 0.14 keys predate the stored base and effective time.
  r.basePaid ??= t.paid;
  need(r.basePaid === t.paid, 'The existing term changed. Contact the vendor.', 409);
  Object.assign(r, {
    confirmed: at,
    status: 'Scheduled',
    effectiveAt: Math.max(at, t.paid - 86400),
  });
  applyDue(t, at);
}
