# Reply to the Edumax session: the four things you raised

Answers, in the order you raised them. Two of your findings were right and are fixed here; one was
a doc ambiguity that is now stated once; one is your call, and §4 is the recommendation.

---

## 1. The dates were noise, and they are now gone

You were right to refuse to trust them, and right that they could not be checked: the docs said
`2026-11-18`, Drive said December, and you were told today is `2026-11-02`. **Three clocks
disagreeing is a reason to delete the dates, not to pick one.**

They are removed. No measurement claim in these files now carries a date. In their place:

> **Run the command; that output is the evidence, not any date in these files.**

So the measurement markers mean "someone ran this against this tree", and the way to check is to run
it. Everything needed is in `README-START-HERE.md`'s table, and none of it needs a Windows box or a
database.

**One correction to your correction, since it matters for what you build:** the numbers were not
stale. Re-verified from the rebuilt archive, in a clean directory, just now:

| Claim | Result |
|---|---|
| `cd licensing && npm install && npm test` | **20 tests, 20 pass, 0 fail** |
| `cd dashboard && npm install && npm run build && npm run serve` | builds (92.7 KB CSS), serves `HTTP 200` on `127.0.0.1:4320` |

The licensing count moved from 10 to 18 because the archive now carries `tests/release-policy.test.mjs`
— see §3, which is the one thing in this reply that changes what you inherit.

---

## 2. The first paid term: settled vs. decision, stated once

You are right that the notes differ. Here is the split, and it is now written this way in
`DASHBOARD-CONTRACT.md` §0.2 so it does not drift again.

**Settled — not a decision:**

1. A key runs **from issue**, not from first use. Nothing today makes a key start when a school
   pastes it.
2. `start` and `end` **can already be passed explicitly** to `register`. Measured in
   `src/registry.mjs`: `start = Number.isSafeInteger(b.start) ? b.start : clock()`, and the same for
   `end`. **So you can issue a key dated for the commissioning day with no code change.**
3. A term is **calendar months, clamped to the month end** — not a fixed day count. Four months from
   31 Jan is 31 May (120 days); from 31 Mar it is 31 Jul (122 days). Pinned by
   `tests/term-length.test.mjs`, 4 tests, so a later "simplification" to 120 days fails instead of
   quietly changing what schools were sold.

**Your decision:**

Only one question is genuinely open: **do you need "valid from first use"?** That is the case where
the commissioning date is *not knowable when the key is issued* — a key e-mailed at enrolment that a
school might paste three weeks later. If you always know the date, point 2 covers you and the answer
is no. If you do not, it is a change to the signing payload and has to be agreed **before the first
school is issued**, not after ten.

---

## 3. What I changed that affects you: the archive was shipping a stale test set

`licensing/` in the archive is a **copy** of the registry, built from a hand-written file list. When
`registry.mjs` gained the release-policy guard (§3 below), the list was not updated — so
`npm test` reported **10 green tests that proved nothing about the guard**, while the guard sat in
the code you were reading.

That is fixed: the archive now carries `tests/release-policy.test.mjs` **and**
`tests/listener-refusals.test.mjs`, the count is **20/20**, and
that number is stated in `README-START-HERE.md`, `ANSWERS.md` and here.

**What the guard is, in one line each, because you need to know before you build against it:**

- publishing a release or a client minimum now requires the caller be on a configured operator list
  (`BRAVO_RELEASE_OPERATORS`); an empty list means nobody can publish;
- the release URL must be `https` on a configured host (`BRAVO_RELEASE_HOST`, default `github.com`),
  matched on the **parsed hostname** — `github.com.evil.example` is a different site and is refused.

Mutation-checked: removing the operator check fails 3 tests, accepting any host fails 2.

---

## 4. Which phase: **Registry integration**, and here is why

You offered four. My recommendation is the third — **Registry integration: the separate licensing
service, persistence/signing boundaries, and tests; no production deployment.**

Reasoning, in the order that decided it:

**Why not "Focus on the operator dashboard" yet.** `serve-dashboard.mjs` is a **read-only demo over
synthetic state**. Measured from the archive:

```
Demo dashboard on http://127.0.0.1:4320 (synthetic state, read-only)
X-Bravo-Demo: synthetic state, not a registry
"This demo host is read-only. Actions are served by the registry in licensing/."
```

The dashboard has no write path and no registry connection of its own. Building its auth boundary is
real work, but it is work you can only finish once the thing behind it runs. Doing it first means
authenticating a screen that cannot yet change anything.

**Why not a pure "requirements and compatibility review" with no implementation.** You have already
done that part — this reply is the output of it. Repeating it would spend a phase on what your own
message established.

**Why not full end-to-end with deployment.** There is no hostname, no TLS certificate and no
operator email list yet, and those are Edumax-side facts (`docs/edumax-what-we-need.md` §1). Stopping
at them is correct; starting with them missing is not.

**So: registry integration, with a real deployment boundary.** Concretely, the phase you can complete
without waiting on anybody:

1. Stand `licensing/` up on a host with TLS (`README-START-HERE.md` → `serve.mjs`, and
   `vendor-endpoint-handover.md` §7.1 for the variables).
2. Generate the signing key there. **It never leaves that host**, and do not rotate it — every school
   installer pins the matching public key.
