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
| What it is | the nine licensing operations, the payment webhook, the delivery drain | the four screens an operator clicks |
| Who calls it | **school servers**, over the internet, unattended, during the school day | one or two operators |
| If it is down | every renewal and every new activation fails; schools on a valid term keep working offline | nobody can issue or review anything until it is back |
| Where it runs | its own long-running Node process (`licensing/serve.mjs` or `scripts/serve-vendor.mjs`) | a bundle that process serves, or your own site |

So the *registry* is the central point; the dashboard is one of its two clients (the other is the
school). If the Edumax session builds the dashboard **inside** the Next.js site, that is fine and
normal — the site calls the registry over `POST /api/action`. What must not happen is the licensing
operations themselves being re-implemented in the site, or being moved into a serverless route:
they need the signing key, the SQLite file and a long-lived process (§6.1 of the answers doc).

**2. "Issuing a key to make it work" is exactly right — but the key is not the only path, and the
first term has a trap.** There are three ways a school's first term can begin, and only one of
them is "admin issues a key":

| Path | Who acts | What happens | Emits a key? |
|---|---|---|---|
| **A. Offline key** | operator, in the dashboard (§1 below) | `register` signs a key for the school's Server ID, 4 or 12 months; the operator sends it by any channel; the school pastes it under *Administration → Server & license → Activate a key* | **yes** — `BRAVO-A1-…` |
| **B. Online checkout** | the school's owner, from the school | `billing-start` → Paystack → webhook → key mailed/WhatsApp'd | yes — mailed, not shown |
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

**3. "Everything about dashboard access should be handled there" — agreed, and that is a
decision, not a default.** The dashboard currently has no authentication at all beyond a random
48-hex value in `localStorage` (§4). It is built to sit behind your auth. Building that auth is
yours; this document tells you the one thing your auth must produce, and the three places the
dashboard currently assumes it.

---

## 1. What the admin does: the four operations that issue a term

All four are `POST /api/action` with the action body as JSON. The dashboard sends them through
`mut()` in `web/registry-app.jsx`, which then reloads `POST /api/state`. Full contracts are in §4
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
| `confirmTransfer` | `{school, request, amount, statementRef}` | operator confirms a bank transfer against the statement, which queues the renewal key | via delivery |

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

## 2. How the dashboard and the school both reach the registry

The registry is one HTTPS listener. It has exactly three public faces:

| Face | Method | Purpose | Who calls it |
|---|---|---|---|
| `/license/<op>` | `POST` | the nine school-side operations | school servers |
| `/payments/paystack` | `POST` | the Paystack webhook | Paystack |
| `/robots.txt` | `GET` | `Disallow: /` | nobody, deliberately |

The dashboard is **not** on that list. Its two routes — `POST /api/state` and `POST /api/action` —
are served by the same process but on a **different, loopback-only port** (the vendor role), and
they are never exposed to schools. That separation is the point: a school asking for a lease and
an operator revoking a school must not share an authentication story. Do not merge them.

```
 school ──HTTPS──▶ /license/*  ─┐
 Paystack ─HTTPS─▶ /payments/* ─┤─ same Node process ─ registry(dir) ─ SQLite + signing key
 operator ─loopback─▶ /api/*   ─┘
```

**Who asks for what.** The dashboard never polls the school and the school never reaches the
dashboard. Every interaction is the school pulling from the registry, or the operator pushing a
decision into it. There is no inbound connection to a school — which is why a school behind a
school firewall works, and why the registry cannot "reach in" to fix anything.

| Direction | Call | When |
|---|---|---|
| school → registry | `claim` | at commissioning, no key needed |
| school → registry | `enrol` | once, with the key the operator issued |
| school → registry | `refresh` | on a schedule and at start-up; returns the signed lease |
| school → registry | `renewal-request` | the school asks to renew; records intent only |
| school → registry | `activate-renewal` | redeems a renewal key |
| school → registry | `billing-start` / `billing-check` / `billing-resume` | online checkout |
| registry → Paystack | initialize, verify | server-side only, never the browser |
| registry → school | **nothing** | there is no push channel; mail/WhatsApp carry keys |
| operator → registry | `/api/state`, `/api/action` | when the operator clicks |

---

## 3. What each `/api/*` route requires — with the measured answers

From `src/service.mjs` (vendor role) *(all measured against this tree)*:

