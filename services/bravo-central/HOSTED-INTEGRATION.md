# Bravo Central same-origin registry integration

The production dashboard is part of the Edumax Next.js app. Registry requests stay on the app's existing HTTPS origin; no registry hostname or separately hosted Node API is involved. This document describes application wiring only. Production deployment and any live payment remain subject to existing authorization.

## Request and authentication boundary

- The Bravo Central dashboard keeps its Edumax staff bearer token in `sessionStorage` for the current browser tab and sends it only to same-origin `/api/bravo/registry/*` routes.
- `src/app/api/bravo/registry/[operation]/route.ts` validates the bearer token against the Bravo staff table and requires `registry_manage` for state/actions.
- The route creates the operator assertion from the authenticated stable staff ID using `BRAVO_OPERATOR_SECRET`; browser-supplied identity/workspace headers are ignored. The assertion is verified using the licensing service's existing operator identity contract before registry calls.
- The app route calls the licensing registry core directly. It does not fetch `BRAVO_REGISTRY_API_URL` or require a separate Node host.
- State and action responses are returned only after `settled()` confirms the Turso write completed; otherwise the route fails closed with a bounded error response.
- All staff with `registry_manage` share one hosted registry workspace, while each request retains its authenticated operator hash for audit attribution and release allowlisting. On the first authenticated request after this change, records from prior per-operator workspaces are consolidated into that single registry workspace without changing license/signing data. School-claimed records and fixtures retain their existing special scope rules.
- The dashboard's **Staff administrators** screen uses the separate Bravo staff-account API. Only the environment super-admin can create or revoke staff; new accounts are least-privilege and must be granted `registry_manage`. Their random staff token is returned once and only its hash is stored.
- **School-specific pricing** is an agreed amount in kobo stored per school, with reason/operator/time audit data. It replaces the published rate for that school's future activation or renewal checkout; existing invoices remain immutable. The dashboard accepts naira and converts to kobo. **Suspension** (`hold`/`resume`) is reversible and restores held whole days; **revocation** is the separate security denial already supported by the registry.
- **Server updates** are signed releases. Publishing remains fail-closed unless the authenticated operator hash is in `BRAVO_RELEASE_OPERATORS`; the HTTPS URL must match `BRAVO_RELEASE_HOST`. The dashboard can also publish the supported client minimum. School-server update messages arrive through signed registry leases; the dashboard shows reported versions that are behind.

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
- Staff who need dashboard access must have `registry_manage`; the existing super-admin bypass remains.

No `BRAVO_REGISTRY_API_URL`, separate licensing service deployment, dashboard asset host, or additional DNS name is required for this app route.
