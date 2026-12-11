// An offline activation key: a signed grant for one school's product ID, with
// start and end dates inside the signature. The school verifies it with the public
// key already in its installer, so no network is needed to activate - and it can
// grant nothing that the vendor did not sign. Revocation is separate: it reaches
// the school when it next talks to the vendor, and refusing renewals ends the term.
import { sign, verify, createPublicKey } from "node:crypto";
import { PRODUCT } from "../shared/product.mjs";
import { planOptions, termEnd } from "../shared/license-plans.mjs";

const PREFIX = "BRAVO-A1-";
const need = (ok, msg) => {
  if (!ok) throw Object.assign(Error(msg), { status: 400 });
};
const plans = new Map(planOptions);

export const isLicenseKey = (k) => typeof k === "string" && k.trim().startsWith(PREFIX);

// `grant` is {productId, plan, start, end}. Dates are absolute seconds: a school that
// redeems late does not get a longer term, and one that redeems early keeps its current
// term intact.
//
// The key names the product ID and nothing else about the machine. A hardware or server
// identity here would mean a reinstall needed a new key from the vendor, and the product
// ID is already the school of record for every renewal. `server` stays in the payload as
// an optional record of what the vendor issued it against, but it is never required and
// never checked by the school.
export function makeLicenseKey(grant, privateKey) {
  const server = String(grant.server || ""),
    body = {
      v: 1,
      product: PRODUCT,
      school: String(grant.productId || ""),
      ...(server ? { server } : {}),
      plan: grant.plan,
      start: Math.floor(grant.start),
      end: Math.floor(grant.end),
      issued: Math.floor(grant.issued ?? grant.start),
      // Student seats, when the school bought a count. Optional and additive: a school on an
      // older build ignores an unknown field rather than rejecting the key (measured), and a
      // key with no `seats` means "no cap", never "zero students".
      ...(Number.isSafeInteger(grant.seats) && grant.seats > 0 ? { seats: grant.seats } : {}),
    };
  need(
    body.school.length >= 4 &&
      body.school.length <= 40 &&
      (!server || (server.length >= 4 && server.length <= 40)) &&
      plans.has(body.plan) &&
      Number.isSafeInteger(body.start) &&
      Number.isSafeInteger(body.end) &&
      body.end > body.start &&
      body.issued > 0 &&
      (body.seats === undefined || (Number.isSafeInteger(body.seats) && body.seats > 0)),
    "Enter the school’s product ID, a plan and dates.",
  );
  const payload = Buffer.from(JSON.stringify(body)).toString("base64url"),
    sig = sign(null, Buffer.from(payload), privateKey).toString("base64url");
  return PREFIX + payload + "." + sig;
}

export function readLicenseKey(key, publicKey) {
  need(isLicenseKey(key), "This is not a Bravo activation key.");
  const crease = String(key).trim(),
    [payload, sig] = crease.slice(PREFIX.length).split(".");
  need(payload && sig, "This activation key is incomplete. Paste all of it, with no spaces added.");
  const pub = typeof publicKey === "string" ? createPublicKey(publicKey) : publicKey;
  need(
    verify(null, Buffer.from(payload), pub, Buffer.from(sig, "base64url")),
    "This activation key was not signed by your vendor. Check that you pasted the whole key.",
  );
  let b;
  try {
    b = JSON.parse(Buffer.from(payload, "base64url"));
  } catch {
    throw Error("This activation key is damaged. Ask the vendor to issue it again.");
  }
  need(
    b.v === 1 &&
      b.product === PRODUCT &&
      typeof b.school === "string" &&
      // Optional, and never required: a key is for a school, not a machine.
      (b.server === undefined || typeof b.server === "string") &&
      plans.has(b.plan) &&
      Number.isSafeInteger(b.start) &&
      Number.isSafeInteger(b.end) &&
      Number.isSafeInteger(b.issued) &&
      b.end > b.start &&
      (b.seats === undefined || (Number.isSafeInteger(b.seats) && b.seats > 0)),
    "This activation key is not for Bravo Central.",
  );
  return b;
}

// What the school should hold for this grant, applying at once for an expired or
// new school and scheduling it inside the last 24 hours of a running term.
export function licenseGrant(g, at, currentPaid = 0) {
  return {
    basePaid: currentPaid,
    effectiveAt: Math.max(at, Math.min(currentPaid - 86400, at)),
    paidThrough: g.end,
    plan: g.plan,
    start: g.start,
    end: g.end,
  };
}

// The plan whose months end exactly on the signed date; used to check a key typed
// by hand rather than parsed from a request.
export function planEndsOn(plan, start, end) {
  return termEnd(start, plan) === end;
}

// Armed on the *binding* (not the lease): the lease is signed by the vendor and
// cannot carry a school-side record. The term is valid while its signed end is in
// the future; after that the school keeps only what the vendor signed for it.
export function licenseAccess(b, at) {
  // `license` is the vendor-signed key record. Note: `offline` on a binding is an
  // unrelated boolean flag meaning "skip the refresh", so never share the name.
  const o = b.license;
  return o && Number.isInteger(o.end) && Number.isInteger(o.start)
    ? {
        armed: true,
        // Dates are absolute: a key that started in the past does not extend itself,
        // and one that starts later becomes valid when the clock reaches it.
        open: at >= o.start && at < o.end,
        start: o.start,
        end: o.end,
        plan: o.plan,
        // The student cap the key states, if it states one. Absent means no cap.
        seats: Number.isSafeInteger(o.seats) && o.seats > 0 ? o.seats : null,
        // When the vendor signed it, and which lease this key was applied on top of.
        // A lease issued after that one is a later statement about this school.
        at: Number(o.at || 0),
        rev: Number(o.rev || 0),
      }
    : { armed: false };
}
