import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  createHash,
  scryptSync,
  scrypt,
  timingSafeEqual,
  verify,
  sign,
} from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { licenseAccess } from "./license-key.mjs";
const derive = promisify(scrypt);
export const now = () => Math.floor(Date.now() / 1000),
  token = (n = 24) => randomBytes(n).toString("hex"),
  id = (p) => p + "-" + token(8).toUpperCase();
export const hash = (v) => createHash("sha256").update(String(v)).digest("hex");
export function need(ok, msg = "Action not available.", status = 400) {
  if (!ok) throw Object.assign(new Error(msg), { status });
}
export function text(v, label, max = 160, min = 1) {
  need(
    typeof v === "string" && v.trim().length >= min && v.trim().length <= max,
    `${label}: enter ${min}–${max} characters.`,
  );
  return v.trim();
}
export function number(v, lo, hi, label) {
  need(
    (typeof v === "number" || (typeof v === "string" && v.trim() !== "")) &&
      Number.isInteger(+v) &&
      +v >= lo &&
      +v <= hi,
    `${label} must be between ${lo} and ${hi}.`,
  );
  return +v;
}
export function password(p, role) {
  if (role === "student" && /^\d{6}$/.test(p)) text(p, "Candidate PIN", 6, 6);
  else
    text(
      p,
      role === "student" ? "Password (or a 6-digit candidate PIN)" : "Staff password",
      128,
      10,
    );
  let salt = token(16);
  return salt + ":" + scryptSync(p, salt, 32).toString("hex");
}
export function matches(p, stored) {
  if (!stored || typeof p !== "string" || p.length > 128) return false;
  let [salt, d] = stored.split(":");
  return timingSafeEqual(scryptSync(p, salt, 32), Buffer.from(d, "hex"));
}
export async function matchesAsync(p, stored) {
  if (!stored || typeof p !== "string" || p.length > 128) return false;
  const [salt, digest] = stored.split(":");
  return timingSafeEqual(await derive(p, salt, 32), Buffer.from(digest, "hex"));
}
export class DB {
  constructor(file) {
    this.conn = new DatabaseSync(file);
    this.conn.exec(
      "PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS records (kind TEXT NOT NULL,k TEXT NOT NULL,body TEXT NOT NULL,PRIMARY KEY(kind,k))",
    );
    // A corrupt file must fail loudly at startup, not at the first enrolment.
    const check = this.conn.prepare("PRAGMA integrity_check").get();
    if (String(Object.values(check || {})[0]).toLowerCase() !== "ok")
      throw Error(
        "This database failed its integrity check. Restore the most recent backup instead of using it.",
      );
    this.read = this.conn.prepare("SELECT body FROM records WHERE kind=? AND k=?");
    this.write = this.conn.prepare(
      "INSERT INTO records VALUES(?,?,?) ON CONFLICT(kind,k) DO UPDATE SET body=excluded.body",
    );
    this.list = this.conn.prepare("SELECT body FROM records WHERE kind=?");
  }
  get(kind, k) {
    let r = this.read.get(kind, k);
    return r ? JSON.parse(r.body) : null;
  }
  put(kind, k, v) {
    this.write.run(kind, k, JSON.stringify(v));
    return v;
  }
  all(k) {
    return this.list.all(k).map((r) => JSON.parse(r.body));
  }
  del(kind, k) {
    this.conn.prepare("DELETE FROM records WHERE kind=? AND k=?").run(kind, k);
  }
  clear(kind) {
    this.conn.prepare("DELETE FROM records WHERE kind=?").run(kind);
  }
  bytes(kind) {
    return this.conn
      .prepare("SELECT COALESCE(sum(length(body)),0) n FROM records WHERE kind=?")
      .get(kind).n;
  }
  tx(fn) {
    this.conn.exec("BEGIN IMMEDIATE");
    try {
      const v = fn();
      this.conn.exec("COMMIT");
      return v;
    } catch (e) {
      this.conn.exec("ROLLBACK");
      throw e;
    }
  }
}
import { PRODUCT } from "../shared/product.mjs";
export { PRODUCT };
export const UNAVAILABLE = "Subscription verification unavailable",
  // No key has ever been applied and nothing was fetched, so there is no term to
  // report. Say that, instead of implying a verification that never happened.
  UNLICENSED =
    "This school has no activation key yet. Paste the key the vendor issued for its product ID.",
  DENIED = "System not ready for students.",
  REVOKED =
    "This school's registration was revoked by the vendor. Contact them to restore it; the office stays open for the owner only.";