| Route | Requires | Returns |
|---|---|---|
| `GET /api/app` | nothing | `{ role: "vendor", hostedIssuer?, liveRegistry?, ports: {vendor, school}, version }` — the dashboard cannot tell it is talking to the right process without this |
| `POST /api/state` | `X-Studio-Space` **and** `X-Registry-Operator`, both `^[0-9a-f]{48}$` | `{ tenants: [...], now }` |
| `POST /api/action` | same two headers, plus the action body | the action's reply |

Failure modes, so your screens can show them rather than guess:

| Condition | Answer |
|---|---|
| missing or malformed `X-Registry-Operator` | `403 "Private registry operator workspace required."` |
| missing `X-Studio-Space` | `403 "A private testing workspace is required."` |
| unknown action | `404 "Unknown registry action."` |
| school not in this workspace | `404 "School not in this workspace."` |

**The two headers are not equivalent, and this is the part that decides your auth design.**

- `X-Studio-Space` is a **workspace partition**, not a credential. `src/service.mjs` hashes it and
  passes it to `registry.list(space, operator)`; two different values see two different
  dashboards over the same database. It is how one machine can hold more than one operator's
  registry view without mixing them.
- `X-Registry-Operator` is hashed and stored as the **actor** on every event the operator causes.
  It is the audit identity. Today it is a random value minted in the browser and kept in
  `localStorage` — a device key, not a person.

So when you build auth, the minimum that makes the audit trail mean anything is: **the operator
header must be derived from the authenticated person, not minted by the browser.** A stable
per-person value (a hash of your user ID, or a service-issued token) is enough; the registry treats
it as an opaque string and only ever records its hash.

---

## 4. Authentication: what exists, what it cannot do, and where to put yours

**What exists today** (`web/connection.js`): on first load the dashboard mints a 48-hex
`bravo-studio-workspace` and a 48-hex `bravo-registry-operator` into `localStorage`, and sends
both on every request. Consequences, all real:

- any browser can mint a valid operator header — `^[a-f0-9]{48}$` is the only check;
- a new browser profile sees an **empty dashboard** (new workspace) rather than an error;
- clearing site data loses the audit identity for future events; past events keep their hash;
- there is no per-person attribution, no roles, no revocation of an operator.

**What it means practically:** the registry API must never be reachable from the internet as it
stands. It is loopback-only by default (`BRAVO_BIND=127.0.0.1`), and that is the only thing
protecting it. Do not put it behind a public route "just to let the dashboard in".

**Where your auth goes.** Three viable shapes; pick one and state it in the Edumax session:

| Shape | How | Trade-off |
|---|---|---|
| **A. Tunnel + your SSO** (least work) | keep the dashboard on loopback; reach it through your existing authenticated tunnel/reverse proxy; one profile per operator | no code change; the audit identity is still per-device, not per-person |
| **B. Your site is the UI** (cleanest separation) | the Next.js app renders its own screens and calls `POST /api/action` with a header derived from your session user; the shipped dashboard is not deployed at all | you rebuild four screens; the registry keeps its loopback boundary; audit becomes per-person for free |
| **C. Your site proxies** (middle) | keep the shipped bundle, put it behind your login, and have the proxy inject `X-Registry-Operator` from the session instead of trusting the browser | small proxy change; the browser header must be **stripped and replaced**, never passed through |

If the dashboard is being built in the Edumax session, **B** is the one that matches "the dashboard
is the registry's client": your auth decides who the operator is, and the registry stays a service.

Whichever you choose, three rules hold:

1. The operator header is **server-derived** whenever it is possible to derive it.
2. `X-Studio-Space` is a partition, so do not let a query parameter or a URL decide it.
3. Nothing on `/api/*` is exposed without your authentication in front of it. The registry itself
   will happily answer any well-formed 48-hex header — that is by design, because it expects to
   be behind something.

---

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

## 6. What I need back from the Edumax session

1. **Which shape (§4 A/B/C)** — decided before screens are built, because it decides whether the
   shipped `dashboard/` is deployed at all.
2. **First-term policy (§0.2)**: issue-at-commissioning, or a new "valid from first use" payload?
   The second is a change here and needs to be agreed before the first school.
3. **Term length check**: is "4 months" meant to be four *calendar* months (what the code does,
   31 Jan → 31 May) or a fixed 120 days? If it is days, that is a one-line change, and better made
   before invoices quote it.
4. **Where the registry runs** and who can reach it: the listener needs a public hostname for
   schools, plus TLS — that is theirs to choose, and this document names none.
