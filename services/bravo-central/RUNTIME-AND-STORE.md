# The runtime and store contract, and exactly what Turso has to provide

Two things you asked for, answered from the code rather than from a summary. Every claim here has the
line it came from; nothing is inferred from a doc above it.

- **§1–§4** — the runtime/API contract: what the licensing process requires of its host, and what it
  exposes.
- **§5–§8** — the store contract: the complete database surface, and what a Turso backend must
  guarantee for the registry to stay correct.
- **§9** — the authoritative commit, and how to confirm you have it.

---

## 1. Runtime

| Requirement | Value | Where it is enforced |
|---|---|---|
| Node | **>= 22.13.0** (measured on 22.22.3) | `package.json` `engines` |
| A built-in SQLite | `node:sqlite` — **no npm driver** | `src/core.mjs:1` `import { DatabaseSync } from "node:sqlite"` |
| Long-running process | yes; **not serverless** | it holds an open DB handle, a signing key on disk and two listening sockets |
| Writable directory | one, outside the repo | `BRAVO_STUDIO_DATA`; `serve-vendor.mjs` refuses a path inside the repository |
| File mode | `0700` / `umask 077` | set before the directory is created |
| Outbound network | **none required except the payment/notification providers** | no other egress exists in the code |

`node:sqlite` is a Node built-in, which is why the transferred tree has **one** dependency
(`selfsigned`, for test certificates) and no native build step. That matters for Turso: **there is no
driver to swap**, only `src/core.mjs`'s `DB` class (§5).

---

## 2. The two listeners

One process, two sockets. Ports derive from `BRAVO_BASE_PORT` (`src/transport.mjs`):

| Socket | Default | Bind | Serves | Public? |
|---|---|---|---|---|
| Operator/dashboard | `BRAVO_BASE_PORT` = 4320 | `127.0.0.1` **only** | `/api/*`, the UI bundle | **no** |
| Licensing | `BRAVO_ISSUER_PORT` = 14320 (`base + 10000`) | `BRAVO_ISSUER_BIND` | `POST /license/<op>`, `POST /payments/paystack`, `GET /robots.txt` | **yes** |

TLS is `TLSv1.2` minimum, `requestTimeout: 10000` (`src/issuer.mjs`). The dashboard bind is refused
off loopback at startup (`scripts/serve-vendor.mjs`), and the licensing listener refuses to start
without a certificate and key that exist.

---

## 3. The public API — the only surface a school touches

`POST /license/<op>`, JSON in and out. Nine operations exist; the rest are refused.

| `op` | Caller | What it does |
|---|---|---|
| `claim` | school, unattended | registers the school's own product ID; lease says `expired` (no paid days) |
| `enrol` | school | binds a registration to a server identity using a one-time credential |
| `refresh` | school, daily | returns the signed lease: term, seats, revocation, release, client minimum |
| `renewal-request` | school owner | records an intent to renew; idempotent for the same plan |
| `activate-renewal` | school owner | applies a paid grant |
| `adopt` | school | re-adopts a reinstalled server; keeps product ID and term |
| `billing-start` | school owner | creates a Paystack checkout |
| `billing-check` | school owner | polls a checkout |
| `billing-resume` | school owner | re-opens an abandoned checkout |

Everything else — any other path, any `GET`, any browser `Origin` — returns
`{"error":"Not a licensing operation."}`. Those answers are asserted against a **real TLS listener and
a real registry** by `tests/listener-refusals.test.mjs`, so this table is checked, not remembered.

**The registry never calls a school.** A school pulls. Renewals, holds, revocations, seat changes and
new releases all arrive **inside the lease the school already fetches**.

---

## 4. What the process needs set, and what it refuses to start without

**Exactly six are required to boot via `scripts/serve-vendor.mjs`** — verified by reading what that
file actually reads and refuses on:

```
BRAVO_STUDIO_DATA=/srv/bravo-vendor   # absolute, outside the repo, 0700, backed up
BRAVO_ISSUER_BIND=0.0.0.0             # an IP this host has, or 0.0.0.0 / ::
BRAVO_ISSUER_PORT=443                 # integer 1..65535
BRAVO_ISSUER_CERT=/etc/…/fullchain.pem # absolute path that exists
BRAVO_ISSUER_KEY=/etc/…/privkey.pem    # absolute path that exists
BRAVO_BASE_PORT=4320                  # integer >= 1024, and base+10001 must fit in 65535
```

Also read by that file, and refused if wrong:

- `BRAVO_BIND` — **must be `127.0.0.1` if set at all**; anything else throws;
- `BRAVO_ISSUER_URL` — **must be unset on the vendor host**; setting it throws (that variable belongs
  to a school).

**One correction worth stating, because it is easy to get wrong:** `BRAVO_INSTALL_MODE` is **not**
required — `serve-vendor.mjs` *sets* `env.BRAVO_INSTALL_MODE = 'registry'` itself. It is required only
when you start the process some other way (e.g. `src/run.mjs`). Do not set it as if it were an input
to `serve-vendor`.

Publishing (both refused at call time, not at startup):

```
BRAVO_RELEASE_OPERATORS=<48-hex>,<48-hex>   # empty = nobody may publish
BRAVO_RELEASE_HOST=github.com               # bare domain; the URL must be https on it
```

Payments and notifications are optional **groups** — omit a group and that channel is simply not
offered: `BRAVO_BILLING_ENV` (`live`/`test`, explicit), `BRAVO_BILLING_TERMLY_KOBO`,
`BRAVO_BILLING_YEARLY_KOBO`, `BRAVO_PAYSTACK_SECRET`, `BRAVO_RESEND_KEY` + `BRAVO_BILLING_FROM`,
six `BRAVO_WA_*`, three `BRAVO_BANK_*`.

**A test key on a live registry, or a shared directory between the two, is refused at startup.**

---

## 5. The complete store surface

Everything the registry persists goes through **one class with seven methods over one table**
(`src/core.mjs:62-113`):

```sql
CREATE TABLE records (
  kind TEXT NOT NULL,
  k    TEXT NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY (kind, k)
)
```

| Method | SQL | Used for |
|---|---|---|
| `get(kind, k)` | `SELECT body FROM records WHERE kind=? AND k=?` | every read |
| `put(kind, k, v)` | `INSERT … ON CONFLICT(kind,k) DO UPDATE SET body=excluded.body` | every write |
| `all(kind)` | `SELECT body FROM records WHERE kind=?` | listing tenants, events |
| `del(kind, k)` | `DELETE FROM records WHERE kind=? AND k=?` | rare |
| `clear(kind)` | `DELETE FROM records WHERE kind=?` | reset |
| `bytes(kind)` | `SELECT COALESCE(sum(length(body)),0) …` | size accounting |
| `tx(fn)` | `BEGIN IMMEDIATE` … `COMMIT` / `ROLLBACK` | see §7 |

`body` is **JSON text**. Nothing queries into it; there are no joins, no aggregates, no schema
evolution, no indexes beyond the primary key. **This is a key-value store that happens to be SQL.**

---

## 6. What that means for Turso

Because the surface is seven methods, an adapter is a realistic piece of work rather than a rewrite.
It must satisfy:

1. **Strict serialisation of `put`.** The registry relies on read-then-write being safe inside a
   transaction (§7). A backend with weaker isolation can double-issue a key.
2. **`INSERT … ON CONFLICT DO UPDATE` (upsert)** must behave as one atomic statement.
3. **`kind` + `k` uniqueness** must be a real primary-key constraint, not an application check.
4. **`length(body)`** must return characters or bytes consistently; only used for accounting, so an
   off-by-a-factor is tolerable but must not be `NULL`.
5. **WAL and `synchronous=FULL` are SQLite-local.** A remote backend does not have them; durability
   becomes the provider's promise. **That is the one guarantee you lose and cannot re-create in
   application code** — see §8.

---

## 7. Transactions: what must be atomic, and one measured fact

`BEGIN IMMEDIATE` is used in **two places in `registry.mjs`** and **seven in `registry-billing.mjs`**.
Each wraps a complete operation:

- `adopt`/`enrol`-family — one `internal()` call, so a half-applied registration cannot exist;
- `action()` — every operator operation: `register`, `publishRelease`, `revoke`, `hold`, `setPrice`,
  `issueRenewal`, and the rest;
- billing — checkout creation, webhook application, renewal grant confirmation.

**Measured: there is no nested `tx()` anywhere.** Depth never exceeds 1 in `registry.mjs`,
`registry-billing.mjs` or `renewal-grants.mjs`. This matters because many remote SQL backends reject a
`BEGIN` inside an open transaction; this code would have broken on Turso the moment a nested call
occurred. It does not, today. **Keep it that way** — a nested `tx()` is the change that breaks a Turso
migration and it would pass every SQLite test.

