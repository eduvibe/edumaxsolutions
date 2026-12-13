# Security framework implementation and verification plan

**Status date:** 2026-11-02 (reaudit pass)
**Scope:** repository code and engineering practices for EduMax Solutions. Hosted controls require separate verification.
**Assurance statement:** this is a prioritized working plan, not certification, complete framework conformance, or a penetration-test report. Checklist items are intentionally scoped; status `Open` means not verified.

## Current snapshot and highest priorities

- Re-audit applied compatible dependency updates without `--force`, removed unused Firebase/TanStack-Firebase/Genkit-Next packages, upgraded Nodemailer to 10.6.6 and Zod to 4.6.7, and updated the lockfile. Current `npm audit --omit=dev` reports **65 advisories: 1 low, 59 moderate, 5 high, 0 critical**. This is not a clean audit. Remaining highs are transitive Genkit/OpenTelemetry/Zod findings plus Next's nested PostCSS issue; the fixes offered require a Genkit or Next major-version change. Re-run against the release lockfile.
- The app sets several useful browser headers. CSP is **report-only**, and permits `'unsafe-inline'` and `'unsafe-eval'`; no enforcement or successful browser-violation review is claimed.
- `npm run lint` now passes with zero warnings after adding the missing `resultsEventId` dependency in `BravoConsoleClient.tsx`. No GitHub Actions workflow is currently present; a workflow push was previously blocked because the GitHub App lacks `workflows` permission.
- Review targets identified for follow-up include broad wildcard CORS in `src/lib/bravo/http.ts`, all 69 API route files, role/resource authorization, user-controlled URL fetching in downloadable-resource routes, upload/resource size limits, and deployment secrets/permissions. These are review targets, not confirmed vulnerabilities unless separately reproduced.
- Fixed and tested in this re-audit: production demo-mode write APIs now fail closed; public note lookup filters out unpublished records; contact-form values are HTML-escaped before email rendering and the endpoint is rate-limited; rich-text sanitization removes active content and sanitizes descendants; Cloudinary archive fetches require the exact HTTPS asset host, reject redirects, time out, and enforce an 8 MiB per-asset limit. Password-reset links use the canonical origin, requests are rate-limited, tokens are atomically claimed once, and the in-memory limiter has a bucket cap. Provider-backed integration tests, distributed rate limiting, session revocation, and aggregate archive/body limits remain unverified.

## Re-audit findings fixed in this pass

These were reproduced or verified against the checked-out route/data flows; tests are listed beside the fix. The remainder of the API/security review is still open.

| Finding | CWE / impact | Exploit path observed | Mitigation and evidence |
|---|---|---|---|
| Production demo store accepted unauthenticated writes | CWE-862 / CWE-306; public callers could inject questions, notes, essays, topics, or templates into process-local demo state when production ran without Supabase configuration. | Confirmed by route review: several mutation handlers fell through from Supabase mode into unauthenticated demo-store writes. | Production demo mutations now return 503 in seven routes; local development remains available. API-boundary regression test covers question creation; guard is applied at each fallback mutation. |
| Note-by-ID lookup did not filter unpublished records in Supabase mode | CWE-200 / CWE-862; a guessed or disclosed record ID could expose a draft. | Confirmed in shared `getNoteById`, called by public page/API routes; the demo branch already filtered published notes. | Supabase lookup adds `published = true`; test asserts the filter is present. |
| Contact form content was inserted into HTML email without encoding | CWE-79; crafted markup could alter the administrator/customer email content. | Reproduced with markup in contact-name/message fields against the mail-rendering code path. | HTML-escape all interpolated values, constrain field sizes, and rate-limit submissions; `tests/api/contact-security.test.ts`. |
| Cloudinary archive fetch accepted hostname suffixes and followed redirects, with no body cap | CWE-918 / CWE-400; a deceptive host match or redirect and unbounded response could make public archive generation fetch/retain attacker-selected content. | Confirmed the previous check used `hostname.endsWith(...)` and default redirect-following `fetch`. | Exact HTTPS hostname, no credentials, `redirect: error`, 10-second timeout, streamed 8 MiB cap; hostile-host, redirect, and oversize tests. |
| External template/video links accepted unsafe schemes | CWE-79 / CWE-601; persisted `javascript:` URLs could become active browser links or redirect destinations. | Confirmed untrusted URL fields were inserted into `href`/redirect without protocol validation. | HTTPS-only URL validation at template write/display/redirect boundaries; reject credentials; `tests/platform/safe-https-url.test.ts`. |
| Authenticated static teacher invite code had no attempt throttling | CWE-307; unlimited code guessing by a signed-in account. | Confirmed the legacy role-registration route compared a shared code directly without a rate limit. | Added per-IP and per-user process-local throttles, bounded code input, and constant-time comparison. A distributed limit still requires provider-backed storage. |
| Vulnerable and unused dependencies | CWE-1104; previous baseline had 6 critical production advisories and unnecessary direct Firebase/Genkit-Next dependencies. | Re-ran the production audit, inspected imports, and confirmed the unused packages were not referenced by application source. | Removed unused direct dependencies, upgraded Nodemailer and Zod, applied compatible lockfile updates; current production audit is 65 findings (1 low, 59 moderate, 5 high, 0 critical). Genkit/Next dependency remediation remains open. |

