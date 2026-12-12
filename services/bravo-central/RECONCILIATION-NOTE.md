# Bravo Central implementation status and pre-Windows reconciliation

**Purpose:** Paste this note into the Bravo Central engineering/session thread to reconcile the registry, the school-server source, GitHub releases, and the production Vercel environment before testing on Windows.

## Executive status

The Edumax repository now contains the vendor-side pieces for school-specific activation/renewal prices, signed student-seat limits in activation keys, a public latest-release download redirect, and GitHub release metadata synchronization from the registry dashboard. The dashboard can sign a verified GitHub release into the registry using the existing registry signing identity.

This is **not yet proof of a working live Production deployment**. Vercel settings, the actual GitHub release repository/asset, Paystack live checkout, and the Windows school application have not been verified from this repository. In particular, the licensing transfer package can encode and report a seat cap, but the school roster/admission application that must block the next student at the cap is not included here. Do not call seat enforcement complete until that server-side check is reconciled and tested.

## What is implemented in this checkout

### 1. School-specific discounted prices and Paystack

- On a school's registry record, an authorized registry administrator can enter a termly and/or yearly agreed price, in NGN. The dashboard converts naira to integer kobo before sending it to the registry.
- The registry stores that override on that school's record, together with the operator, time and required reason. The published environment price remains the default for every school without an override.
- `registry-billing.mjs` selects the school override for that school's **first activation checkout and renewal checkout**. It writes the chosen amount into the invoice; Paystack initialization uses that amount, and Paystack verification/callback processing compares against the stored invoice. A browser cannot lower/change the amount.
- An invoice is an immutable snapshot. Repricing is refused while a payment is in progress; decline/settle the old invoice first. Clearing the override returns the school to the published price table.
- Licensing tests now exercise a discounted first activation and discounted renewal, and reject a quote at the general published amount when a school-specific price is active.
- **Limit:** This affects the registry's self-service billed checkout. An operator-issued activation key is not itself a Paystack charge. Live Production pricing/provider behavior has not been tested.

### 2. Student cap on activation keys

- The registry dashboard now accepts an optional positive whole-number student cap when issuing an activation key and shows the cap in the receipt, directory, and school record.
- `makeLicenseKey` includes the `seats` field in the vendor-signed activation key. The registry records the cap and its signed lease also carries it. Blank means no cap for compatibility with existing licenses.
- A licensing test verifies the issued key signature/readback, registry record and returned cap.
- **Not complete/verified:** The Bravo Central Windows school roster/admission application is not present in this checkout. `core.mjs` reads the `seats` entitlement and shared licensing code has a `seatCount` helper, but this checkout does not contain the roster create route wired to reject an add at the cap. The school-server source must check the verified cap atomically when a student is added, and tests must prove the limit and the policy for Disabled, Left school and Graduated records. Until that is done, the key carries the limit but the claim “the school will prevent adding student N+1” is unverified.

### 3. Public Windows download and latest-release synchronization

- The Bravo Central product page now has **Download for Windows** buttons. They link to the stable same-origin route `/bravo-central/download`.
- That route redirects to GitHub's `/releases/latest/download/<asset>` URL. It does not copy/host the binary. It returns 503 until a valid repository is configured.
- In the registry dashboard, an authorized operator's sign-in triggers a server-side check of the configured GitHub repository; while the dashboard remains open, it repeats that check every 30 minutes. The **Server updates** page also offers a manual “Check GitHub and sync” action. The sync:
  1. requests GitHub's latest stable published release (the server-only token, if configured, is never sent to the browser or a school);
  2. validates the three-part version tag, exact installer asset name, asset size, SHA-256 digest and canonical HTTPS GitHub download URL;
  3. submits that metadata to the registry's normal `publishRelease` operation, which signs it using the existing Bravo Registry Ed25519 key;
  4. refuses downgrades and is a no-op for identical metadata.
- A new signed release is included in registry leases. The Dashboard shows reported schools behind the release. The school's updater is designed to verify the signature, byte count and SHA-256, stage the update, and let the school operator choose when to apply/restart; applying during an exam is refused.
- **“Push” clarification:** school servers are local/offline and are not directly reachable from the registry. The registry cannot make an immediate inbound push. A school receives the signed update notice on its next registry/lease refresh (poll/check); then its local application can show the notice and the school can prepare/apply it at a suitable time. The actual Windows application's polling, notification UI and updater hookup are not in this vendor-side transfer package and must be checked in the school-server source.
- The current source tree does not establish the intended GitHub repository or that its latest release is publicly readable. A sandbox lookup of a repository name appearing in a test fixture was denied/not found, so it has deliberately **not** been assumed as the deployment value.

## Required deployment configuration (server-side only)

