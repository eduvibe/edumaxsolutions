# Bravo Central hosted registry integration boundary

**Status: source reviewed and brought into this checkout for integration tests; not a Turso adapter, not a production deployment, and not connected to Edumax or Bravo CBT.** The transfer manifest was verified before copying the source: 61 files, computed tree digest `7082ac3b8caa1c562bd3b43c801da8b85881ed16bab064284392e353932aa6b3` matches the claimed digest. See `TRANSFER-MANIFEST.txt` for source identity. This document records the agreed hosting architecture and resolves older handoff guidance that predates it.

## Agreed production architecture

- **Hosted vendor service:** handles online payment, payment verification, activation, leases, and signing. It is a continuously available hosted service, not a locally operated SQLite vendor runtime and not a serverless function.
- **Turso:** authoritative hosted persistence for registry, dashboard, billing, licensing and audit records.
- **Local SQLite:** only for local registry/vendor activities (for example, development/test or a separately requested local mode). It is not the production vendor's registry source of truth.
- **Signing identity:** the Ed25519 private key is not registry data and must never be put in Turso, logs, browser responses, client builds, or the checkout. It remains a separately protected hosted secret/volume. The public key/fingerprint distributed to schools remains stable; loss or replacement is a licensing identity break, not a routine database migration.
- **Dashboard (Shape B):** Edumax site is the UI and calls a server-side integration boundary co-located with the registry or through an authenticated private tunnel. Do not expose registry operator APIs directly. Server derives the audit actor from a verified signed-in person; browser-provided identity headers are untrusted and must be discarded/replaced. Audit remains per-person.
- **No production deployment is authorized in this phase.** No URL, env setting, download URL, product integration, or Central licensing semantic is changed here.

## What the transferred implementation actually does today

The source is version `0.22.1-transfer`, declares Node `>=22.13.0`, and has one direct dependency (`selfsigned@5.5.0`). The runtime is Node `v22.22.3` in this checkout. `src/core.mjs` directly imports Node's synchronous `DatabaseSync` from `node:sqlite`; its `DB` class uses synchronous `get/put/all/del/tx`, with `BEGIN IMMEDIATE`, `WAL`, and `synchronous=FULL`. `src/registry.mjs` constructs `vendor.sqlite` in the configured data directory, while `registry.signing.key` is a separate file. Billing operations run database work in synchronous transaction callbacks and make provider calls outside those transactions.

That is a valid local SQLite implementation, but **it is not Turso-compatible by substituting a URL or a drop-in connection object**. The supported `@libsql/client` request API is asynchronous; this registry's public and internal call graph is predominantly synchronous, and transaction callbacks assume synchronous reads/writes. A real hosted Turso integration requires an intentional persistence refactor: asynchronous store interface end-to-end, atomic conditional writes/transaction semantics, concurrency and retry policy, idempotency across process instances, migration/backup/restore plan, and tests against an isolated Turso database. Do not ship a local SQLite fallback silently as production, and do not claim Turso is the source of truth until these gates pass.

Older `RUNTIME-AND-STORE.md` §6–§8 contains pre-decision language suggesting that Turso was optional or that its commit durability had to be decided before choosing it. That language is superseded by this agreed architecture. Its source observations (synchronous SQLite, record schema, transaction call sites, private signing file) remain useful; its recommendation to keep production registry state on local SQLite does not.

The transfer's `dashboard/serve-dashboard.mjs` is explicitly a synthetic, read-only demo. The React transport currently mints `X-Registry-Operator` in browser localStorage (`dashboard/web/connection.js`); that header is not trusted identity and must not be used as the production auth/audit mechanism. The demo server is not a production registry API and must not be promoted as one. Use the dashboard source as UI reference only until a server-side authenticated adapter is built.

The existing vendor billing implementation does have useful safeguards to preserve: checkout URL is checked; amount/currency/product/school/server/order/plan are compared with a provider-verified transaction; provider realm and invoice are persisted; charge references are de-duplicated; stale paid invoices go to reconciliation instead of silently extending a changed term; webhook signatures are checked over exact raw bytes. These do not remove the need to add Turso concurrency/idempotency tests or run provider sandbox verification before deployment.

## Integration gates before production hosting

1. Implement and test an async persistence port. It must preserve unique `(kind,k)` writes, atomic upsert, rollback on error, read-after-write, and transactions for activation, one-time keys, invoice creation, verified payment allocation, renewal application, holds/revocations, release publication, and audit history. A single-process in-memory lock is insufficient if there can be multiple hosted instances.
2. Keep payment network calls outside long-held transactions. On verified callback, transactionally re-read invoice and school, confirm invoice ownership/current paid term/status, atomically claim the provider charge reference, then grant or queue reconciliation. Retry/replay must be harmless.
3. Keep signing material outside Turso. Design key backup/restore and deployment secret mounting without printing material; verify keypair against the published public key on every startup. Do not rotate the signing identity as a database migration.
4. Put a server-side API in front of operator mutations. Authenticate the person first, map a stable authenticated subject to an opaque audit actor on the server, strip all browser-supplied operator headers, authorize every action, and record actor/action/target/time. CSRF/origin protections and session expiry are required for cookie-authenticated browser actions. Never make the registry's operator API directly public.
5. Use a release-publishing allowlist (`BRAVO_RELEASE_OPERATORS`; empty means nobody can publish) only as an additional restriction, not as operator authentication. Release destinations must remain HTTPS and on a parsed hostname allowed by `BRAVO_RELEASE_HOST` (default `github.com`).
6. Add contract/integration tests using an isolated Turso database and payment-provider fakes/sandbox, with no production secrets. Exercise concurrent duplicate activation, competing charge references, duplicate/out-of-order callbacks, DB interruption, process restart, signing continuity, and unauthorized dashboard requests.
7. Run the transferred licensing tests and review policy before any deployment. This phase does not authorize deployment, production keys, or real charges.

## Local checks already run

- Manifest verifier: **match**, 61 files; claimed and computed digest both `7082ac3b8caa1c562bd3b43c801da8b85881ed16bab064284392e353932aa6b3`.
- `cd services/bravo-central/licensing && npm test`: **22/22 passing**, including local SQLite restart/signing-key separation and a synthetic provider verification/replay boundary test. No Turso client or Turso-backed tests are present.
- `cd services/bravo-central/dashboard && npm run build`: passed; output is the transfer's 1.3 MB JS and 92.7 KB CSS bundle. This only checks the UI compiles; the dashboard remains a demo with browser-minted operator identity and is not production-authenticated.
- No production service was started; no secrets, provider credentials, live payment, or production activation keys were used.

## Scope and licensing semantics

Preserve Central's signed key/lease semantics as transferred. Do not invent a new duration-only key, first-use clock, date rule, or altered renewal behavior. For signed-date keys, use the agreed planned commissioning start when known; otherwise set the start to issue date. The documented 7-day window is an operational grace for the school to install/activate: the signed term still runs from its stated start, and the window does not extend the term. If a known commissioning date slips, follow the documented re-date/reissue procedure and show the new end date/cost before confirming. The transferred `register` path accepts explicit signed `start`/`end` but does not itself enforce a 7-day activation deadline; keep the 7-day grace as documented operating procedure unless a separately approved licensing change defines otherwise. Do not change any URL or environment setting as part of this integration review.
