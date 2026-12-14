# Bravo Central same-origin registry integration

The production dashboard and the school-facing licensing API are part of the Edumax Next.js app. Both use the app's existing HTTPS origin; no registry hostname or separately hosted Node API is required. Dashboard operations use authenticated `/api/bravo/registry/*` routes, while school servers use `/license/*` and Paystack calls the `/payments/paystack` webhook. This document describes application wiring only. Production deployment and any live payment remain subject to existing authorization.

## Request and authentication boundary

- The Bravo Central dashboard keeps its Edumax staff bearer token in `sessionStorage` for the current browser tab and sends it only to same-origin `/api/bravo/registry/*` routes.
- `src/app/api/bravo/registry/[operation]/route.ts` validates the bearer token against the Bravo staff table and requires `registry_manage` for state/actions.
- The route creates the operator assertion from the authenticated stable staff ID using `BRAVO_OPERATOR_SECRET`; browser-supplied identity/workspace headers are ignored. The assertion is verified using the licensing service's existing operator identity contract before registry calls.
- The app route calls the licensing registry core directly. It does not fetch `BRAVO_REGISTRY_API_URL` or require a separate Node host.
- State and action responses are returned only after `settled()` confirms the Turso write completed; otherwise the route fails closed with a bounded error response.
- School servers call `POST /license/<op>` on this same origin for `claim`, `enrol`, `refresh`, and renewal operations. `src/app/license/[operation]/route.ts` accepts only the licensing operation allowlist, rejects browser-origin requests, bounds JSON bodies, applies the registry's school credential checks, and returns only after Turso commits durably under the same cross-instance mutex.
- Paystack renewal webhooks are accepted at `POST /payments/paystack`; the existing shared `POST /api/webhooks/paystack` endpoint also dispatches `REN-*` references to this verifier, preserving the site's configured webhook URL. Both verify the signature against exact raw bytes, then independently verify the transaction with Paystack before applying a grant; failed persistence/provider checks return retryable non-2xx responses.
- The school-side issuer origin is `https://www.edumaxsolutions.com.ng` (origin only). The school client appends `/license/<op>`; do not put `/bravo-central` or `/dashboard` in the issuer URL. This setting is embedded/configured by the school-server build, not a Vercel dashboard secret.
- All staff with `registry_manage` share one hosted registry workspace, while each request retains its authenticated operator hash for audit attribution and release allowlisting. On the first authenticated request after this change, records from prior per-operator workspaces are consolidated into that single registry workspace without changing license/signing data. School-claimed records and fixtures retain their existing special scope rules.
- The dashboard's **Staff administrators** screen uses the separate Bravo staff-account API. Only the environment super-admin can create or revoke staff; new accounts are least-privilege and must be granted `registry_manage`. Their random staff token is returned once and only its hash is stored.
- **School-specific pricing** is an agreed amount in kobo stored per school, with reason/operator/time audit data. It replaces the published rate for that school's future activation or renewal checkout; existing invoices remain immutable. The dashboard accepts naira and converts to kobo. **Suspension** (`hold`/`resume`) is reversible and restores held whole days; **revocation** is the separate security denial already supported by the registry.
- **Server updates** are signed releases. Publishing remains fail-closed unless the authenticated operator hash is in `BRAVO_RELEASE_OPERATORS`; the HTTPS URL must match `BRAVO_RELEASE_HOST`. The dashboard can also publish the supported client minimum. School-server update messages arrive through signed registry leases; the dashboard shows reported versions that are behind.

## GitHub release and public download flow

- Set `BRAVO_CENTRAL_GITHUB_REPOSITORY=owner/repository` and publish a stable GitHub Release containing the configured installer asset (default `BravoCentral.exe`). The repository must be public for unauthenticated school servers and website visitors to download the binary. `BRAVO_CENTRAL_GITHUB_TOKEN` is optional, server-only, and used for private release metadata / API rate limits; it does not make a private release downloadable to schools through the public redirect.
- The website's stable `/bravo-central/download` endpoint redirects to GitHub's `/releases/latest/download/<asset>` URL. It does not host a second copy. It fails closed (503) when the repository setting is missing/invalid.
- On dashboard sign-in, and every 30 minutes while the dashboard remains open, an operator on `BRAVO_RELEASE_OPERATORS` triggers an automatic server-side lookup of GitHub's latest stable release. The Updates page also has a manual sync action. The registry only publishes if GitHub returns a valid three-part version, the exact installer asset, a positive size, a SHA-256 asset digest and a matching GitHub HTTPS URL. Missing metadata or a downgrade is rejected; an identical release is an idempotent no-op. No token or GitHub API response is exposed to the browser beyond the signed release result.
- A successful publish signs the metadata with the registry's existing Ed25519 identity. A licensed school server receives it on its next registry/lease refresh, not as a direct inbound push (the school may be offline or behind NAT). It verifies the signature, downloads the exact byte count and SHA-256, stages the bundle, and leaves the apply/restart decision to the school operator; an in-progress exam blocks applying. The transfer package includes the signed-release and prepare/apply logic, but the full school application/Windows installer integration is outside this repository and must still be reconciled and tested on the school-server source before go-live.

