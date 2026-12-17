# The dashboard is the registry: what it talks to, and what it must own

This is the document for whoever builds the dashboard in the Edumax session. It is deliberately
narrow. §1–§6 of [`edumax-integration-answers.md`](edumax-integration-answers.md) remain the
authority on the database, the Paystack boundary, registration behaviour and the crypto contract;
this file answers one question — **how does the dashboard interact with the server, and where does
authentication live?** — and corrects three assumptions worth catching before they are built into
your screens.

Everything below marked *(measured)* was **run against this repository's code**, not inferred from
reading it. Re-run it rather than trusting the marker: `npm test` here, and the commands in
`docs/handoff/transfer-source/README-START-HERE.md` for the two trees in the archive.

> **Roles first: [`roles-and-communication.md`](roles-and-communication.md)** — what the registry, the
> licence, the dashboard and the school server are, and which may call which.
>
> **For the build itself, use [`edumax-page-and-dashboard-build.md`](edumax-page-and-dashboard-build.md).**
> This file remains the authority on *why* the boundary sits where it does; that file is the build
> sheet and the completion checklist.

---

## 0. Three corrections first

**1. "The dashboard is the central point for all online activities" — it is not the central point,
and it must not become one.** Two different things are being described, and they have very different availability
requirements:

| | The registry (issuer API) | The dashboard (operator UI) |
|---|---|---|
| What it is | the ten licensing operations, the payment webhook, the optional delivery drain | the four screens an operator clicks |
| Who calls it | **school servers**, over the internet, unattended, during the school day | one or two operators |
| If it is down | every renewal and every new activation fails; schools on a valid term keep working offline | nobody can issue or review anything until it is back |
| Where it runs | Next.js route handlers on the shared Edumax origin, backed by Turso | the existing dashboard page and bundle on the same site |

The registry and dashboard are both served on `https://www.edumaxsolutions.com.ng`; school-side
licensing calls remain public/server-to-server while staff dashboard calls require Bravo staff
authentication. The serverless route runtime uses a fresh Turso store per request under a shared
mutex rather than a long-lived SQLite process. Do not route the site's `/robots.txt` to licensing.

**2. "Issuing a key to make it work" is exactly right — but the key is not the only path, and the
first term has a trap.** There are three ways a school's first term can begin, and only one of
them is "admin issues a key":

| Path | Who acts | What happens | Emits a key? |
|---|---|---|---|
| **A. Offline key** | operator, in the dashboard (§1 below) | `register` signs a key for the school's Server ID, 4 or 12 months; the operator sends it by any channel; the school pastes it under *Administration → Server & license → Activate a key* | **yes** — `BRAVO-A1-…` |
| **B. Registry online payment** | the commissioned school's owner | `billing-start` → Paystack → verified webhook/status check → paid term is scheduled or activated | no — the signed lease updates; no key transport is needed |
| **C. Claim, no term** | the school, automatically | `claim` registers the Server ID and gets a lease with **zero paid days**, so the lease says `expired` | no |

**The trap in path A:** a key signed by `register` carries its own `start` and `end` — and those
dates are computed at the moment the operator issues it, **not** when the school pastes it. The
key is valid for `plan` months from `start`, and the school refuses a key whose `end` is already
past (`409 "This key has already expired. Ask the vendor for a current one."`). If your plan is
"issue a key at enrolment, school installs in three weeks", the key still burns its first three
weeks — the term runs from issue, not from activation. Two safe patterns, both supported today without a code change:

- issue the key **at or just before commissioning** (the dashboard flow assumes this — the form's
  copy says "the school activates itself"), or
- pass `start` explicitly when issuing, and tell the operator what that means.

And if an operator tries to re-register a term whose dates have already passed, the registry
answers `409 "This key has already expired."` *(measured)* rather than issuing a key the school
would refuse.

**Status of this, stated once so it stops being ambiguous:** what is *settled* is that a key runs
from issue and nothing today makes it run from first use. What is *yours to decide* is whether that
is acceptable. If it is not, "valid from first use" is a change to the signing payload (§5.2 of the
answers doc) and has to be agreed before the first school is issued — not discovered after ten are.