## Verification from this re-audit pass

- `npm run typecheck`: passed after migrating the affected schemas to Zod 4 (`z.enum` error configuration and key/value `z.record` signature) and fixing a possibly undefined test response.
- `npm test`: **31 test files, 223 tests passed**. The first run exposed an absent `server-only` mock in the demo-write test; the test now mocks that auth module and passes in the full suite.
- `npm run lint`: passed with zero warnings.
- `git diff --check`: passed.
- `npm audit --omit=dev`: **65 findings (1 low, 59 moderate, 5 high, 0 critical)**. High findings remain in transitive Genkit/OpenTelemetry/Zod paths and Next's nested PostCSS; the tool's proposed Genkit/Next resolutions require breaking upgrades. This audit is not a clean bill of health.
- `npm run build`: attempted but could not complete because the build tried to download Geist/Geist Mono from `fonts.googleapis.com` and the connection was reset. No successful production build is claimed.
- No staging/provider-backed security tests, hosted configuration review, exhaustive authorization review, or framework certification were performed.

## Repository-level progress board

| Framework | Repository implementation / evidence | Status | Next verification |
|---|---|---|---|
| OWASP ASVS 5.0.0 | Version-qualified mapping below; server auth helpers and security regression coverage exist; data inventory, session lifecycle, all route authorization, cryptography, logging, and configuration review remain incomplete. | Partial / Open | Review all routes against applicable v5.0.0 requirements; record evidence and exceptions per requirement. |
| MITRE CWE / Top 25 | Dependency advisory snapshot and initial dangerous-HTML / API review; no complete CWE audit performed. | Partial / Open | Triage vulnerabilities by exploitability and exposure; scan/report CWE-79, -89, -352, -862, -22, -287, -400, and related findings with code-specific evidence. |
| NIST SSDF 1.1 | This policy, agent rules, and framework plan establish initial practices; repeatable CI, release/vulnerability response evidence, and risk acceptance process are incomplete. | Partial / Open | Add required protected-branch checks, dependency review, secret scanning, release controls, and documented vulnerability triage. |
| OWASP Secure Coding with AI | `AGENTS.md` sets untrusted-input, least-privilege, no-secret, and human-review expectations. | Initial controls | Ensure agents run sandboxed with scoped credentials and human approval for privileged actions in the actual platform configuration. |
| OWASP WSTG 4.2 | Focused sanitizer regression tests added; no complete dynamic test or authenticated role matrix. | Partial / Open | Execute applicable v4.2 test cases on staging with test accounts and documented evidence. |
| SLSA 1.2 | No verified signed provenance, isolated hosted build platform, or release artifact attestation in this repository. | Not established | Configure immutable release workflow, minimal CI identity, artifact digest and signed provenance; verify provenance from an independent consumer. |
| CIS Benchmarks | Hosting is managed/hosted; no provider account or instance configuration verified here. | External / Open | Identify Vercel/hosting, database, identity, and developer endpoint products; apply their relevant CIS Benchmark controls or document provider responsibility. |
| STRIDE | Threat model below identifies principal trust boundaries and scenarios; mitigations and residual risk need route/provider validation. | Initial model | Validate flows with product owners, add abuse cases and owners, and revisit after architecture changes/incidents. |

## Prioritized work backlog

### P0 — before a production security sign-off

1. Resolve or formally risk-accept the five remaining high-severity production advisories; zero critical findings remain in the current production tree. Prioritize the Genkit/OpenTelemetry transitive path and Next/PostCSS, test major upgrades, and avoid blanket `npm audit fix --force`.
2. Review the 69 API routes for authentication, per-object authorization, schema validation, abuse limits, and safe error behavior. Create a route-to-role matrix and negative tests for anonymous, student, teacher, and admin access.
3. Review file uploads and server-side URL fetching for request size, MIME/content verification, SSRF/redirect behavior, response-size ceilings, archive expansion, and safe output filenames.
4. Add integration tests for the canonical reset-link origin, atomic one-time token claim, expiry, password-update failure handling, provider-backed rate limits, and account/session revocation behavior.
5. Verify production secrets, database row-level policies, SMTP, Cloudinary, identity provider, backup, logging, and incident response in their actual provider consoles. Do not put secret values in this repository.

