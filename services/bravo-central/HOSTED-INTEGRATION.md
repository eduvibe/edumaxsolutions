# Hosted registry + dashboard integration (development)

This tree is a development integration package, not a deployed service. Production deployment and any live payment remain separately gated by explicit authorization.

## Request/auth boundary

- The dashboard assets are served by `dashboard/serve-hosted.mjs`; they contain no operator identity or signing secret.
- The dashboard keeps the Edumax staff bearer token in `sessionStorage` for the current browser tab and sends it only to its same-origin `/api/bravo/registry/*` route.
- `dashboard/serve-hosted.mjs` forwards only the allowlisted `app`, `state`, and `action` routes to the Edumax HTTPS origin. It strips cookies, browser-provided operator/workspace headers, and other request headers.
- The Edumax route `src/app/api/bravo/registry/[operation]/route.ts` validates the staff token against the existing staff table and requires `registry_manage` for state/actions. It signs the stable staff ID using `BRAVO_OPERATOR_SECRET`.
- The licensing listener verifies that signed assertion in `licensing/src/operator-api.mjs`; the registry derives the operator and workspace from the verified subject. Browser-supplied identity headers are not trusted.

## Store/durability

- Local mode remains `BRAVO_STORE=sqlite`.
- Hosted mode is `BRAVO_STORE=libsql`; startup fails closed unless `BRAVO_TURSO_URL` and (for a hosted database) `BRAVO_TURSO_TOKEN` are set and the store can be read.
- `licensing/src/store-libsql.mjs` preserves the registry's synchronous read/transaction contract with an in-memory snapshot and atomic libSQL batches. HTTP success is withheld until `settled()` succeeds. The licensing API, payment webhook, dashboard state and dashboard actions have explicit durability boundaries.
- Run exactly one licensing process per database. The in-memory read model is not safe for multiple writers.
- Unit tests use a fake libSQL client. They do not connect to Turso and do not certify hosted credentials, networking, or a real hosted database.

## Environment wiring

The Edumax Vercel app mounts the Bravo Central operator UI at a dedicated path, separate from the Edumax Bravo staff console:

- `BRAVO_REGISTRY_DASHBOARD_PATH=/bravo-central/dashboard` (default; not an access control)
- `BRAVO_CONSOLE_PATH` continues to control only the separate Edumax staff console.
- The Central UI calls the same-origin Edumax `/api/bravo/registry/*` edge, which validates the staff token and forwards signed operator assertions to the registry.

The optional standalone `dashboard/serve-hosted.mjs` remains available when the asset host is deployed separately; it is not what creates a URL from the source folder name.

Licensing service:

- `BRAVO_STORE=libsql`
- `BRAVO_TURSO_URL` and `BRAVO_TURSO_TOKEN`
- `BRAVO_OPERATOR_SECRET` (random, at least 32 characters)
- `BRAVO_STUDIO_DATA` must point to persistent private storage (the registry signing identity is kept there).
- On a TLS-terminating host ingress, set `BRAVO_ISSUER_TLS_TERMINATED=true`; `PORT` and `0.0.0.0` are used by default, so explicit port/bind values are unnecessary. `BRAVO_ISSUER_CERT` and `BRAVO_ISSUER_KEY` are only needed if this process terminates TLS directly; provide both or neither.

Edumax app edge:

- `BRAVO_REGISTRY_API_URL` = HTTPS origin of the licensing service
- `BRAVO_OPERATOR_SECRET` = the same secret configured on the licensing service
- Staff who need dashboard access must have `registry_manage`; super-admin retains the existing bypass.

Dashboard asset host:

- Build with `cd dashboard && npm ci && npm run build`
- Run with `npm run serve:hosted`
- `BRAVO_EDUMAX_EDGE_ORIGIN` = HTTPS origin of the existing Edumax app; defaults to `https://www.edumaxsolutions.com.ng`
- `BRAVO_DASHBOARD_PORT`/`PORT` is served behind a TLS-terminating host proxy; the service binds to `0.0.0.0` by default.

`dashboard/serve-dashboard.mjs` is still a separate synthetic, read-only demo. It is not the hosted dashboard server and must not be deployed as production.