Settled, and not a decision: **`start` and `end` can already be passed explicitly on `register`**
*(measured: `src/registry.mjs` reads `b.start` and `b.end`, falling back to now and `termEnd(start,
plan)`)*. So an operator can issue a key that begins on the commissioning date without any code
change. "Valid from first use" is only needed for the case where the date is not knowable in advance.

**Term length, also settled by measurement rather than by memory:** `termEnd` is **calendar months**,
clamped to the last valid day, not a fixed number of days. Four months from 31 Jan is 31 May
(120 days); from 31 Mar it is 31 Jul (122 days). `tests/term-length.test.mjs` pins this.

*(measured: `register` → `termly` from a start of `2027-01-31T10:00Z` gives `end` `2027-05-31T10:00Z`;
the same key pasted a day after that end is refused.)*

**3. Dashboard access is authenticated in the deployed app.** The dashboard accepts a Bravo staff
token; server handlers verify the token and `registry_manage` permission, then mint the operator
assertion from the verified stable staff ID. No browser-generated operator/workspace identity is
trusted. The details and refusal behavior are in §§2–4 below.

---

## 1. What the admin does: the four operations that issue a term

All four are `POST /bravo-central/api/action` with the action body as JSON. The dashboard sends them through
`mut()` in `web/registry-app.jsx`, which then reloads `POST /bravo-central/api/state`. Full contracts are in §4
of the answers doc; this is the operator's view.

**Issue a key (path A above)** — the screen is *School directory → Issue a key for a school*:

```json
{ "op": "register", "product": "SCH-1A2B3C4D", "name": "Example Grammar School",
  "plan": "termly" }
```

- `product` is the **Server ID the school shows on its own screen**, minted at install. Pattern
  `^SCH-[0-9A-Z]{8,20}$` — anything else is `400 "That is not a product ID, for example
  SCH-1A2B3C4D."` *(measured)*.
- `name` is 1–90 characters and is **for the registry's records only**; the school keeps its own.
  An **empty** `name` is not an error: it silently becomes the Server ID *(measured — worth
  catching in your form, because "SCH-1A2B3C4D" in a school list is unreadable)*.
- `plan` is `"termly"` (4 calendar months) or `"yearly"` (12), or `400 "Choose a termly or yearly
  license."`. Months are calendar months in UTC with end-of-month clamping: 31 Jan + 4 months is
  31 May, not 2 June *(measured)*. "4 months" is 120–123 days depending on the start date; it is
  not 16 weeks.
- optional `start`/`end` (unix seconds) override the computed term. Passing `end` is the only way
  an operator can **shorten** an existing term; nothing implicit ever shortens.

The reply is the one thing the operator must not lose:

```json
{ "school": "SCH-1A2B3C4D", "name": "…", "key": "BRAVO-A1-…", "plan": "termly",
  "start": 1796342400, "end": 1806796800, "paid": 1806796800, "operator": "<hash>" }
```

The dashboard shows `key` once, in a receipt with a **Copy enrollment details** button (School
ID + key together). It is not retrievable later: `keyState` becomes `Redeemed` after the school
uses it, and re-issuing is a separate, audited action. **Your build must keep that behaviour** —
a screen that can re-display a past key turns a one-time credential into a stored secret.

**First payment, before a school is activated.** Both payment methods start from the school's own
server (`billing-start`), which sends its product ID, server identity and credential — **so the
dashboard does not need to collect the server ID by hand**. Measured difference: a **bank** transfer
records immediately (`Awaiting transfer review`) even for a school that has never been activated,
because nothing external has to answer; an **online** checkout needs the registry to reach Paystack
while the school is connected, so it fails (`503`) for a school with no link. For a new school with
no internet, **bank transfer is the designed path**: the operator registers it, records the
transfer, and issues the key. There is deliberately **no operator action that creates a payment
link** — see `TERM-LIFECYCLE.md` §8.

