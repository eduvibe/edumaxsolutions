# Learning platform migration: Supabase to dedicated Turso

**Status:** Planned only. Do not start the learning-platform cutover until the Bravo Central cycle is complete and the user says to resume this work.

## Goal and boundaries

Move the learning/resources platform off Supabase entirely so that resource availability and user authentication no longer depend on the Supabase project. Keep three independent databases and credentials:

| Product | Database | Existing/proposed server environment variables |
|---|---|---|
| Learning/resources | New, dedicated Turso database | `LEARNING_TURSO_DATABASE_URL`, `LEARNING_TURSO_AUTH_TOKEN` |
| Bravo CBT | Existing Bravo CBT database | `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` |
| Bravo Central registry | Existing dedicated registry database | `BRAVO_TURSO_URL`, `BRAVO_TURSO_TOKEN` |

Never use a Bravo URL/token as the learning database configuration or put all products into one database. Turso connection credentials authenticate the server's database connection; they are not student/teacher/admin credentials.

Use Better Auth as the application-auth layer, backed by the learning Turso database through Drizzle's libSQL adapter. Better Auth needs its own stable server-only secret and canonical app URL, normally `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`. The secret is generated randomly for the deployment, is not supplied by Turso or Supabase, and must never be sent to the browser or committed. Verify the exact package/adapter versions against the repository's Next.js/React versions before installation.

## Current repository facts

- Learning reads, writes, sign-in, and role checks currently depend on Supabase. The platform store is in `src/lib/platform/store.ts`; API authorization helpers are in `src/app/api/_lib/supabaseAuth.ts`; browser auth is in `src/lib/platform/supabaseBrowser.ts`.
- Many platform components call Supabase Auth directly or obtain its access token. Replacing only the database client would leave Supabase Auth as a production dependency.
- The API tree currently contains 69 `route.ts` files. Inventory and update all learning-related routes; do not assume every route is a learning route because Bravo endpoints share the app.
- `@libsql/client` is already used by Bravo. The learning platform still needs its own client, repositories, schema, and Turso database.
- Supabase SQL sources define curriculum, learning content, teacher workflows, authentication support, and RLS policies. The codebase's RLS files are not a substitute for app-level authorization once the new server APIs are in place.
- No live Supabase export, Turso import, Better Auth setup, or production cutover has been performed. No Supabase credentials or dataset were available to this migration-plan task.
- The user reports there are no real student/teacher accounts to migrate; there is a superadmin account whose role/recovery history is unreliable. Bootstrap a fresh superadmin rather than trusting or copying that identity.

## Data to preserve

Export from the existing Supabase source and import into the learning database, preserving stable IDs, public slugs, relationships, timestamps, sort/order fields, publication state, and counters where present:

1. `curriculum_subjects`, `curriculum_topics`, `curriculum_lessons` (subjects → topics → lessons).
2. `notes`, `mcq_questions`, `essay_questions`, `lesson_videos`, `templates`.
3. Collaborative authoring state when it exists and is still wanted: `topic_notes`, `note_suggestions`, `suggestion_votes`, `note_revisions`, `topic_note_locks`.
4. Teacher application/invite data only if still operationally needed. Do not import stale users, old passwords, Supabase sessions, password-reset tokens, or the compromised/recovered admin identity as an active account.

Keep existing Cloudinary asset URLs unless a separate asset migration is explicitly requested. Convert Postgres-specific representations deliberately: UUIDs to text IDs, `text[]` to JSON text, JSONB to JSON text, and timestamps to normalized ISO-8601 text. Preserve rich-text JSON and HTML exactly enough to keep existing renderers and sanitize at the same boundaries.

## Phased implementation (after Bravo Central)

### 0. Preflight and isolation

- Confirm the Bravo Central cycle is complete before changing learning code or environment variables.
- Create a dedicated learning database in the existing Turso account (or a new one) and a separate token with only the required database scope.
- Add server-only learning environment parsing. Add a learning backend mode only when the adapter is implemented; never make a missing learning URL silently fall back to Bravo's database or demo writes in production.
- Keep secrets out of source control, browser bundles, logs, and chat. Do not change current Bravo environment names or values as part of learning setup.

### 1. Build the learning schema and repository

