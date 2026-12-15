export const checkoutOK = (s) => {
  try {
    const u = new URL(s);
    return (
      u.origin === 'https://checkout.paystack.com' &&
      !u.username &&
      !u.password &&
      /^\/[A-Za-z0-9_-]+\/?$/.test(u.pathname) &&
      !u.search &&
      !u.hash
    );
  } catch {
    return false;
  }
};
export const outstanding = (r) =>
  ['Pending', 'Awaiting transfer review', 'Awaiting payment', 'Key issued', 'Scheduled'].includes(
    r?.status,
  );

// Do not discard a paid, still-usable bank grant to clear a pending request.
export const canDecline = (r, at) =>
  r &&
  (['Awaiting transfer review', 'Awaiting payment', 'Pending'].includes(r.status) ||
    (r.status === 'Key issued' && (r.method !== 'bank' || r.paidThrough <= at)));
