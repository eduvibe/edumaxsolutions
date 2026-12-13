# Bravo Central → Edumax: what this archive is

Read `ANSWERS.md` first. It is the document you asked for: six questions, the measured answers,
the exact contracts, and a table of incompatibilities and unknowns at the end (§8). Everything in
this folder is the evidence for it.

**Verify rather than trust.** Every number in these files is reproduced by a command in the table
below. Where a claim cannot be reproduced without a Windows box or a database, it says so and is not
counted as done.

| Path | What it is | Run it |
|---|---|---|
| `ROLES.md` | **Read this first: four things and what talks to what.** The registry, the licence, the dashboard, the school server — and why the licence never talks to the dashboard. | read |
| `ANSWERS.md` | The delivery document: transfer, database, payments, registration, crypto, hosting, plan, unknowns. | read |
| `DASHBOARD-CONTRACT.md` | If you are building the dashboard: how it talks to the registry, where auth belongs, and three corrected assumptions. | read |
| `TERM-LIFECYCLE.md` | Terms, renewals and the two open decisions: issue-vs-activation dates, scheduling, suspension, and what an update channel would need. | read |
| `licensing/` | The registry itself — the nine operations, the store, the issuer, the listener. **Self-contained.** | `npm install && npm test` → **20/20** |
| `licensing/serve.mjs` | The listener entry. Needs `BRAVO_STUDIO_DATA` + `BRAVO_ISSUER_{BIND,PORT,CERT,KEY}`. | `npm run vendor` |
| `dashboard/` | The operator screen, alone — no school office, no student desk, no exam code. **Self-contained.** | `npm install && npm run build && npm run serve` |
| `RUNTIME-AND-STORE.md` | **What the licensing process needs from its host, and exactly what Turso must guarantee.** Runtime, the nine operations, the seven-method store, and the one thing a remote database cannot give you. | read |
| `REPLY-PHASES-AND-DATES.md` | **If you asked which phase to deliver or queried the dates, read this first.** Answers both, and names the one doc that changed. | read |
| `TRANSFER-MANIFEST.txt` | Repo, branch, commit, Node version, what each tree is. | read |

Two trees, both runnable on their own, neither needing the exam product. **Run the commands in
this table yourself — that output is the evidence, not any date in these files:**
`licensing/` 20/20 tests in a clean directory with one dependency (`selfsigned`); `dashboard/`
builds to 1.3 MB and serves at `127.0.0.1:4320` with synthetic state.

## What is NOT here, and where to get it

- **The private signing key.** Never leaves the vendor host. You generate your own with
  `src/init.mjs`; §5.5 of `ANSWERS.md` explains how the public key reaches installers and how the
  fingerprint is checked. The only private key anywhere in this handoff is the **published fake
  test seed** in `licensing/tests/license-vectors.test.mjs` — a fixed 32-byte value, worthless by
  design, there so you can reproduce the exact bytes in §5.4.
- **Your credentials.** No Paystack secret, bank account, Resend key or WhatsApp token is in this
  archive, and none should come back in a reply. §3.4 names the variables only.
- **The exam product.** Deliberately excluded: `licensing/` and `dashboard/` are import closures
  of what you asked for, not the school application.
- **A production hostname, DNS, TLS certificate or systemd unit.** None exists in this work and
  none is invented. §6 says what to configure; the values are yours.
- **Windows installers.** Out of scope here.

## The three things to answer back

1. **Turso transport** (§2.5): is the registry's database reached over HTTP, WebSocket, or an
   embedded replica on the same box? The answer changes which transaction guarantees you get, and
   the adapter differs.
2. **First term policy** (§4.1): `claim` registers a school and grants **no** term. Who or what
   decides the first paid period — a key, a manual grant, or your checkout?
3. **Dashboard authentication** (§6.4): the dashboard's only credential is a random 48-hex operator
   value in `localStorage`. It is not a person. Put your authentication in front of it, or tell us
   you want it built here.

## Files written for this handoff

`licensing/serve.mjs`, `licensing/tests/registry.test.mjs`, `dashboard/entry.jsx` and
`dashboard/serve-dashboard.mjs` do not exist in the Bravo repository. They are thin: they call the
real modules unchanged, and each says so at the top of the file. Everything else is the repository
source at the commit in `TRANSFER-MANIFEST.txt`.