## Student-seat cap scope

- The vendor dashboard accepts an optional maximum student-account count when issuing an activation key. A positive integer is encoded in the vendor-signed key, returned in the registry record and restated in signed leases; blank means no cap for backwards compatibility. Key encoding and lease propagation are covered by licensing tests.
- This checkout contains the vendor registry and transfer licensing package, not the full school roster/admission application. Therefore it does **not** prove that the Windows school app refuses its next student create at the cap. That school-side admission check must consume the verified `seats` entitlement, count students according to the agreed active/left/graduated policy, and reject atomically at the limit. Verify this in the actual school-server source and on Windows before treating seat enforcement as complete.

## Turso and concurrent Vercel instances

- Registry state uses the registry's dedicated Turso database through `BRAVO_TURSO_URL` and `BRAVO_TURSO_TOKEN`. Do not substitute the Edumax application database settings (`TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`).
- The app route takes a short-lived atomic Turso mutex before loading the synchronous registry snapshot and releases it after all queued writes settle. This serializes concurrent Vercel invocations so they do not write divergent in-memory snapshots.
- Local licensing mode remains SQLite. The existing hosted libSQL adapter preserves the registry's synchronous read/transaction contract with atomic libSQL batches.
- Automated tests use a fake libSQL client; they do not verify deployed Vercel secrets, Turso credentials, connectivity, or provider durability.

## Signing-key continuity

- In local development and Vercel Preview, if explicit keys are absent, the route derives stable Ed25519 signing and billing-outbox keys from `BRAVO_OPERATOR_SECRET` using separate HKDF contexts. The secret must remain unchanged for consistent identities across instances and deployments.
- Vercel Production fails closed unless `BRAVO_REGISTRY_SIGNING_KEY` contains the intended permanent Ed25519 PKCS#8 private key. PEM (multiline or escaped) and single-line base64-encoded DER are accepted; the latter is byte-for-byte the same key material with the PEM armor removed. A configured valid key takes precedence over derivation and preserves the vendor signing identity.
- `BRAVO_REGISTRY_BILLING_KEY` is an optional server-only override; without it, the billing key is derived from the operator secret. Set a dedicated permanent 32-byte billing key before accepting pending billing data; keep it stable thereafter.
- Neither private key is written to Turso. Vercel's temporary filesystem contains short-lived mode-0600 working copies only for the licensing library's file-based interface; request cleanup removes that temporary directory.
- Key rotation after schools are deployed changes license trust; rotation of the billing key makes existing encrypted pending messages unreadable. Keep explicit key values out of source control and client bundles.

## Environment wiring

The dashboard remains at a dedicated configurable path, separate from Learning Centre and the Edumax staff console:

- `BRAVO_REGISTRY_DASHBOARD_PATH=/bravo-central/dashboard` (default; not an access control)
- `BRAVO_CONSOLE_PATH` controls only the separate Edumax staff console.
- `BRAVO_OPERATOR_SECRET` is a random secret of at least 32 characters used to sign/verify operator assertions.
- `BRAVO_TURSO_URL` and `BRAVO_TURSO_TOKEN` point to the registry's authoritative Turso database.
- `BRAVO_REGISTRY_SIGNING_KEY` is the existing vendor Ed25519 private key described above.
- `BRAVO_PAYSTACK_SECRET` is the server-only Paystack secret. `BRAVO_BILLING_ENV` must match its `test` or `live` prefix; `BRAVO_BILLING_TERMLY_KOBO` and `BRAVO_BILLING_YEARLY_KOBO` set the authoritative prices. Use test-mode credentials and the test webhook for test charges. If public activation orders and Central renewals use the same Paystack integration/webhook, `PAYSTACK_SECRET_KEY` and `BRAVO_PAYSTACK_SECRET` must be the same key for that environment.
- Keep Paystack's existing webhook URL as `https://www.edumaxsolutions.com.ng/api/webhooks/paystack`; it dispatches public activation references and school renewal references to their separate fulfillment paths. `/payments/paystack` is also available for a renewal-only webhook integration.
- `BRAVO_ISSUER_URL` is a school-build setting, not a Vercel secret; set it to `https://www.edumaxsolutions.com.ng` in the school application that calls the issuer client.
- Staff who need dashboard access must have `registry_manage`; the existing super-admin bypass remains.
- `BRAVO_RELEASE_OPERATORS` is a comma-separated allowlist of 48-hex operator hashes; empty disables publish/sync. The operator hash is `SHA-256("operator:" + staffId.trim().toLowerCase()).slice(0, 48)`, matching the registry assertion identity, not the staff token. `BRAVO_RELEASE_HOST` defaults to `github.com`.
- `BRAVO_CENTRAL_GITHUB_REPOSITORY` selects the public release repo (required for public download), `BRAVO_CENTRAL_GITHUB_ASSET` defaults to `BravoCentral.exe`, and optional `BRAVO_CENTRAL_GITHUB_TOKEN` is server-only metadata/API auth, never sent to a school or browser.

No `BRAVO_REGISTRY_API_URL`, separate licensing service deployment, dashboard asset host, or additional DNS name is required for this app route.
