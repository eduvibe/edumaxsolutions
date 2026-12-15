import { DB, hash, token, id, text, need, now, makeLease, read, log } from "./core.mjs";
import { planOptions, termEnd } from "../shared/license-plans.mjs";
import path from "node:path";
import { vendorPayments } from "./billing-provider.mjs";
import { registryBilling } from "./registry-billing.mjs";
import { applyDue, confirmGrant, grantDates } from "./renewal-grants.mjs";
import { outstanding, canDecline } from "../shared/billing.mjs";
import { makeLicenseKey, readLicenseKey } from "./license-key.mjs";
import { makeRelease, readRelease, newerThan, readVersion } from "../shared/release.mjs";
import { readFileSync } from "node:fs";
// A school may mint its own product ID at install, before it has ever spoken to the
// vendor. Claiming one records that ID here, so the dashboard can track and revoke it
// like any other school, without the vendor having invented the ID.
const LOCAL_PRODUCT = /^SCH-[0-9A-Z]{8,20}$/;
const validPlan = (v = "termly") => {
  need(
    planOptions.some(([k]) => v === k),
    "Choose a termly or yearly license.",
  );
  return v;
};
// ---------------------------------------------------------------------------------------------
// Who may publish a release, and where it may point.
//
// `publishRelease` signs a descriptor with the vendor's own key, and every school in the field
// verifies that signature. So whoever can call it can make every school download and run a file of
// their choosing. Until now the operator argument was accepted and never read: any caller holding a
// well-shaped 48-hex header could publish. On loopback that was internal trust; the moment the API
// sits behind someone else's dashboard it is a delivery path into every school.
//
// Two independent checks, because either alone is thin:
//
//   1. The caller must be a *configured* operator. Operators are named by the hash of their
//      identity header - the same hash that is already recorded as the actor on events. Naming
//      hashes rather than raw values means the config file cannot be replayed as a credential.
//   2. The download address must be on the vendor's own release host. Publishing is not "serve
//      whatever URL I give you"; it is "publish what I published". A release pointing anywhere
//      else is refused, because a school has no way to tell a good URL from a bad one.
//
// If no operator list is configured, publishing is refused outright rather than allowed. An
// unconfigured registry cannot publish, which is the safe direction: the failure is "can't ship a
// release" and not "anyone can".
const RELEASE_DEFAULT_HOST = "github.com";
export function releasePolicy(env = process.env) {
  const operators = String(env.BRAVO_RELEASE_OPERATORS || "")
    .split(/[\s,]+/)
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  need(
    operators.every((v) => /^[a-f0-9]{48}$/.test(v)),
    "BRAVO_RELEASE_OPERATORS must list 48-character operator hashes, separated by commas.",
  );
  const host = String(env.BRAVO_RELEASE_HOST || RELEASE_DEFAULT_HOST).trim().toLowerCase();
  need(
    /^[a-z0-9.-]+$/.test(host) && host.includes("."),
    "BRAVO_RELEASE_HOST must be a bare domain, for example github.com.",
  );
  return { operators: new Set(operators), host };
}
export function registry(
  dir,
  {
    payments = vendorPayments(),
    clock = now,
    // Injected so a test can drive the policy without mutating the process environment. Named
    // `publishPolicy` here because `release` is already a local in both publish functions.
    release: publishPolicy = releasePolicy(),
    // The hosted process supplies a synchronous in-memory store with asynchronous commits.
    // The local registry keeps its SQLite-backed DB by default.
    store = null,
  } = {},
) {
  // The download address must be on the release host, over https, and carry no credentials.
  // Parsed rather than string-matched: "https://github.com.evil.example/x" starts with the right
  // text and is a different site, which is exactly the bug a startsWith check would ship.
  function releaseHost(url) {
    let u;
    try {
      u = new URL(url);
    } catch {
      return null;
    }
    if (u.protocol !== "https:" || u.username || u.password) return null;
    const wanted = publishPolicy.host;
    const exact = u.hostname === wanted || u.hostname.endsWith("." + wanted);
    return exact ? u : null;
  }
  // The audit identity is already a hash of the header. Publishing additionally requires that hash
  // to be on the configured list.
  function mayPublish(operator) {
    need(
      publishPolicy.operators.size > 0,
      "No release operators are configured on this registry. Set BRAVO_RELEASE_OPERATORS to publish.",
      403,
    );
    need(
      publishPolicy.operators.has(String(operator || "").toLowerCase()),
      "This operator is not permitted to publish releases.",
      403,
    );
  }
  const db = store || new DB(path.join(dir, "vendor.sqlite")),
    priv = read(dir, "registry.signing.key");
  if (payments.realm) {
    const saved = db.get("billing-config", "realm");
    need(
      saved
        ? saved.realm === payments.realm
        : payments.realm !== "test" || !db.all("tenant").length,
      "Test and live billing must use separate registry directories and signing identities.",
    );
    if (!saved) db.put("billing-config", "realm", { realm: payments.realm });
  }
  // The hold a school is currently under, or null. A closed hold stays in the history
  // because the school has to be told about it once to claim its days back.
  function openHold(t) {
    const h = lastHold(t);
    return h && !h.until ? h : null;
  }
  function lastHold(t) {
    return t.holds && t.holds.length ? t.holds[t.holds.length - 1] : null;
  }
  function reply(t) {
    t.lastCheck = clock();
    // Restate the published release on every reply, so "what is current" is one fact
    // in one place - the operator cannot publish a release and forget to attach it.
    const current = currentRelease();
    if (current) t.release = current;
    else delete t.release;
    // The client statement: the minimum build the vendor supports. No URL, because the school
    // serves the client from its own disk - there is nothing for the vendor to point at. A school
    // the vendor has held back from updates is told nothing, so a held-back school changes nothing
    // on any device.
    const policy = db.get("client-policy", "required");
    if (policy && !t.updateHeld)
      t.client = {
        required: policy.required,
        ...(policy.notes ? { notes: policy.notes } : {}),
      };
    else delete t.client;
    const envelope = makeLease(t, priv, clock(), t.fixture ? undefined : payments.options);
    db.put("tenant", t.id, t);
    return { envelope, name: t.name };
  }
  function authenticate(b) {
    const t = db.get("tenant", String(b.school));
    need(
      t?.server && t.server === b.server && t.registration === hash(b.credential),
      "Registration not recognized.",
      403,
    );
    applyDue(t, clock());
    return t;
  }
  const billing = registryBilling(dir, db, payments, clock, authenticate, reply);
  // The one release the vendor currently publishes, signed with the same key that
  // signs licences. Stored as the signed string so what the school verifies is
  // byte-for-byte what the vendor signed, not a rebuild of it.
  const currentRelease = () => db.get("release", "current") || null;
  const publicKey = () => readFileSync(path.join(dir, "registry.public.pem"), "utf8");

  // Publish the release the fleet should move to. The body is signed here, with the
  // vendor's own key, and stored as signed: the school verifies the exact string the
  // vendor signed. A version that is not newer than the current one is refused, so a
  // release cannot be made to look like a downgrade to a school that has already moved.
  function publishRelease(b, operator) {
    mayPublish(operator);
    need(
      typeof b.version === "string" &&
        readVersion(b.version) &&
        Number.isSafeInteger(b.bytes) &&
        b.bytes > 0 &&
        typeof b.sha256 === "string" &&
        /^[0-9a-f]{64}$/i.test(b.sha256) &&
        typeof b.url === "string" &&
        b.url.startsWith("https://"),
      "A release needs a version, a size, a sha256 and an https download address.",
    );
    const target = releaseHost(b.url);
    need(
      target && target.href.split("#")[0] === b.url.split("#")[0],
      `A release must be downloadable over https from ${publishPolicy.host}.`,
    );
    const release = makeRelease(
      {
        version: b.version,
        bytes: b.bytes,
        sha256: b.sha256,
        url: b.url,
        notes: b.notes,
        published: clock(),
      },
      priv,
    );
    const body = readRelease(release, publicKey());
    const previous = currentRelease();
    const previousBody = previous ? readRelease(previous, publicKey()) : null;
    // Re-publishing the same version is allowed (a corrected upload of the same build),
    // but a lower one is refused: a school that already updated must never be told the
    // fleet is on an older version than it holds. An identical sync is a no-op so opening
    // the dashboard does not rewrite release history or its published timestamp.
    need(
      !previousBody || !newerThan(previousBody.version, body.version),
      "That version is older than the one already published.",
      409,
    );
    if (previousBody && ["version", "bytes", "sha256", "url", "notes"].every((key) => (previousBody[key] || "") === (body[key] || ""))) {
      return { release: previousBody, signed: previous, unchanged: true };
    }
    db.put("release", "current", release);
    db.put("release-history", body.version, { release, by: operator, at: clock() });
    return { release: body, signed: release };
  }
  // A client build is NOT published by the vendor. Measured: `dist/student-setup-base.exe` is
  // built into the school installer and served by the school at /setup/<ticket>/Bravo-Student-
  // Setup.exe, with a per-device profile appended as trailer data. So there is no client download
  // URL for the vendor to give out, and an earlier version of this function was wrong to offer one.
  //
  // What the vendor can state is the *minimum* client version it supports. The school enforces it
  // with the build it actually serves - which is why `required` is checked against the school's
  // own base before it is ever applied (see `client-policy` below).
  function publishClientRelease(b, operator) {
    mayPublish(operator);
    need(
      typeof b.version === "string" && readVersion(b.version),
      "Enter the client version as three numbers, for example 0.23.0.",
    );
    const previous = db.get("client-policy", "required");
    need(
      !previous || !newerThan(previous.required, b.version),
      "That client version is older than the one already required.",
      409,
    );
    // Idempotent: stating the same minimum again is a no-op, so a retry does not rewrite the note.
    if (previous && previous.required === b.version && (previous.notes || "") === (typeof b.notes === "string" ? b.notes.slice(0, 300) : previous.notes || ""))
      return { required: b.version };
    db.put("client-policy", "required", {
      required: b.version,
      notes: typeof b.notes === "string" ? b.notes.slice(0, 300) : "",
      at: clock(),
      by: operator,
    });
    return { required: b.version };
  }

  function tenant(space, name, fixture = false, operator = "", plan = "termly") {
    need(
      db.all("tenant").filter((t) => t.space === space && !t.deletedAt).length < 40,
      "Workspace school limit reached.",
      409,
    );
    const created = clock(),
      secret = "STUDIO-" + token(12).toUpperCase(),
      t = {
        id: id("SCH"),
        space,
        operator,
        name: text(name, "School name", 90),
        fixture,
        created,
        plan: validPlan(plan),
        paid: termEnd(created, plan),
        status: "active",
        seq: 0,
        keyHash: hash(secret),
        keyEnd: created + 1800,
        server: null,
        registration: null,
        events: [],
      };
    log(t.events, "Registry", "School registered", "One-time key issued");
    db.put("tenant", t.id, t);
    return {
      school: t.id,
      name: t.name,
      key: secret,
      keyEnd: t.keyEnd,
      plan: t.plan,
      paid: t.paid,
    };
  }
  // Durability boundary for hosted stores. SQLite statements are already committed when
  // returned; libSQL batches commit asynchronously and must be awaited before an HTTP success.
  async function settled() {
    if (store && typeof store.settled === "function") await store.settled();
  }
  function health() {
    return store && typeof store.health === "function" ? store.health() : { ok: true };
  }
  function list(space, operator) {
    // What is stored is the signed string, not a parsed body: the version has to be read
    // out of it the same way the school reads it, or "is this school behind" is answered
    // against an undefined version and every school silently looks current.
    const published = currentRelease(),
      publishedVersion = published ? readRelease(published, publicKey()).version : null;
    return (
      db
        .all("tenant")
        // A school that claimed its own product ID belongs to this registry's books
        // outright: it was never created inside a workspace, so any operator here
        // must be able to see it, price its term and revoke it.
        // A school that introduced itself with its own product ID is on this registry's
        // books, so any operator may see it. Other schools are scoped by registry workspace;
        // the hosted Bravo Central edge gives all authorized staff one shared workspace.
        .filter((t) => !t.deletedAt && (t.fixture ? t.space === space : t.claimed ? true : t.space === space))
        .map((t) => {
          if (applyDue(t, clock())) db.put("tenant", t.id, t);
          return t;
        })
        .map((t) => ({
          id: t.id,
          name:
            t.fixture && t.name === "Cedarfield College" ? "Cedarfield Secondary School" : t.name,
          fixture: t.fixture,
          testData: t.testData === true,
          local: !!t.local,
          status: openHold(t)
            ? "held"
            : t.status === "active" && t.paid <= clock()
              ? "expired"
              : t.status,
          hold: lastHold(t),
          registered: !!t.server,
          server: t.server,
          servers: t.servers || (t.server ? [t.server] : []),
          created: t.created,
          paid: t.paid,
          plan: t.plan,
          seats: Number.isSafeInteger(t.seats) ? t.seats : null,
          // An agreed price, and the note explaining it. Absent means the published table.
          price: t.price || null,
          priceNote: t.priceNote || null,
          // What the school says it runs, and whether the published release is newer.
          // A school that has never reported a build is `null`, never "up to date":
          // silence is not the same fact as being current.
          build: t.build || null,
          buildSeen: t.buildSeen || null,
          buildBehind: !!(publishedVersion && (!t.build || newerThan(publishedVersion, t.build))),
          // A school the vendor has deliberately held back from updates, with the
          // reason: an unexplained hold is indistinguishable from a forgotten one.
          updateHeld: t.updateHeld || null,
          students: t.students || null,
          keyState: t.server
            ? "Redeemed"
            : !t.keyHash
              ? "Cancelled"
              : t.keyEnd <= clock()
                ? "Expired"
                : "Available",
          keyEnd: t.keyEnd,
          lastCheck: t.lastCheck,
          renewal: t.renewal,
          ...(t.renewal?.method ? { invoice: billing.summary(t) } : {}),
          reconciliation: db.all("payment-review:" + t.id),
          events: t.events.slice(0, 40),
        }))
    );
  }
  // Internal aggregate for authenticated dashboard diagnostics. Return records only to the
  // server-side route so it can disclose an integer count without exposing tenant data.
  function everyTenant() {
    return db.all("tenant");
  }
  // A hosted Bravo Central deployment is one business registry with several separately
  // authenticated staff identities. Consolidate records created by earlier per-operator
  // workspaces into the shared hosted workspace without changing their signing keys, terms,
  // owners or event history. Fixtures and school-claimed product IDs keep their existing
  // scope semantics.
  function mergeWorkspace(space) {
    return db.tx(() => {
      let moved = 0;
      for (const t of db.all("tenant")) {
        if (!t.fixture && !t.claimed && t.space !== space) {
          t.space = space;
          db.put("tenant", t.id, t);
          moved += 1;
        }
      }
      return moved;
    });
  }
  function internal(op, b) {
    if (["billing-start", "billing-check", "billing-resume"].includes(op))
      return billing.request(op, b);
    if (op === "release-key")
      return db.tx(() => {
        const t = authenticate(b);
        return billing.release(t);
      });
    return db.tx(() => {
      if (op === "claim") {
      // A school may report its key on first hello. That key states the seats it bought;
      // recording it is what makes the dashboard's number the same as the school's.
      // Never raise the cap from what the school says about itself: only from its key.
        // The school said hello with the ID it minted for itself. Its identity is
        // fixed and permanent, so a claim is idempotent: the first one creates the
        // record, later ones only acknowledge it, and neither extends the term.
        const pid = String(b.product || "")
            .trim()
            .toUpperCase(),
          credential = text(b.credential, "Registration", 128, 32),
          server = text(b.server, "Server identity"),
          name = text(b.name, "School name", 90);
        need(LOCAL_PRODUCT.test(pid), "That is not a product ID, for example SCH-1A2B3C4D.");
        let t = db.get("tenant", pid);
        need(!t?.deletedAt, "This school ID belongs to a removed test record and cannot be reused.", 410);
        if (!t) {
          const created = clock();
          t = {
            id: pid,
            // Kept for the audit trail; a claimed school is visible to the whole
            // registry rather than owned by one workspace.
            space: b.space || null,
            // Introduced itself, so it is on the whole registry's books.
            claimed: true,
            operator: null,
            name,
            fixture: false,
            local: true,
            created,
            plan: validPlan(b.plan),
            paid: created,
            status: "active",
            seq: 0,
            server,
            servers: [],
            registration: hash(credential),
            events: [],
          };
          log(t.events, "Registry", "School claimed its product ID", pid);
        } else {
          need(t.local, "That product ID belongs to a school this registry issued.", 409);
          need(t.status !== "revoked", "This registration has been revoked.", 403);
          // A reinstall is a new server identity on the same school. It keeps the
          // term and the history; it is not a second activation.
          need(t.status !== "revoked", "This registration has been revoked.", 403);
          if (t.server !== server) {
            t.servers = [...new Set([...(t.servers || []), t.server].filter(Boolean))];
            t.server = server;
            t.registration = hash(credential);
            log(t.events, "Registry", "Server identity re-adopted", pid);
          }
        }
        // A school that commissioned on this PC before the vendor had ever heard of
        // it claims that ID here. The first claim is also the binding: the product ID
        // belongs to the PC, so the server that claims it first is the one it runs on.
        if (!t.claimBinding) {
          t.claimBinding = {
            server,
            registration: hash(credential),
            at: clock(),
          };
          if (!t.server) {
            t.server = server;
            t.registration = hash(credential);
          }
        }
        t.servers = [...new Set([...(t.servers || []), server].filter(Boolean))];
        // A school that already holds a key says so, so this registry records the
        // same term instead of reporting the school as unpaid behind its back.
        if (typeof b.key === "string" && b.key.trim()) recordKey(t, b.key, clock());
        // How many students it teaches. Advisory only: it never raises the cap, because
        // that is what was bought, but it is what lets the dashboard warn a school at
        // 310 of 320 before its registrar hits the wall mid-admission.
        if (Number.isSafeInteger(b.students) && b.students >= 0)
          t.students = { count: b.students, at: clock() };
        db.put("tenant", t.id, t);
        applyDue(t, clock());
        return reply(t);
      }
      if (op === "fixture") {
        const old = db.all("tenant").find((t) => t.space === b.space && t.fixture);
        if (!old) return tenant(b.space, "Cedarfield Secondary School", true);
        need(!old.server, "Practice school already registered.", 409);
        const key = "STUDIO-" + token(12).toUpperCase();
        old.keyHash = hash(key);
        old.keyEnd = clock() + 1800;
        db.put("tenant", old.id, old);
        return { school: old.id, key };
      }
      let t = db.get("tenant", String(b.school));
      need(t, "Unknown school registration.", 404);
      need(!t.deletedAt, "This test registration was removed and can no longer be activated.", 410);
      if (op === "enrol") {
        const server = text(b.server, "Server identity"),
          credential = text(b.credential, "Registration", 128, 32);
        // Reinstalling the server software minted a new identity on the same PC.
        // The product ID is the truth, so the registration adopts the new server
        // identity while the original one is kept on record for the audit trail.
        // This is not a second free activation: the term is unchanged.
        const readopt =
          !!t.server &&
          t.server !== server &&
          hash(b.credential) !== t.registration &&
          t.status !== "revoked" &&
          t.paid > clock();
        need(
          // A reinstall presents the same product ID with a fresh server identity and
          // credential, and re-adopts the record; replaying the same registration is
          // a second binding, not a reinstall. A first binding brings the key it was
          // issued - the older enrollment key, or the signed activation key now that
          // a vendor issues keys against the ID the school minted.
          readopt ||
            (!t.server &&
              t.status === "active" &&
              t.paid > clock() &&
              ((t.keyHash && t.keyEnd > clock() && hash(b.key) === t.keyHash) ||
                (t.license?.key && String(b.key || "").trim() === t.license.key))),
          "Enrollment key is invalid, expired or already used.",
          403,
        );
        const previous = t.server;
        // Every server identity this product ID has used, so a reinstall is visible
        // on the dashboard instead of silently replacing the record.
        t.servers = [...new Set([...(t.servers || []), previous].filter(Boolean))];
        t.server = server;
        t.registration = hash(credential);
        t.keyHash = null;
        log(
          t.events,
          "School server",
          readopt ? "Server reinstalled; identity re-adopted" : "Enrollment redeemed",
          readopt ? `${previous} → ${server}` : server,
        );
      } else {
        need(
          // Recording a signed key for a school the vendor already claimed is an
          // internal operator action, not a request from the school's server.
          ["refresh", "renewal-request", "activate-renewal", "import-offline-key"].includes(op) &&
            t.server === b.server &&
            t.registration === hash(b.credential),
          "Registration not recognized.",
          403,
        );
      }
      applyDue(t, clock());
      // The build the school is running. It is the school's own claim, so it decides
      // nothing - it exists so the vendor can see which schools are behind, and so a
      // release that goes wrong can be traced to a version. Only a plain version is
      // stored: anything else is ignored rather than written into the record.
      if (op === "refresh" && typeof b.build === "string") {
        const v = b.build.trim().slice(0, 20);
        if (/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v) && v !== t.build) {
          t.build = v;
          t.buildSeen = clock();
          db.put("tenant", t.id, t);
          log(t.events, "School server", "Build reported", v);
        }
      }
      if (op === "renewal-request") {
        need(
          !outstanding(t.renewal) ||
            (!t.renewal.method && ["Pending", "Key issued"].includes(t.renewal.status)),
          "Finish the existing renewal first.",
          409,
        );
        need(t.status !== "revoked", "This registration has been revoked.", 403);
        const plan = validPlan(b.plan);
        if (["Pending", "Key issued"].includes(t.renewal?.status))
          need(
            plan === (t.renewal.plan || "termly"),
            "An existing request has a different plan. Contact the registry.",
            409,
          );
      }
      if (op === "renewal-request" && !["Pending", "Key issued"].includes(t.renewal?.status)) {
        // A request records intent only. It cannot change paid-through, status or lease authority.
        need(
          (b.previous || null) === (t.renewal?.id || null),
          "The renewal record changed; verify the license again.",
          409,
        );
        t.renewal = {
          id: id("REN"),
          status: "Pending",
          plan: validPlan(b.plan),
          requested: clock(),
        };
        log(t.events, "School server", "Renewal requested", t.renewal.id);
      }
      if (op === "adopt") {
        // A reinstalled server presents its product ID with a new server identity.
        // Re-adoption keeps the original product ID, term and audit trail; it does
        // not reset paid-through and it is refused for a revoked registration.
        const server = text(b.server, "Server identity"),
          credential = text(b.credential, "Registration", 128, 32);
        need(t.server && t.status !== "revoked", "This registration cannot be re-adopted.", 403);
        need(t.paid > clock(), "This registration has expired. Renew it instead.", 409);
        if (t.server !== server) {
          const previous = t.server;
          t.servers = [...new Set([...(t.servers || [previous]), previous])];
          t.server = server;
          t.registration = hash(credential);
          log(t.events, "Registry", "Server identity re-adopted", `${previous} → ${server}`);
          db.put("tenant", t.id, t);
        }
        return reply(t);
      }
      if (op === "import-offline-key") {
        // The vendor dashboard records a key issued offline, so the school is
        // tracked like an online activation: the same lease restates its term, and
        // revoking the registration still cuts it off when the school next connects.
        let g;
        try {
          g = readLicenseKey(b.key, readFileSync(path.join(dir, "registry.public.pem"), "utf8"));
        } catch (e) {
          need(false, "That is not an activation key this registry signed.", 400);
          void e;
        }
        // A key is for a school, never for a machine: a reinstall must not make a
        // paid term unimportable.
        need(g.school === t.id, "This key was issued for a different school.", 409);
        need(g.end > clock(), "This key has already expired.", 409);
        t.license = {
          key: String(b.key).trim(),
          plan: g.plan,
          start: g.start,
          end: g.end,
        };
        t.paid = Math.max(t.paid, g.end);
        t.plan = g.plan;
        if (t.status !== "revoked") t.status = "active";
        // A hold is a decision about the school, not about the term; importing a key
        // must not lift it. Only `resume` does.
        log(t.events, "Registry operator", "Offline key imported", b.key.slice(0, 12));
        db.put("tenant", t.id, t);
        return reply(t);
      }
      if (op === "activate-renewal") {
        // A key identifies one grant on one bound registration. Date and plan never come from the school.
        const r = t.renewal,
          k = t.renewKey,
          at = clock();
        need(
          t.status !== "revoked" &&
            r?.status === "Key issued" &&
            k &&
            k.server === t.server &&
            k.request === r.id &&
            r.redeemBy > at &&
            r.paidThrough > at &&
            typeof b.key === "string" &&
            b.key.length <= 100 &&
            hash(b.key.trim()) === k.digest,
          "Renewal key is invalid, expired or already used for this registration.",
          403,
        );
        confirmGrant(t, at);
        delete t.renewKey;
        db.del("key-mail", r.id);
        log(t.events, "School server", "Renewal key activated", r.id);
      }
      return reply(t);
    });
  }
  // Issue a key for a product ID the school shows on its own screen. This is the
  // whole vendor job: the vendor never creates a school, never names one, and never
  // needs to reach it. Recording the ID here is what lets the dashboard track and
  // revoke the school afterwards.
  // Record a key this registry signed against a school. Used both by the operator
  // pasting a hand-issued key and by a school that presents the key it already holds
  // when it says hello - so the dashboard's view is never blind to a paid term.
  function recordKey(t, key, at) {
    let g;
    try {
      g = readLicenseKey(key, readFileSync(path.join(dir, "registry.public.pem"), "utf8"));
    } catch {
      need(false, "That is not an activation key this registry signed.", 400);
    }
    need(g.school === t.id, "This key was issued for a different school.", 409);
    need(g.end > at, "This key has already expired.", 409);
    // A key that is already the live or scheduled grant on this school is recorded
    // for the dashboard and nothing more. The dates of a grant are decided here, by
    // the renewal machinery, not by whichever key the school happens to present.
    const r = t.renewal,
      known =
        (t.license && t.license.end === g.end && t.license.plan === g.plan) ||
        (!!r && ["Scheduled", "Activated"].includes(r.status) && r.paidThrough >= g.end);
    t.license = {
      key: String(key).trim(),
      plan: g.plan,
      start: g.start,
      end: g.end,
    };
    // Seats stated by the key are a purchase, so they set the record's cap unless the
    // dashboard has already granted more. A key cannot raise a cap it did not sell.
    if (Number.isSafeInteger(g.seats) && g.seats > 0)
      t.seats = Math.max(Number(t.seats) || 0, g.seats);
    if (!known) {
      t.paid = Math.max(t.paid, g.end);
      t.plan = g.plan;
      if (t.status !== "revoked") t.status = "active";
    }
    return g;
  }
  function issueFor(space, b, operator) {
    const pid = String(b.product || "")
        .trim()
        .toUpperCase(),
      name = text(b.name || pid, "School name", 90),
      plan = validPlan(b.plan),
      start = Number.isSafeInteger(b.start) ? b.start : clock(),
      end = Number.isSafeInteger(b.end) ? b.end : termEnd(start, plan);
    need(LOCAL_PRODUCT.test(pid), "That is not a product ID, for example SCH-1A2B3C4D.");
    // Student seats. Omitted means no cap, which is what every existing school has; a number
    // is a promise the school cannot exceed until someone buys more.
    const seats = Number.isSafeInteger(b.seats) && b.seats > 0 ? b.seats : null;
    need(
      b.seats === undefined || seats !== null || b.seats === null,
      "Enter the number of students this license covers, or leave it empty for no limit.",
    );
    need(end > start, "The end date must come after the start date.");
    let t = db.get("tenant", pid);
    need(!t?.deletedAt, "This school ID belongs to a removed test record and cannot be reused.", 410);
    if (!t) {
      const created = clock();
      t = {
        id: pid,
        space,
        operator,
        name,
        fixture: false,
        local: true,
        testData: b.testData === true,
        created,
        plan,
        paid: created,
        status: "active",
        // What this school bought, in students. `null` is "no limit" and is not zero:
        // a school with no cap must not read as a school with no students.
        seats,
        // A hold is the vendor pausing a term, not ending it: the key is still valid,
        // the term still has days left, and the days that pass while held are given
        // back on resume. It lives in a history rather than in `status`, because
        // `revoked` is cleared by any key the school presents, and because a closed
        // hold must still be stated to the school once so it can claim the days back.
        holds: [],
        seq: 0,
        server: null,
        servers: [],
        registration: null,
        events: [],
      };
      log(t.events, "Registry operator", "School registered by product ID", pid);
    }
    const key = makeLicenseKey(
      { productId: pid, plan, start, end, issued: clock(), seats: seats ?? undefined },
      priv,
    );
    // A key raised without a seat argument keeps whatever the school already bought,
    // so re-issuing a term never silently removes a cap.
    if (seats !== null) t.seats = seats;
    // One way to record a key, whether the operator just issued it or the school
    // presented it on a later hello.
    recordKey(t, key, clock());
    // An operator who names an end date has decided the term, and that decision can
    // shorten one as well as lengthen it. Nothing less explicit ever shortens.
    if (Number.isSafeInteger(b.end)) t.paid = end;
    log(
      t.events,
      "Registry operator",
      "Activation key issued",
      `${plan} to ${new Date(end * 1000).toISOString().slice(0, 10)}`,
    );
    db.put("tenant", t.id, t);
    return {
      school: t.id,
      name: t.name,
      key,
      plan,
      start,
      end,
      paid: t.paid,
      seats: t.seats ?? null,
      operator,
    };
  }
  function action(space, b, operator) {
    return db.tx(() => {
      if (b.op === "register") return issueFor(space, b, operator);
      // Publishing a release is about the fleet, not one school, so it is answered
      // before the per-school lookup below.
      if (b.op === "publishRelease") return publishRelease(b, operator);
      if (b.op === "publishClientRelease") return publishClientRelease(b, operator);
      let t = db.get("tenant", String(b.school));
      need(
        t && (t.fixture ? t.space === space : t.claimed ? true : t.space === space),
        "School not in this workspace.",
        404,
      );
      need(!t.deletedAt, "This test registration was removed.", 410);
      applyDue(t, clock());
      let extra = {};
      switch (b.op) {
        case "reissue": {
          need(!t.server, "Already bound to a server.", 409);
          let key = "STUDIO-" + token(12).toUpperCase();
          t.keyHash = hash(key);
          t.keyEnd = clock() + 1800;
          extra = {
            school: t.id,
            key,
            keyEnd: t.keyEnd,
            plan: t.plan,
            paid: t.paid,
          };
          break;
        }
        case "cancelKey":
          need(!t.server, "Key already consumed.", 409);
          t.keyHash = null;
          break;
        case "declineRenewal":
          need(
            canDecline(t.renewal, clock()) && t.renewal.id === b.request,
            "No matching pending renewal.",
            409,
          );
          delete t.renewKey;
          db.del("key-mail", t.renewal.id);
          Object.assign(t.renewal, { status: "Declined", decided: clock() });
          break;
        case "confirmTransfer":
        case "issueRenewal":
        case "rotateRenewal": {
          const r = t.renewal,
            at = clock(),
            bank = r?.method === "bank",
            rotate = b.op === "rotateRenewal";
          need(
            t.server &&
              t.status !== "revoked" &&
              r?.method !== "online" &&
              (rotate || bank === (b.op === "confirmTransfer")) &&
              r?.status ===
                (rotate ? "Key issued" : bank ? "Awaiting transfer review" : "Pending") &&
              r.id === b.request &&
              (!rotate || b.issue === r.issue),
            "No matching renewal request or issue. Refresh the record.",
            409,
          );
          const plan = validPlan(r.plan),
            key = "BRAVO-R-" + token(18).toUpperCase();
          // Issuance/rotation does not change the existing license. Rotation invalidates the old secret.
          if (bank && !rotate) billing.recordTransfer(t, b);
          if (!rotate) Object.assign(r, grantDates(t, plan, at));
          const paidThrough = r.paidThrough;
          need(
            paidThrough > at,
            "This grant period has ended. Cancel it and request a new term.",
            409,
          );
          Object.assign(r, {
            status: "Key issued",
            plan,
            paidThrough,
            issue: id("ISS"),
            issued: at,
            redeemBy: Math.min(at + 7 * 86400, paidThrough),
          });
          t.renewKey = { request: r.id, server: t.server, digest: hash(key) };
          // Retain an encrypted key for the school's authenticated self-service retrieval path;
          // provider delivery remains supplementary and can be disabled without blocking school.
          billing.sealKey(t, key, plan);
          if (bank) {
            billing.queue(t, key);
            extra = { school: t.id, delivery: r.delivery };
          } else extra = { school: t.id, key, renewal: r };
          break;
        }
        case "importOfflineKey": {
          // The operator pastes the key they issued by hand, so the dashboard tracks the
          // same term the school already holds and revocation reaches it.
          recordKey(t, b.key, clock());
          extra = { school: t.id, paid: t.paid, plan: t.plan };
          break;
        }
        case "expire":
          need(payments.realm !== "live", "Test expiry is disabled on a live registry.", 403);
          if (t.renewal?.status === "Scheduled") t.renewal.status = "Cancelled";
          t.status = "expired";
          t.paid = clock();
          // Ending a term also voids the record of the key that stated it. Otherwise
          // the school would keep the term this decision just ended.
          delete t.license;
          delete t.renewKey;
          break;
        case "setPrice": {
          // A per-school price, for a promotion, a bundle or a long-standing customer.
          // The published table stays the default; this is the exception, and it is
          // recorded with who set it, why, and until when - because an exception with no
          // reason and no end date is how a price list quietly stops being true.
          need(
            b.price === null || (b.price && typeof b.price === "object"),
            "Send a price per plan, or null to go back to the published price.",
          );
          // An invoice is a snapshot: its amount was fixed when the school asked to pay,
          // and it is what the money must match - the checkout, the provider's callback and
          // the statement check all compare against it. Repricing underneath it would leave
          // a school holding a link or a receipt for an amount the registry no longer
          // expects, so the old order is closed first. One click, and the record shows both
          // quotes: what was declined, and what replaced it.
          need(
            !t.renewal ||
              !["Pending", "Awaiting payment", "Awaiting transfer review"].includes(
                t.renewal.status,
              ),
            "This school has a payment in progress at the old price. Decline it, then set the price.",
            409,
          );
          if (b.price === null) {
            delete t.price;
            log(t.events, "Registry operator", "Agreed price cleared", "published price applies");
            break;
          }
          const clean = {};
          for (const plan of ["termly", "yearly"]) {
            const n = b.price[plan];
            need(
              n === undefined || (Number.isSafeInteger(n) && n > 0 && n <= 99999999999),
              "A price is a whole number of kobo, above zero.",
            );
            if (n !== undefined) clean[plan] = n;
          }
          need(Object.keys(clean).length, "Enter at least one plan price.");
          need(
            typeof b.why === "string" && b.why.trim().length >= 3,
            "Say why this school has a different price, for the record.",
          );
          // Idempotent: the same agreement again changes nothing, so the audit note keeps the
          // date the price was actually agreed rather than the date the button was last pressed.
          const same =
            t.price &&
            Object.keys(clean).length === Object.keys(t.price).length &&
            Object.entries(clean).every(([k, v]) => t.price[k] === v);
          if (same && t.priceNote?.why === String(b.why).trim()) break;
          t.price = clean;
          t.priceNote = {
            why: text(b.why, "Price reason", 200),
            by: operator,
            at: clock(),
          };
          log(
            t.events,
            "Registry operator",
            "Agreed price set",
            Object.entries(clean)
              .map(([k, v]) => `${k} ${(v / 100).toFixed(2)}`)
              .join(", "),
          );
          break;
        }
        case "holdUpdate": {
          // Keep this school on the build it has while a release is investigated. The
          // school is not told anything special: the lease simply stops naming a newer
          // release, so nothing changes on that PC. Distinct from `hold`, which is about
          // the term and closes the school.
          const on = !!b.on;
          // Idempotent on purpose: a dashboard that retries after a timeout must not be told its
          // successful request failed. Repeating the current state is a no-op, not an error.
          if (on === !!t.updateHeld) break;
          if (on) {
            need(
              typeof b.why === "string" && b.why.trim().length >= 3,
              "Say why this school is being kept on its current build, for the record.",
            );
            t.updateHeld = { why: text(b.why, "Reason", 200), by: operator, at: clock() };
            log(t.events, "Registry operator", "Updates held back", t.updateHeld.why);
          } else {
            delete t.updateHeld;
            log(t.events, "Registry operator", "Updates allowed again", "");
          }
          break;
        }
        case "hold": {
          // Pause the term. Everything the school already has stays: the key, the
          // paid-through date. What changes is that the registry refuses to renew and
          // states a lease the school closes on.
          need(!openHold(t), "This school is already on hold.", 409);
          need(
            typeof b.reason === "string" && b.reason.trim().length >= 3,
            "A hold needs a reason, for the school and for the record.",
            400,
          );
          (t.holds ||= []).push({
            since: clock(),
            by: operator,
            reason: text(b.reason, "Hold reason", 200),
          });
          if (t.renewal?.status === "Scheduled") {
            // A scheduled grant must not take effect while the school is held.
            t.renewal.status = "Held";
          }
          break;
        }
        case "resume": {
          const h = openHold(t);
          need(h, "This school is not on hold.", 409);
          // The term is extended by the time it was paused. The school does the same
          // from the same signed statement, so a school that loses its store is told
          // the right date instead of having to be compensated by hand.
          const days = Math.floor(Math.max(0, clock() - h.since) / 86400),
            gain = days * 86400;
          Object.assign(h, { until: clock(), days, closedBy: operator });
          if (gain > 0) {
            if (t.license?.end) t.license.end += gain;
            t.paid += gain;
            if (Number.isSafeInteger(t.renewal?.paidThrough)) t.renewal.paidThrough += gain;
          }
          if (t.renewal?.status === "Held") t.renewal.status = "Scheduled";
          break;
        }
        case "deleteTestSchool": {
          need(t.testData === true, "Only records explicitly marked as test data can be removed.", 403);
          need(b.confirmation === t.id, "Type the exact school ID to confirm removal.", 400);
          const schoolId = t.id;
          // Remove the school and its registry-local billing/mail/reconciliation records in
          // this same transaction, regardless of whether an installation has bound or tested
          // payment flows. Keep global paid-charge / paid-transfer replay guards: those protect
          // other schools from reusing a charge or statement reference.
          const invoices = db.all("invoice").filter((invoice) => invoice.school === schoolId);
          const relatedIds = new Set(invoices.map((invoice) => invoice.id));
          if (t.renewal?.id) relatedIds.add(t.renewal.id);
          for (const invoice of invoices) db.del("invoice", invoice.id);
          for (const message of db.all("key-mail")) {
            if (relatedIds.has(message.id)) db.del("key-mail", message.id);
          }
          const reviewKind = "payment-review:" + schoolId;
          for (const review of db.all(reviewKind)) db.del(reviewKind, review.order);
          db.del("tenant", schoolId);
          return { removed: true, school: schoolId };
        }
        case "revoke":
          if (outstanding(t.renewal)) {
            t.renewal.status = "Cancelled";
            db.del("key-mail", t.renewal.id);
          }
          delete t.renewKey;
          t.status = "revoked";
          break;
        default:
          need(false, "Unknown registry action.", 404);
      }
      log(
        t.events,
        "Registry operator",
        {
          reissue: "Enrollment key rotated",
          cancelKey: "Enrollment key cancelled",
          confirmTransfer: "Transfer verified; key queued",
          importOfflineKey: "Offline activation recorded",
          issueRenewal: "Renewal key issued",
          rotateRenewal: "Renewal key replaced",
          declineRenewal: "Renewal request declined",
          expire: "Term expired",
          setPrice: "Agreed price changed",
          hold: "Term held",
          resume: "Hold lifted; term extended",
          deleteTestSchool: "Temporary test school removed",
          revoke: "Registration revoked",
        }[b.op],
        t.name,
      );
      db.put("tenant", t.id, t);
      return extra;
    });
  }
  return {
    list,
    everyTenant,
    mergeWorkspace,
    action,
    internal,
    billing,
    settled,
    health,
    close: () =>
      store && typeof store.close === "function" ? store.close() : db.conn.close(),
  };
}