- Add a learning-only Turso client and schema migrations using `LEARNING_TURSO_DATABASE_URL` / `LEARNING_TURSO_AUTH_TOKEN`.
- Implement explicit server-side repository functions for curriculum, notes, questions, essays, videos, templates, and collaborative workflows. Use parameterized SQL and bounded pagination/input sizes.
- Preserve existing public reads of published resources. Keep teacher/admin writes behind server authorization and resource/role checks. Do not make the Turso credential available in client code.
- Keep domain types independent of Supabase-generated response types so routes and UI can move incrementally.

### 2. Replace Supabase Auth with Better Auth

- Configure Better Auth with the learning Turso database through the Drizzle libSQL adapter; generate and review its schema before applying it.
- Use secure, HttpOnly, Secure-in-production, SameSite cookies and server-verified sessions. Never trust a browser-supplied role or user ID.
- Store roles server-side (`student`, `teacher`, `admin`) with role changes restricted to an administrator. Public signup must never grant teacher/admin access; teacher access remains invite/application/admin-provisioned.
- Bootstrap one new superadmin through a one-time, server-only setup command/flow. Require a strong password, hash through the auth library, assign the role server-side, and disable/close the bootstrap path after success. Do not hard-code a default password.
- Implement password reset/email verification using the existing mail provider only after verifying its configuration. Store one-time reset state through the auth library, with expiry, one-time use, and rate limits.
- Replace browser calls to `supabase.auth.*` and `getSupabaseAccessToken()` with Better Auth session/sign-in methods and same-origin cookie-authenticated API requests.
- Replace `requireUser`, `requireTutor`, `requireAdmin` behavior with server-side Better Auth session plus role/resource authorization helpers. Add negative tests for anonymous, student, teacher, and admin access.

### 3. Migrate content safely

- Add an export/import tool that reads Supabase without modifying it and writes only to the dedicated learning Turso database. Read credentials from environment variables; never print them or include them in URLs/log output.
- Take a source snapshot/backup first. For cutover, pause learning writes briefly or use a documented delta pass; do not dual-write production data without idempotency and conflict rules.
- Import in dependency order: subjects, topics, lessons, resource/content tables, then collaboration records. Preserve IDs and slugs. Use transactions/batches, idempotent upserts, and foreign-key checks.
- Verify per-table row counts, duplicate/unique slugs, orphaned topic/lesson references, content hashes or representative content, JSON/rich-text validity, publication state, media URLs, and page/resource URL coverage.
- Keep Supabase intact as a read-only rollback source until acceptance checks pass. Never drop tables or disable the source project as part of the import.

### 4. Cut over and remove Supabase

- Run the learning UI and APIs against Turso in a non-production environment first; test public subject/topic/lesson pages, notes, quizzes, downloads, teacher editing, invitations, and admin management.
- Confirm the learning build works with all Supabase environment variables absent. Confirm Bravo CBT and Bravo Central still use their original database configurations and behavior.
- Cut over the learning backend only after data and authorization tests pass. Retain a verified Supabase export/backup through the rollback window.
- Then remove Supabase-only learning code, dependencies, variables, SQL/RLS setup that is no longer required, and stale UI auth paths. Do not remove Supabase-related Bravo functionality unless it is proven to belong to the learning stack.

## Acceptance gates

- Learning requests connect only to the dedicated learning Turso database; Bravo CBT and Bravo Central database URLs/tokens remain unchanged and separate.
- Learning pages show the same subjects/topics/lessons/resources after import, with stable slugs and valid links.
- Student/teacher/admin sessions work without Supabase; API tests prove anonymous/student users cannot perform teacher/admin actions and users cannot modify another user's protected resources.
- No browser bundle or client response contains Turso tokens, auth secrets, service credentials, or privileged session material.
- Import can be rerun safely and row-count/integrity checks pass. A tested rollback path exists before production cutover.
- Typecheck, lint, full tests, route-level authorization tests, and production build pass. A real staging Turso test is required before calling the migration complete.

## Resume point

Wait for the user to finish/approve the Bravo Central cycle. Then begin with repository/environment preflight and the dedicated learning schema/repository; do not change the live learning backend until a Supabase export and rollback plan are available. The plan is not evidence that migration or live-database verification has occurred.