### P1 — before broad rollout

- Inventory personal/student data, retention and deletion obligations, database access paths, and third-party processors.
- Test CSP in report-only mode across actual routes, enumerate required sources, collect violations, then consider nonce/hash-based enforcement. Do not enable a guessed policy.
- Restrict CORS to documented required origins if the public client topology permits; explicitly test desktop/web client compatibility.
- Add CI dependency alerts, secret scanning, static analysis, protected branch review, and a repeatable staging WSTG test run. Agree on severity SLAs and risk-acceptance expiry.
- Obtain reproducible release provenance and verify build identity and artifact digest before distribution.

### P2 — continuous assurance

- Run threat model reviews for major features and trust-boundary changes.
- Re-test authorization, injection, access control, upload, authentication, business logic, and deployment configuration after material changes.
- Review dependency advisories and stale exceptions at least monthly; record owner, rationale, mitigation, and review date.

## OWASP ASVS 5.0.0 scoped starter checklist

Use requirement IDs from the official **v5.0.0** release only and record the exact ID, applicability, evidence, reviewer, date, and exception. The list below is a work breakdown, not a complete transcription of the standard.

| ASVS area (v5.0.0) | Initial evidence / work |
|---|---|
| V1 Encoding and Sanitization | Verify all HTML, rich text, URL, and serialized output contexts; retain the rich-text sanitizer regression tests; search for unsafe HTML sinks. |
| V2 Validation and Business Logic | Map Zod schemas and domain invariants for every API operation; add size/range limits and replay/concurrency tests. |
| V3 Web Frontend Security | Review CSP, framing, script/style loading, browser storage, postMessage usage, and third-party scripts; current CSP is report-only. |
| V4 API and Web Service | Review authentication, object-level authorization, CORS, request size, method/content-type handling, rate limits, and error disclosure across every route. |
| V5 File Handling | Review Cloudinary signing, type/size constraints, archive handling, downloaded URL trust, redirects, and safe disposition. |
| V6 Authentication | Validate identity provider configuration, password reset/recovery, account enumeration controls, MFA/admin requirements, and session invalidation. |
| V7 Session Management | Document bearer-token storage/transport, expiry, revocation, logout, refresh, and CSRF implications for each client. |
| V8 Authorization | Build role/action/resource matrix and test horizontal/vertical privilege changes, database RLS, and ownership checks. |
| V9 Self-contained Tokens | Inventory all JWTs, signed activation/release tokens, key rotation, validation, expiry, and algorithm/key handling. |
| V10 OAuth and OIDC | Review provider redirect allowlists, state/nonce/PKCE, scopes, and callback validation where applicable. |
| V11 Cryptography | Inventory signing/encryption/hash purposes, key storage/rotation, entropy, and legacy algorithms; distinguish password hashing from checksums/signatures. |
| V12 Secure Communication | Verify HTTPS, HSTS scope/preload readiness, TLS configuration, SMTP TLS, and outbound connection policy at providers. |
| V13 Configuration | Review production headers, debug/error modes, CORS, secrets, environment separation, and least-privilege provider access. |
| V14 Data Protection | Inventory student/personal data, minimize collection, protect logs/backups, define retention/deletion, and validate access boundaries. |
| V15 Secure Coding and Architecture | Review injection, SSRF, resource exhaustion, concurrency, error handling, and security tests. |
| V16 Security Logging and Error Handling | Ensure security events are useful and attributable without logging tokens, credentials, or unnecessary personal data; verify alerting and retention. |
| V17 WebRTC | Determine applicability; if unused, document not applicable and verify no exposed WebRTC features. |

## OWASP WSTG 4.2 staging test scope

Run only against an authorized non-production environment using synthetic accounts and data. Record WSTG v4.2 case ID, build SHA, role, result, evidence location, and remediation. Prioritize: `WSTG-INFO` deployment discovery; `WSTG-CONF` headers/CORS/TLS; `WSTG-IDNT` account lifecycle; `WSTG-ATHN` reset/login/session; `WSTG-ATHZ` vertical/horizontal access; `WSTG-SESS` bearer lifecycle; `WSTG-INPV` XSS/injection/SSRF/upload; `WSTG-ERRH` errors; `WSTG-CLNT` DOM XSS/HTML injection; `WSTG-BUSL` invite redemption/reset/release business rules; `WSTG-APIT` authorization, schema, CORS, and resource limits. The guide's broader test catalogue still applies according to product scope.