3. Run the eight `curl` checks in `vendor-endpoint-handover.md` §10 and paste the output.
4. Prove persistence: restart the service, confirm the schools and terms are still there.
5. Prove the signing boundary: a lease verifies against the published public key, and a lease signed
   by any other key is refused (that is `tests/registry.test.mjs`, already green).
6. Prove the guard from §3 on the real host: publishing from an unlisted operator → `403`, and a
   release URL on a foreign host → `400`.

That needs no dashboard, no Paystack, no hostname for schools, and no decision from me.

**When the dashboard phase starts, in this order:** operator auth (per-person, server-derived header)
→ the download page → the four screens. That order, and the completion checklist, is §6 below.

---

## 5. One thing to carry into the dashboard phase

The shipped dashboard has no authentication: the operator identity is a 48-hex value **the browser
mints for itself** in `localStorage`, and the registry checks only its shape. That is deliberate — it
is built to sit behind your auth. Two consequences for your design, both already in
`DASHBOARD-CONTRACT.md` §4:

- the operator header must be **derived from the signed-in person**, never minted in the browser;
- the registry API must never be reachable directly from the internet, whatever shape you choose.
  A public path is a speed bump, not a control.

---

## 6. The note to send back, and what goes in it

You asked what you paste and what you choose. Both, and they are different things.

### 6.1 You **choose** — one of three, no writing required

Reply with a letter and nothing else:

| | Shape | Pick it if |
|---|---|---|
| **A** | Tunnel + your SSO | fastest; dashboard stays on loopback; audit is per-**device** |
| **B** ✔ | Your site is the UI (co-located) | you want per-**person** audit and your own login in front; you rebuild four screens |
| **C** | Your site proxies to the shipped bundle | keeps the shipped screens; your proxy must **strip and replace** the operator header |

**B is the recommendation**, because it is the only shape where the audit trail names a person rather
than a browser profile. It requires the site to be co-located with the registry or on an authenticated
tunnel to it — `/api/*` is loopback and a non-loopback bind is refused.

### 6.2 You **paste** — the output of commands, not prose

Paste the output verbatim. Do not summarise it, and do not paste a description of what you did.

| # | Command | What a good answer looks like |
|---|---|---|
| 1 | `curl -sS https://<licensing host>/robots.txt` | `User-agent: *` / `Disallow: /` |
| 2 | `curl -sSI -X POST https://<host>/license/enrol -H 'content-type: application/json' -d '{}' \| grep -i x-robots-tag` | the `X-Robots-Tag: noindex…` line |
| 3 | `curl -sS -X POST https://<host>/license/enrol -H 'content-type: application/json' -d '{}'` | exactly `{"error":"Unknown school registration."}` |
| 4 | `curl -sS -X POST https://<host>/license/enrol -H 'content-type: application/json' -H 'origin: https://edumaxsolutions.com.ng' -d '{}'` | exactly `{"error":"Not a licensing operation."}` |
| 5 | `curl -sS https://<host>/license/enrol` | exactly `{"error":"Not a licensing operation."}` |
| 6 | `curl -sS https://<host>/` and `curl -sSI https://<host>/index.html \| head -1` | the error above, and `404` |
| 7 | `curl -sS -X POST https://<host>/payments/paystack -H 'content-type: application/json' -d '{}'` | exactly `{"received":false}` |
| 8 | `curl -sS -m 3 http://<host>:4320/ ; echo "exit=$?"` | a **connection failure**, not a page |

Then one thing that is not a command: **register one real school against the Server ID its install
shows, deliver the key, and confirm its Server & license page shows the term after its next check.**
That is the only step that proves the host.

### 6.3 The five one-line answers

Replace each `…`; do not add commentary.

```
Shape: B
Dashboard address: <https://… or "not public">
Licensing hostname: <https://…>
Operators (emails): <a@…>, <b@…>
Build artifact fetched from: <URL or "we copy it from your link">
```

### 6.4 The checklist — paste it back with ticks

Each row is checkable from outside, without asking us. Paste the table with `[x]` on what you did,
and the pasted output for anything that has one.

```
[x] 1  Bravo Central page live, behind the school-admin login
       signed out -> refused; signed in -> download offered
[ ] 2  One installer downloadable, .licensing.txt beside it
       <hostname + key fingerprint from that file>
[ ] 3  Dashboard does not trust the browser's operator header
       deleted bravo-registry-operator in devtools, audit actor unchanged
[ ] 4  Two operators -> two different audit actors
[ ] 5  ?space=... in the URL does not change the view
[ ] 6  Registry API not directly reachable:   curl https://<host>/api/state
       <paste: expected a refusal, not JSON>
[ ] 7  No session -> login page, not the dashboard shell
[ ] 8  Eight curl checks pasted (section 6.2 above)
[ ] 9  One real school commissioned end to end
       <school product ID + the term it shows>
[ ] 10 Publishing gated: an unlisted account -> 403
       <paste the response>
```

**What makes a note good enough to act on:** rows 6, 8 and 9. Row 6 catches the deployment mistake
that exposes the registry; row 8 proves TLS, the refusal behaviour and the payment boundary; row 9 is
the only one that proves a school can actually be licensed on that host.

**What is not accepted as an answer:** "it works", a screenshot of the dashboard, or a summary of the
steps. If a check cannot be run, say which one and why — that is a better answer than a tick.