**Updates.** The school reports `build` on `refresh` and the registry answers with a signed
`release` inside the lease — so the dashboard needs no new polling: show `build`, `buildBehind` and
`updateHeld` per school. Two operator actions: `publishRelease` (version, bytes, sha256, https url,
notes) and `holdUpdate` (`{school, on, why}`), which stops the lease naming a release so that school
simply stays where it is. A school that has never reported a build is `null`, **not** "current".
The bell and the restart prompt are the school's own; see `TERM-LIFECYCLE.md` §3. An update is
**downloaded and prepared** when the admin accepts it, and applied only on a separate restart — and
never while an examination is running.

**Client versions.** A client build belongs to the **school**: it ships inside the school build and
the school serves the client's own file payload at `/client-update.zip` on its address. (Not the
setup EXE — a student setup refuses to install over an existing client, so it cannot be an update
channel.) The vendor states only the **minimum supported client version** (`publishClientRelease`, no
URL) and the lease carries it. The school sets what it requires (`client-version-set`, owner only)
and **may only require the build it actually serves** — the refusal says which, and repeating the
same requirement is a no-op rather than an error. A device that is behind may sign in and nothing
else — no exams, no results — and its `state` carries
`clientUpdate { required, device, stale, latest, from: 'school', notes, blocked[] }`. **A school with
no requirement restricts nobody.**

**Surface the requirement control.** It is wired: a stale device fetches, verifies, stages and then
applies the update on the next restart, and its `connection.json` is untouched so it never
re-pairs. Show the control, show `blocked[]` as the consequence list, and show the update action —
a device told it is behind with no way to act would be the silent refusal this replaced.

**Prices are per school.** The registry decides the amount (the published table, or this school's
agreement), the checkout is initialised from that invoice, and Paystack's amount is checked against
it — so a school cannot pay a price it was not quoted, and a promotion cannot leak to another
school. **Give `setPrice` its own permission**: it is the one action here that changes revenue.
Never send a percentage or a client-computed amount. **Quote the amount the registry reports** —
the dashboard does not price anything. **An open order blocks `setPrice`** (`409 "This school has a
payment in progress at the old price. Decline it, then set the price."`): an invoice is a snapshot
that the checkout, the provider callback and the statement check all compare against. The dashboard
should offer *decline, then set the price* instead of showing the refusal. Full cases and the
checkout sequence in `TERM-LIFECYCLE.md` §7 and §9.

**Student seats.** `register` takes `seats`, the number of students the licence covers. The number
travels in the signed key and in every lease, and the school refuses an admission that would exceed
it — as a whole batch, with the arithmetic in the message: *"This license covers 320 students and
the school has 300. There is room for 20 more."* The list shows `seats` (what was bought), and
`students: {count, at}` (what the school last reported, advisory only — it never raises the cap).
**To sell more seats, `register` the same school with a bigger `seats`**; the next lease raises the
limit and admissions work immediately, with no reinstall. A key that states no `seats` means *no
limit*, never zero. The census rule is one function (`seatCount`): students who have not left or
graduated. Full worked cases in `TERM-LIFECYCLE.md` §6.

**The other operator actions.** They do not all behave alike, and two of them are narrower than
their names suggest — check these before writing screens:

| Op | Body | Effect | Returns a credential? |
|---|---|---|---|
| `register` | `{product, name, plan, start?, end?, seats?}` | issue an activation key. `seats` is the student count the licence covers; omitted means no limit, and re-issuing without it **keeps** the school's existing cap | key |
| `setPrice` | `{school, price: {termly?, yearly?} \| null, why}` | **the price this one school pays.** `why` is required (`400 "Say why this school has a different price, for the record."`). The published env price stays the default; `price: null` clears the agreement. Shown on the row as `price` + `priceNote {why, by, at}` | no |
| `hold` | `{school, reason}` | **suspends the term without ending it.** `reason` is required (`400 "A hold needs a reason, for the school and for the record."`). States `holdSince` in the lease and `status: "held"` in the list; the school closes at its next refresh. **A pasted key does not lift it** — only `resume` does. `409 "This school is already on hold."` twice | no |
| `resume` | `{school}` | lift the hold and **give the paused days back**: the term's `end`, the registry's `paid`, and any scheduled renewal all move out by the whole days held. `409 "This school is not on hold."` | no |
| `revoke` | `{school}` | registration revoked — the school is told it is revoked and the decision is **cleared by the next key it presents**, so it is not a lock. Use `hold` for suspicion, `revoke` for the end of the relationship | no |
| `expire` | `{school}` | end the term now. **Refused on a live registry** (`403 "Test expiry is disabled on a live registry."`); in test it deletes the licence and the school re-applies its key. Never wire this to a "cancel" button | no |
| `reissue` | `{school}` | **not a replacement activation key.** A 30-minute `STUDIO-…` secret on a record **that has not yet bound a server**; `409 "Already bound to a server."` afterwards. The dashboard labels it *Rotate enrollment key*, and only offers it while `registered` is false | `STUDIO-…`, valid 30 min |
| `cancelKey` | `{school}` | invalidate that outstanding `STUDIO-…` secret; `409 "Key already consumed."` once bound | no |
| `issueRenewal` / `rotateRenewal` | `{school, request, issue?}` | issue (or rotate, which invalidates the previous secret) the **renewal** key for a pending request | `BRAVO-R-…` |
| `declineRenewal` | `{school, request}` | decline a pending renewal request | no |
| `confirmTransfer` | `{school, request, amount, statementRef}` | operator confirms a bank transfer against the statement; registry seals the one-time key for the school to fetch through `release-key`, and may also queue optional email/WhatsApp delivery | school reads the key from its own screen; provider delivery is supplementary |

**So there is no "re-send the activation key" action, and that is deliberate.** The activation key
is the *first* credential; once the school has bound its Server ID the record's `keyHash` is
cleared, and the only credential that can exist afterwards is a renewal key. If a school loses its
key before binding, the operator issues a **new** term (`register` again, which supersedes the
unused one and is audited); if it loses it after binding, the school does not need a key again —
it refreshes for a signed lease, and the operator's lever is `issueRenewal`. Do not build a
"show me the key again" screen: there is nothing to show.

**Suspension, and why it is not revocation.** These are different events with different
consequences, and the dashboard must not offer one button for both:

| | **Hold** (`hold`/`resume`) | **Revoke** (`revoke`) |
|---|---|---|
| What the school is told | "on hold", with the vendor's reason, and the date it started | "revoked by the vendor" |
| What happens to the term | **paused** — the days are given back on resume | left as it was; renewal and commerce are refused |
| Can the school clear it | no — not by pasting a key, not by reinstalling | yes, by presenting any key it still holds |
| How it ends | `resume`, which extends the term by the days held | a new grant, or nothing |
| Use it for | an investigation, a directive, a dispute under review | the end of the relationship |

Measured behaviour of a hold: a termly school held on 1 Dec, resumed 31 Dec, comes back with its
end moved from 1 Apr to 1 May; a school that was **offline for the whole hold** comes back with
the same 30 days, because a closed hold stays stated in the lease until the school has claimed it.
A held school's lease says `expired` (that is what closes it) **and** carries `holdSince`, so the
office screen can say why. `hold` also parks a scheduled renewal: it cannot take effect while the
school is held, and it returns to `Scheduled` on resume.

---

## 2. Shared-origin routes and separate trust boundaries

Bravo Central runs as Next.js handlers on `https://www.edumaxsolutions.com.ng`; it does not require a new DNS name or a separate listener. The school-facing public routes and the staff dashboard routes are deliberately separate:

| Route | Method | Caller and boundary |
|---|---|---|
| `/license/<op>` | `POST` | school servers over public HTTPS; JSON, no browser `Origin`; `claim`, `adopt`, and `enrol` introduce/recover an unbound registration, while other operations verify the stored binding |
| `/license/release-key` | `POST` | an authenticated school retrieves its own still-unredeemed renewal key; returns `null` after redemption or expiry |
| `/license/public-key` | `GET` / `HEAD` | public Ed25519 verification key only |
| `/payments/paystack` | `POST` | Paystack renewal webhook; exact raw body and signature |
| `/bravo-central/api/app` | `GET` | dashboard bootstrap; anonymous liveness exposes no counts; an authorized staff bearer may receive aggregate `registered` and `visibleToYou` counts only |
| `/bravo-central/api/state` | `POST` | authenticated Bravo staff with `registry_manage` |
| `/bravo-central/api/action` | `POST` | authenticated Bravo staff with `registry_manage` |

