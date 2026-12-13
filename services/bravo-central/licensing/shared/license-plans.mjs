export const planOptions = [
  ['termly', 'Termly · 4 months'],
  ['yearly', 'Yearly · 12 months'],
];
export const planLabel = (k) => planOptions.find(([v]) => v === k)?.[1] || 'Existing license';
// Calendar months in UTC, clamping e.g. Oct 31 + four months to the last day of February.
export function termEnd(seconds, plan) {
  const months = { termly: 4, yearly: 12 }[plan];
  if (!Number.isInteger(months)) throw Error('Unknown license plan');
  const d = new Date(seconds * 1000),
    day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const end = new Date(d);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  d.setUTCDate(Math.min(day, end.getUTCDate()));
  return Math.floor(d.getTime() / 1000);
}
// A yearly renewal often has the same day/month as the old grant. Always show the year.
export function licenseDate(seconds, zone = 'UTC') {
  return Number.isFinite(seconds)
    ? new Intl.DateTimeFormat('en-GB', {
        timeZone: zone,
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short',
      }).format(seconds * 1000)
    : '—';
}

// ---------------------------------------------------------------------------------------------
// Student seats. A licence is bound to a number of students, so the count has to mean exactly
// one thing on both sides: a student who can be taught. That is a student whose account is
// enabled and who has not left or graduated - the same rule the directory shows a school.
// Counting every record ever created would punish a school for its own history; counting only
// active ones lets a school park a thousand dormant accounts for free.
export const seatStates = ['Active', 'Disabled', 'Left school', 'Graduated'];
export function seatCount(users) {
  // `enabled` is deliberately NOT consulted: a disabled account is a live student whose
  // login was switched off, and the school still teaches them. Only leaving or graduating
  // takes a child off the roll and frees the seat that was paid for.
  return (users || []).filter(
    (u) => u && u.role === 'student' && !['Left school', 'Graduated'].includes(u.lifecycle),
  ).length;
}
// What the school should hold: the cap the licence states. `null` means no cap - an old key,
// or a school that bought no seat count - and must never be treated as zero.
export const seatCap = (g) => (Number.isSafeInteger(g && g.seats) && g.seats > 0 ? g.seats : null);