**`BEGIN IMMEDIATE`, not `BEGIN DEFERRED`.** The write lock is taken at the start, so two concurrent
`register` calls for the same product ID cannot both read "no tenant" and both insert. An adapter that
maps this to a deferred transaction loses that, silently.

---

## 8. The one requirement that is Turso's, not ours

Everything in §5–§7 is application-level and portable. **Durability is not.**

With SQLite on local disk, `PRAGMA synchronous=FULL` plus WAL means a committed transaction survives
a power cut. On a remote Turso database, a `COMMIT` returning successfully is a promise the provider
makes. The registry has exactly two pieces of state where that promise matters more than anything
else:

| State | If a commit is lost |
|---|---|
| `registry.signing.key` | **no school can ever be licensed or renewed again** — every installer pins the matching public key |
| `vendor.sqlite` tenants/terms | every registration is lost; schools in the field cannot renew |

So the question to answer before choosing Turso is not "does the adapter work" but **"what does Turso
guarantee about a committed write, and what is the recovery window"**. Ask for it in writing. If the
answer is not a durability guarantee on commit, keep `vendor.sqlite` on the local disk the process
runs on and use Turso for something that is not the source of truth.

**A second, harder constraint:** `registry.signing.key` must never leave the vendor host. If the
database is remote, the key stays a local file — do not move it into the database "for consistency".
The key is the one thing whose loss is unrecoverable, and it is also the one thing that must not be
copied anywhere.

---

## 9. The authoritative commit — and why a hash alone cannot answer it

Two facts, both measured:

1. **The manifest's `commit:` line cannot name the commit that contains it.** `build-archive.mjs`
   stamps `git rev-parse HEAD` before the archive is committed, so it is always one commit behind.
   Measured: the shipped manifest said `74fb078` while the archive itself landed in `9360dfc`.
   `74fb078` is a real commit and a genuine ancestor — it is just not the tip.

2. **The working `HEAD` in this checkout is the base commit**, `9d056f1`, because work is committed
   and pushed from the session branch. So `git rev-parse HEAD` in a bare checkout will mislead you.

**So the answer is a digest, not a hash.** The manifest now carries:

```
tree:  7082ac3b…   (sha256 over licensing/ and dashboard/, filenames and bytes, sorted)
```

and the archive ships `verify-manifest.mjs`, which recomputes it from the files on disk:

```
node verify-manifest.mjs /path/to/bravo-edumax-handoff
files hashed: 61
  claimed: 7082ac3b…
  actual:  7082ac3b…
Match: this is the tree the manifest describes.
```

Tamper-checked: changing one character in `licensing/src/registry.mjs` produces a different digest
and exit code 1. **That is the way to confirm you have the authoritative tree** — by content, not by
timestamp or by asking which hash is meant.

For provenance, the branch is `arena/492549b6-bravo-central` on
`https://github.com/eduvibe/Bravo-Central`; every commit is there to inspect. The digest is what
proves the two trees are byte-for-byte the ones described.

---

## 10. Three answers to send back, and nothing else is blocking

1. **Turso transport and durability** (§6, §8): how is the database reached, and what does a committed
   transaction guarantee? Until this is answered, `vendor.sqlite` stays local — which is a working
   configuration, not a blocker.
2. **Store decision:** adapter, or keep SQLite local? If Turso cannot promise commit durability,
   keeping it local is the correct answer and nothing in this document objects.
3. **Confirmation you can verify the tree** (§9): paste the output of `verify-manifest.mjs`, or say
   what did not match.

---

## 11. One thing that is broken right now, stated rather than hidden

While preparing this document I ran the full suite and `tests/flows.test.mjs` fails **4 of 17** with
two real errors:

```
Vendor: Registration not recognized.
Finish open attempts before restoring.
```

**It is pre-existing, not caused by this work.** Measured: it fails identically at `159e0b1`, which
predates the release-policy change, and at the current tip. It also fails in isolation, so it is not
the load-sensitivity seen earlier.

**What it is:** in the end-to-end flow, after the "restore" subtest snapshots and restores, the
vendor no longer recognises the school's registration, and the restore is refused because an attempt
is still open. Either the snapshot is taken before an attempt reaches `Submitted`, or the restore
resets the registration the vendor expects. Both are in the school application, not the registry, and
neither affects the transferred tree — `licensing/` is 20/20.

**It is on the list and it is not hidden.** It is recorded here because a document that describes a
system while its own end-to-end test fails, without saying so, is the kind of document this
conversation has spent rounds correcting.