The site-owned `/robots.txt` is not mounted on a registry handler. The old authenticated `/api/bravo/registry/*` route remains only as a deprecated compatibility alias; dashboard screens call `/bravo-central/api/*` and new clients must use those contract paths.

School licensing/payment calls do not share the staff authentication path. Licensing requests reject any `Origin`, bound their JSON bodies, and use school credentials/leases. Paystack processing preserves the request bytes and `x-paystack-signature`, then independently verifies matching renewal references with Paystack; unrelated shared-account activation references stay on their separate fulfillment path, and unknown events are acknowledged/ignored by that path.

## 3. Dashboard authentication, identity and workspace

The dashboard presents a Bravo staff-token sign-in. Its credential stays in the current tab's `sessionStorage` and is sent only to the same-origin dashboard handlers. Each state/action handler validates the bearer against the Bravo staff table and requires `registry_manage` (or the existing environment super-admin bypass).

Only after that verification does the trusted server handler mint the short-lived `X-Bravo-Operator` HMAC assertion from the stable authenticated staff ID and `BRAVO_OPERATOR_SECRET`, then verify it through the licensing identity contract to obtain the audit actor. The browser never receives the HMAC secret and never computes or supplies a trusted assertion. Browser-provided `X-Bravo-Operator`, `X-Registry-Operator`, and workspace values are ignored. All authorized staff use the single hosted business workspace selected by server code; the verified operator remains the audit actor. The server consolidates earlier per-operator records into that shared workspace without changing school keys, terms, or other school-local state.

The dashboard API uses no-store, nosniff, no-referrer, noindex and a restrictive CSP on success and refusal responses. State/action bodies are bounded to 180 KB. A process-local failed-authentication budget allows 10 failures/minute per client address; authenticated operator actions allow 120/minute per operator. Excess requests receive `429` and `Retry-After`. These are per-process courtesy limits, not a distributed Vercel/WAF guarantee; edge-level rate limiting remains recommended.

| Request | Answer |
|---|---|
| `GET /bravo-central/api/app` without a bearer, or with an invalid/unauthorized bearer | `{ role:"vendor", hostedIssuer:true, build, store:"libsql", registered:null, visibleToYou:null, now, githubReleaseSync }` |
| `GET /bravo-central/api/app` with an authorized `registry_manage` bearer | same bootstrap plus aggregate `registered` and `visibleToYou` counts; no tenant records |
| `POST /bravo-central/api/state` | authenticated `{ tenants:[…], now, registered }` |
| `POST /bravo-central/api/action` | authenticated action-specific reply |
| wrong method on a known operation | `405` with a safe JSON explanation |
| invalid/missing staff bearer or missing `registry_manage` | `401` / `403` |
| oversized/invalid JSON | `413` / `400` |
| over budget | `429` with `Retry-After` |
| store/provider failure | `503`; never report an uncommitted write as successful |

## 4. Instance, persistence and delivery strategy

Vercel may execute multiple warm instances. Therefore every registry operation uses Shape 1: it opens a fresh Turso/libSQL store and registry for that request, then closes them after the response. The app's `withRegistry()` wrapper—not the handover store itself—acquires a short-lived atomic mutex row in Turso before loading the snapshot and releases it after queued writes settle and the health check passes. The handover store supplies atomic batches; the app-level wrapper serializes concurrent request snapshots. Do not cache a writable in-memory registry across requests.

The registry's existing Ed25519 signing identity is deployment configuration, not generated per request. Production fails closed unless `BRAVO_REGISTRY_SIGNING_KEY` is set to the existing key. Do not mint or rotate it during deployment. The outbox/release AES key is derived from the Ed25519 private seed using HKDF-SHA256 (`salt=bravo-billing-outbox`, `info=v1`); there is no separate billing-key environment variable. The signing private key and derived key are copied into mode-restricted temporary files for the licensing library's file interface and removed after each request. Rotating the signing key breaks trust and makes any sealed, unredeemed renewal key unreadable; with the configured production signing key unchanged, rotating `BRAVO_OPERATOR_SECRET` alone does not affect sealed keys.

