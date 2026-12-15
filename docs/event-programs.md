# Event programs and QR links

The program feature uses one reusable attendee-facing page at `/programs/[slug]`; each program is a database row, not a separately generated HTML file. Only published event schedule fields are rendered publicly. Drafts remain inaccessible to attendees, and the public route is `noindex`.

## Deployment setup

1. In the production Supabase project, apply `supabase/programs.sql`.
2. Set `NEXT_PUBLIC_PLATFORM_MODE=supabase`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY` in the hosting environment. Never expose the service role key with a `NEXT_PUBLIC_` prefix.
3. Redeploy. The separate dashboard and sign-in are at `/event-admin` (not the learning/tutor login). Sign-in uses an existing Supabase Auth email/password account, and the server verifies that account has `user_roles.role = 'admin'`; there is intentionally no public registration. Saving/publishing is available only after that check. The existing UI also checks its teacher-session gate.
4. Create a program, review the attendee link, and download the generated PNG QR code. Anyone with a published link can view its public details; unpublish by saving with **Publish for attendees** unchecked.

The service role is used only in server handlers/pages, and the table denies direct `anon`/`authenticated` access. Public reads use an explicit attendee-field allowlist and require `published = true`. Keep attendee identities, internal notes, and other sensitive data out of program content.

## Notes

- Public slugs are randomly generated (144 bits of entropy); they are identifiers, not access controls for private material.
- Saved programs are persisted and can be reloaded from the admin program list for later editing. This first release does not include a delete action.
- Database migrations and hosting environment changes must be performed in the deployment project by an authorized maintainer; code changes alone do not enable production storage.