## MITRE CWE / Top 25 triage

Treat Top 25 entries as prioritization guidance, not proof of a defect. For each suspected CWE: cite the affected file/route, attacker preconditions, reachable data flow, impact, regression test, and disposition. First-pass categories: CWE-79 XSS, CWE-89 SQL injection, CWE-352 CSRF, CWE-862 missing authorization, CWE-863 incorrect authorization, CWE-22 path traversal, CWE-918 SSRF, CWE-287 improper authentication, CWE-400 uncontrolled resource consumption, CWE-20 input validation, CWE-798 hard-coded credentials, and CWE-312 cleartext sensitive data storage. Include CWE-1104/known-vulnerable dependencies in dependency review where applicable.

## NIST SSDF 1.1 and release process

- **PO — Prepare the Organization:** name a security owner; maintain this risk backlog, data-flow inventory, review SLA, training, and approved tooling.
- **PS — Protect the Software:** least-privilege repository/CI identities, protected branches, secret scanning, scoped secrets, controlled dependencies, backups, and access review.
- **PW — Produce Well-Secured Software:** design/threat review, peer review, schema validation, tests, dependency/static analysis, reproducible build inputs, and release checklist.
- **RV — Respond to Vulnerabilities:** private intake, triage/ownership, patch and release, notification, credential revocation when needed, root-cause learning, and closure evidence.

For each release retain commit SHA, lockfile and dependency-audit result, review approvals, test results, artifact digest, provenance/attestation (when configured), release notes, and known exceptions.

## SLSA 1.2 and CIS external controls

No SLSA level is claimed today. The future pipeline should build from a protected immutable revision in a hosted, isolated builder; use least-privilege workflow permissions and pinned actions; generate authenticated provenance binding source, builder, parameters, and artifact digest; prevent artifact substitution; and provide a verifier procedure. Validate requirements against the SLSA 1.2 spec before claiming a level.

CIS controls depend on the actual products and responsibility boundaries. Confirm hosting provider, database service, identity/email provider, DNS/CDN, developer OS, and CI. Apply appropriate CIS Benchmarks to controllable systems; request/retain provider assurance for managed layers; document exceptions and account/security settings. This repository cannot verify hosted controls.

## STRIDE initial threat model

### Assets and trust boundaries

- Assets: student/teacher/admin identities, student records and assessment content, reset/invite tokens, database records, Cloudinary uploads, SMTP credentials, Bravo licensing/signing keys, release installer metadata, and build artifacts.
- Actors: anonymous visitor, student, teacher, administrator, malicious account holder, compromised third-party/service account, and compromised build dependency.
- Boundaries: browser/Electron client to Next.js API; API to Supabase/Turso; API to Cloudinary/SMTP/GitHub; contributor/CI to package registry/build artifact; managed-hosting control plane.

### Initial abuse cases and controls to validate

| STRIDE | Scenario | Existing/required control | Residual work |
|---|---|---|---|
| Spoofing | Stolen/replayed bearer, invite, reset, or operator token impersonates a user/operator. | Supabase identity validation and signed/token-based flows exist. | Validate expiry, revocation, rotation, MFA for admins, one-time atomic claims, and audit trail. |
| Tampering | Student or teacher changes another user's records, signed metadata, or uploaded content. | Role helpers, input schemas, content sanitizer, signed release metadata. | Test object ownership/RLS and tamper cases on every mutation route and release boundary. |
| Repudiation | Privileged content, account, license, or role changes cannot be attributed. | Some records track actor identity. | Define security event log, integrity, retention, alerting, and privacy-safe fields. |
| Information disclosure | API response, export, logs, backup, reset flow, or vulnerable dependency reveals personal data/secrets. | Generic public errors in places; bearer auth. | Review all routes/logs/exports, DB policies, transport, retention, and 105 advisory snapshot. |
| Denial of service | Oversized upload/archive, expensive query/AI request, URL fetch, or reset/invite brute force consumes resources. | Some in-memory endpoint rate limiting exists. | Bound body/response/compute; distributed limits and provider quotas; test under controlled load. |
| Elevation of privilege | Student promotes role or invokes admin action; CI/dependency gains excessive release authority. | Server-side role checks and limited release operator configuration. | Negative authorization matrix; protect branches/release credentials; minimize CI permissions and verify attestation. |

Review this model with feature owners and update it when data flows, vendors, or trust boundaries change.