The outbox and Vercel Cron drain apply only to optional Central registry renewal-key email/WhatsApp delivery after a staff-confirmed bank transfer; they are not the main Bravo CBT activation-order email flow. The school can retrieve its Central key through `POST /license/release-key` while it remains unredeemed and before `redeemBy`; the route returns `null` after redemption or expiry, so delivery is not a blocker. If scheduled, Cron retries pending outbox jobs every five minutes. No Vercel Cron schedule is currently configured; configure Production `CRON_SECRET` and add the schedule only if optional provider delivery is later enabled. The main Bravo CBT order flow uses `RESEND_API_KEY` and `EMAIL_FROM`; its protected order-status page displays the key with a copy button. WhatsApp is not needed for that flow.

## 5. What the dashboard must keep, and what it may replace

If Edumax builds its own dashboard, these are behavioural requirements rather than visual ones —
each one is enforced by the registry or by a test here, and losing it breaks a promise already
made to schools:

| Requirement | Why |
|---|---|
| The activation key is shown **once**, with a copy action | it is a one-time credential; `keyState` goes `Redeemed` after use |
| School ID and key are copied **together** | the school pastes both; a key alone prompts "Check the ID you gave the vendor" at commissioning |
| `register` is called with the **school's** Server ID, never one the dashboard invents | the key is bound to that ID; a mismatch is `403` at the school |
| `plan` is `termly` or `yearly` only, and the label shows the end date | 4 vs 12 calendar months, with clamping; operators read dates, not codes |
| Revoke is **not** presented as a delete | the record stays, revocation is a signed state, and it is reversible only by a new term |
| A renewal-in-progress blocks a **different** one | same plan is idempotent (a second `renewal-request` returns the same pending record); a different plan is `409 "An existing request has a different plan. Contact the registry."`, and `billing-start` is `409 "A renewal is already in progress. Review that request."` *(both measured)* |
| The dashboard never displays a bank account or merchant secret | it reads only prices and channels from the registry; secrets stay in the vendor process's env |

---

## 6. Deployment and verification record

- Route implementations: `src/app/license/[operation]/route.ts`, `src/app/license/public-key/route.ts`, `src/app/payments/paystack/route.ts`, and `src/app/bravo-central/api/[operation]/route.ts`; the previous dashboard route is a compatibility alias. The root site's `/robots.txt` remains untouched.
- Store choice: fresh Turso store per request, explicitly injected into `registry(...)`, serialized by an atomic shared-database mutex. This avoids divergent in-memory snapshots on multiple Vercel instances.
- Delivery attempts run immediately after queue-producing dashboard actions (`confirmTransfer`, `issueRenewal`, and `rotateRenewal`) and after a verified Central renewal webhook. The periodic Vercel Cron schedule is intentionally not configured yet; enable it only when Central automatic bank-transfer key delivery is in use and a reliable provider is configured. The protected route is `/api/cron/bravo-billing-drain` and requires Production `CRON_SECRET` when scheduled.
- Required registry deployment configuration includes the dedicated registry Turso URL/token, the existing `BRAVO_REGISTRY_SIGNING_KEY`, and stable `BRAVO_OPERATOR_SECRET`. Paystack settings are needed for online renewal. No outbox-key variable is required: that key derives from `BRAVO_REGISTRY_SIGNING_KEY`. Vercel's app-owned `CRON_SECRET` is needed only if enabling a scheduled drain; the route does not use `BRAVO_BILLING_DRAIN_SECRET`. `BRAVO_STUDIO_DATA` is not needed by this hosted route-handler shape.
- Backups, Turso production credentials/durability, production secret values and outbound provider HTTPS were not verified from this workspace. The Cron route exists, but no Vercel Cron schedule is configured yet and no scheduled execution has been tested.
- Local checks independently rerun during the release-key follow-up: root Vitest suite (36 files, 246 tests), focused registry/public-key route and adapter tests (20 tests), TypeScript typecheck, focused ESLint, and the Central licensing suite (42 tests) passed. The supplied handover archive independently passed 82/82 tests and its manifest check matched. Production build and all deployed-origin/payment/scheduled-Cron checks remain unverified; no live A/B or real-school §5/D checks are claimed here.