1. `BRAVO_CENTRAL_GITHUB_REPOSITORY=owner/repository` — confirm the correct repository with the Bravo Central source owner. It must be **public** for the public website and school PCs to download the release directly from GitHub.
2. `BRAVO_CENTRAL_GITHUB_ASSET=BravoCentral.exe` — must exactly match the Windows installer asset attached to every stable GitHub Release. The GitHub Releases API must expose its SHA-256 digest; sync fails closed if not.
3. `BRAVO_CENTRAL_GITHUB_TOKEN` — optional server-only token for GitHub metadata access/rate limits. A token does **not** make a private repository's asset publicly downloadable through the public redirect.
4. `BRAVO_RELEASE_OPERATORS` — comma-separated 48-hex operator hashes allowed to publish signed releases. Empty disables publication/sync. The operator hash is `SHA-256("operator:" + staffId.trim().toLowerCase()).slice(0, 48)`; it is derived from the authenticated staff ID, not the staff token.
5. `BRAVO_RELEASE_HOST=github.com` — existing signed release URL host allowlist.
6. Preserve Production `BRAVO_REGISTRY_SIGNING_KEY` as the **same original Ed25519 key** already used by Bravo Central; PEM and base64 PKCS#8 DER are supported. Do not replace it with a derived or development key. The locally confirmed key type does not establish what Vercel currently stores.
7. Keep `BRAVO_TURSO_URL` / `BRAVO_TURSO_TOKEN` pointed at the dedicated registry database; they are distinct from the Bravo CBT staff-authentication database. Staff access uses the Bravo CBT/Edumax staff token with `registry_manage`; registry data and signatures are handled by the separate registry service/database.

The app example file documents the GitHub variables. No live Vercel environment values were read or changed in this task.

## End-to-end flows to reconcile

### Discounted activation/renewal

`School server -> same-origin registry billing request -> registry authenticates the commissioned school and reads its per-school price (or default) -> immutable invoice -> Paystack checkout -> verified provider callback/check -> signed lease/grant.`

Use Paystack **test mode first**. Check that a discounted quote, invoice amount, Paystack initialized amount, verified amount and resulting grant all match. Repeat for initial activation and renewal. Then verify Production's registry billing realm and Paystack configuration separately; a passing local test is not a Production payment test.

### Activation seat cap

`Registry admin enters cap -> registry signs cap into activation key -> school verifies/applies key -> registry/lease reports the same cap -> school server checks cap in the transaction that adds a student.`

The first three steps are represented/tested in this repository. The final student-add enforcement step is an open school-server integration requirement and must be implemented or located/tested before the Windows acceptance run.

### Release and install

`Public GitHub stable release -> authorized dashboard sign-in/manual sync -> GitHub API metadata validation -> existing registry key signs release descriptor -> school receives descriptor on its next registry refresh -> school verifies descriptor -> installer downloads and verifies exact bytes/hash -> stages update -> school operator chooses apply/restart.`

Confirm the GitHub tag, asset filename, `asset.digest`, file size and URL against the actual EXE. Then confirm a school running an older version receives the notice, a current school does not, an update-held school stays held, download verification rejects a changed binary, and the apply action is deferred while an exam is running.

## Verification completed here

- Root tests: 206 passed (23 test files), including new GitHub release, download-route and registry-sync tests.
- Licensing suite: 39 passed, including discounted activation/renewal, seat-cap signed-key readback and idempotent release sync.
- `npm run typecheck`: passed.
- Standalone dashboard bundle build: passed.
- Targeted ESLint and `git diff --check`: passed.
- **Not verified:** live Vercel secrets/deploy, GitHub production repository access/release asset, live Paystack checkout, school-side admission enforcement, notification polling and Windows install/update behavior.

## Windows acceptance checklist / open answers for the Bravo Central session

- [ ] Confirm exact GitHub owner/repository, public visibility, stable tag convention and asset filename; confirm GitHub API `digest` is present for the installer asset.
- [ ] Confirm the packaged Windows server reads the lease's `seats` cap and atomically rejects adding another student at the cap. Identify the exact create/admission endpoint and add a regression test there.
- [ ] Confirm student-count semantics (especially disabled vs left/graduated) are identical in roster UI, API and `seatCount`.
- [ ] In a test registry and Paystack test mode, set a school override and compare the registry invoice amount with Paystack initialization and verified amount for both activation and renewal.
- [ ] Sign in as an allowlisted release operator after publishing a higher GitHub stable release; confirm registry sync publishes once and signs with the installed public-key identity.
- [ ] On an older licensed Windows server, confirm it receives the lease notice on its normal poll, shows the update, stages only a valid matching binary, and waits for the school operator to apply outside an exam.
- [ ] Confirm the public website download route resolves to the same current GitHub release asset, while a missing repository setting returns the expected not-available response.
- [ ] Before Production checkout/update testing, verify the existing Production signing key and registry Turso configuration; do not rotate signing identity.