// The latest hold on a school, whether or not it has ended.
const lastHoldEntry = (t) =>
  t.holds && t.holds.length ? t.holds[t.holds.length - 1] : null;
const openHoldEntry = (t) => {
  const h = lastHoldEntry(t);
  return h && !h.until ? h : null;
};
// What the lease says about it. Dates only: the reason is the vendor's note to the
// school and reaches it through the office screen, not through a signed document.
const holdWords = (h) =>
  !h
    ? {}
    : h.until
      ? { holdFrom: h.since, holdUntil: h.until }
      : { holdSince: h.since };
export function makeLease(t, privateKey, t0 = now(), billing) {
  // A school that activated with an offline key holds that key's signed dates.
  // The registry restates them in the lease it signs, so one tampered store cannot
  // silently outlive the key; past the end, base dates take over again.
  const lic = t.license?.end > t0 && t.license.plan ? t.license : null,
    // The key states a term the registry must not shorten, and a later renewal states
    // one it must not lose. Paid-through is the later of the two; the key's own dates
    // still govern on the school side.
    end = Math.max(lic ? lic.end : 0, Number(t.paid) || 0),
    data = {
      product: PRODUCT,
      school: t.id,
      server: t.server,
      revision: ++t.seq,
      ...(billing ? { billing } : {}),
      issued: t0,
      // Valid until the paid-through date, not for a day: a school that paid a term
      // keeps teaching through a registry outage. Revocation is refusing to renew,
      // which bites when this lease runs out - not a permanent connection.
      end,
      paid: end,
      ...(t.plan ? { plan: t.plan } : {}),
      // The student cap this school has bought. `null` is deliberately absent: a lease
      // with no `seats` means no limit, which is what an old school has.
      ...(Number.isSafeInteger(t.seats) && t.seats > 0
        ? { seats: t.seats }
        : lic && Number.isSafeInteger(lic.seats) && lic.seats > 0
          ? { seats: lic.seats }
          : {}),
      ...(t.renewal ? { renewal: t.renewal } : {}),
      // A hold closes the school without ending its term. The lease states the open
      // hold as `holdSince`, and a closed one as `holdFrom`/`holdUntil` so the school
      // can claim those days back exactly once. Even once every hold is closed the
      // latest one keeps being stated: the school may not have fetched the lease in
      // between, and a lost day cannot be reclaimed later.
      ...holdWords(lastHoldEntry(t)),
      status: openHoldEntry(t)
        ? "expired"
        : t.status === "active" && end <= t0
          ? "expired"
          : t.status,
      // The release the vendor currently publishes, if any. Signed inside the lease,
      // so it cannot be injected, and read by the school as "is there anything newer
      // than me" - the same daily fetch that carries renewals carries this.
      // A school held back from updates is not told about it at all: the absence of the
      // field is what the school acts on, so a held-back school behaves exactly like one
      // that is up to date. Nothing new is trusted on that PC.
      ...(t.release && !t.updateHeld ? { release: t.release } : {}),
      // The build this school last told us it runs. Visible to the operator so a school
      // that has not updated can be seen rather than guessed at.
      ...(t.build ? { build: t.build } : {}),
      // What the school must require of its clients, and where a device gets the newer build.
      // Signed inside the lease like everything else, so a school cannot be told by anyone but
      // the vendor which client version is current.
      ...(t.client ? { client: t.client } : {}),
      contact: "mailto:registry@bravo.example",
    };
  let payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  return {
    payload,
    sig: sign(null, Buffer.from(payload), privateKey).toString("base64url"),
  };
}
// Cache successful signature verification per public key, never the gate decision.
// Binding, floor, monotonic revision, status and time are rechecked on every use.
const signatures = new WeakMap();
export function verifyLease(record, pub, b, at = now()) {
  let cache = typeof pub === "object" && pub !== null && signatures.get(pub),
    saved = cache?.get(b.id),
    d;
  if (saved && saved.payload === record?.payload && saved.sig === record?.sig) d = saved.data;
  else {
    need(
      record &&
        verify(null, Buffer.from(record.payload), pub, Buffer.from(record.sig, "base64url")),
      "Untrusted development lease.",
      403,
    );
    d = Object.freeze(JSON.parse(Buffer.from(record.payload, "base64url")));
    if (typeof pub === "object" && pub !== null) {
      if (!cache) signatures.set(pub, (cache = new Map()));
      if (cache.size >= 256 && !cache.has(b.id)) cache.delete(cache.keys().next().value);
      cache.set(b.id, { ...record, data: d });
    }
  }
  need(
    d.product === PRODUCT &&
      d.school === b.id &&
      d.server === b.server &&
      Number.isInteger(d.revision) &&
      d.revision >= (b.floor || 0) &&
      (!b.floor || d.revision !== b.floor || b.lease?.payload === record.payload) &&
      d.issued <= at &&
      d.end <= d.paid &&
      ["active", "expired", "revoked"].includes(d.status),
    "Lease does not match this registration.",
    403,
  );
  return d;
}
// Time the school can prove it has already reached. A rolled-back clock cannot
// restore access that the highest observed time had already ended; a real clock
// catching up simply clears it. This is accounting, not tamper-proof hardware.
// The days a hold took away, given back once. `lease` is the signed statement from the
// registry; `license` is the school's own record. Returns the licence to store, or null
// when there is nothing to credit: no hold, a hold already credited, or a hold whose
// length rounds to zero days.
export function holdCredit(lease, license) {
  // Only a CLOSED hold is credited. Crediting from an open one would set the mark on
  // the first day and leave the rest of the hold unclaimed; and while a hold is open
  // the school is closed anyway, so there is no term to keep alive.
  const from = Number(lease && lease.holdFrom) || 0,
    until = Number(lease && lease.holdUntil) || 0;
  if (!from || !until || until <= from) return null;
  if (!license || !Number.isInteger(license.end) || license.held === from) return null;
  const days = Math.floor((until - from) / 86400);
  if (!(days > 0)) return null;
  return { ...license, end: license.end + days * 86400, held: from };
}
export function lastSeen(b, at = now()) {
  const checked = Number(b.checked) || 0,
    t = Math.max(at, checked);
  return { t, rolledBack: at < checked - 300 };
}
export function access(b, pub, at0 = now()) {
  const { t: at, rolledBack } = lastSeen(b, at0),
    lic = licenseAccess(b, at);
  // A revocation the vendor has already delivered is final, whatever key is held.
  if (b.revoked)
    return {
      status: "revoked",
      open: false,
      message: REVOKED,
      server: b.server,
      checked: b.checked,
      revoked: b.revoked,
    };
  try {
    let l = verifyLease(b.lease, pub, b, at);
    // A school licensed by a key is governed by that key's signed dates: it cannot
    // outlive them, and it cannot be given more time locally. Only a revocation, or a
    // lease stating a later paid-through, outranks the key it was issued.
    // A revocation always bites, and any lease the school fetched after it applied
    // the key is a later statement about this school: if that lease says the term is
    // over or the registration is gone, it outranks the key. A lease fetched before
    // the key arrived - the "expired" hello sent while payment was in the post - is an
    // older opinion and cannot close a term the vendor has since signed for. Revisions
    // order the two without depending on clock resolution.
    // A lease that states a term past the key's is a later statement even if the key
    // arrived afterwards; an activation is a new grant, not an amendment of this one.
    const superseded =
        lic.armed &&
        (l.status === "revoked" ||
          l.end > lic.end ||
          (Number(l.revision) > Number(lic.rev || 0) && l.status !== "active")),
      expired = lic.armed ? !lic.open && !superseded : at >= l.end,
      state = lic.armed && !expired ? (superseded ? l.status : "active") : l.status,
      // While a key is armed, the term it states is what the office shows as
      // paid-through, unless a lease states a later one.
      end = superseded ? l.end : lic.armed ? lic.end : l.end,
      paid = superseded ? l.paid : lic.armed ? lic.end : l.paid;
    let status = state;
    if (state === "active")
      status = expired ? "unavailable" : b.offline || b.error ? "offline-valid" : "active";
    return {
      status,
      open: ["active", "offline-valid"].includes(status),
      // Three different sentences, because they lead to three different actions: a
      // revocation is a decision, an ended term is an invoice, and everything else is a
      // network problem. An expired school told "verification unavailable" will check its
      // WiFi instead of renewing. The date is included because it is the fact the office
      // needs to see, and it is the one the school can act on.
      message:
        status === "revoked"
          ? REVOKED
          : ["expired", "revoked"].includes(status)
            ? DENIED
            : lic.armed && !lic.open && at >= lic.end
              ? `Your licence ended on ${new Date(lic.end * 1000).toISOString().slice(0, 10)}. Renew it, or paste the key for the new term.`
              : UNAVAILABLE,
      end,
      paid,
      // A later grant states the plan too: a renewal bought at yearly must not read
      // as the termly key it replaced.
      plan: superseded ? l.plan : lic.armed ? lic.plan : l.plan,
      // The cap the school must honour. The lease is the newer statement, so it wins; a
      // key's own `seats` covers a school that has never reached the registry.
      seats: Number.isSafeInteger(l.seats)
        ? l.seats
        : lic.armed && Number.isSafeInteger(lic.seats)
          ? lic.seats
          : null,
      renewal: l.renewal,
      billing: l.billing,
      contact: l.contact,
      revision: l.revision,
      checked: b.checked,
      server: b.server,
      offline: !!b.offline,
      ...(lic.armed ? { offlineLicense: { start: lic.start, end: lic.end, plan: lic.plan } } : {}),
      ...(rolledBack ? { clockAnomaly: true } : {}),
    };
  } catch {
    // A school licensed by a vendor-signed key needs no lease at all: the key is the
    // entitlement, and nothing was fetched to produce it. Without a key there is no
    // authority to run on, so the refusal below stands.
    if (lic.armed && lic.open)
      return {
        status: b.offline || b.error ? "offline-valid" : "active",
        open: true,
        end: lic.end,
        paid: lic.end,
        plan: lic.plan,
        revision: 0,
        checked: b.checked,
        server: b.server,
        offline: !!b.offline,
        offlineLicense: { start: lic.start, end: lic.end, plan: lic.plan },
      };
    // A school holding a key that has simply run out is not a school with a network
    // problem. Say which, and say the date: it is the fact the office acts on.
    const ended = lic.armed && !lic.open && at >= lic.end;
    return {
      status: "unavailable",
      open: false,
      message: lic.armed
        ? ended
          ? `Your licence ended on ${new Date(lic.end * 1000).toISOString().slice(0, 10)}. Renew it, or paste the key for the new term.`
          : UNAVAILABLE
        : UNLICENSED,
      licensed: lic.armed,
      server: b.server,
      checked: b.checked,
      ...(rolledBack ? { clockAnomaly: true } : {}),
    };
  }
}
export function secureFile(file, data) {
  mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  writeFileSync(file, data, { mode: 0o600, flag: "wx" });
}
export const read = (dir, f) => readFileSync(path.join(dir, f), "utf8");
export function knownFile(dir, f, fn) {
  if (!existsSync(path.join(dir, f))) secureFile(path.join(dir, f), fn());
  return read(dir, f);
}
export function log(list, actor, label, detail = "") {
  list.unshift({ id: id("EV"), at: now(), actor, label, detail });
  if (list.length > 1200) list.length = 1200;
}
