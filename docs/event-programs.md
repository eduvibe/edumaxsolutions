# Event programs and QR links

The program feature uses one reusable attendee-facing page at `/programs/[slug]`; each program is a database row, not a separately generated HTML file. Only published event schedule fields are rendered publicly. Drafts remain inaccessible to attendees, and the public route is `noindex`.

## Deployment setup

1. In the dedicated Event Programs Supabase project, apply `supabase/programs.sql`. This migration creates the new `event_programs` table and the minimum `user_roles` prerequisite if it is missing; the separate `supabase/roles_admin.sql` is for the broader platform role-management setup and is not required to bootstrap this feature.
2. Set these feature-specific host variables from that project: `NEXT_PUBLIC_PROGRAMS_SUPABASE_URL`, `NEXT_PUBLIC_PROGRAMS_SUPABASE_PUBLISHABLE_KEY` (Config/public), and `PROGRAMS_SUPABASE_SECRET_KEY` (Secret/server-only). Do not replace the existing site-wide `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`; those are used by the learning platform. Redeploy after setting the variables.
3. Redeploy. The separate dashboard and sign-in are at `/event-admin` (not the learning/tutor login). Sign-in uses an existing Supabase Auth email/password account, and the server verifies that account has `user_roles.role = 'admin'`; there is intentionally no public registration. Saving/publishing is available only after that check. An account provisioned with `app_metadata.force_password_change = true` is restricted to the forced password-change screen until a new password of at least 12 characters is set.
4. Create a program, review the attendee link, and download the generated PNG QR code. Anyone with a published link can view its public details; unpublish by saving with **Publish for attendees** unchecked.

The service role is used only in server handlers/pages, and the table denies direct `anon`/`authenticated` access. Public reads use an explicit attendee-field allowlist and require `published = true`. Keep attendee identities, internal notes, and other sensitive data out of program content.

## Provisioning an initial event admin

Create the Auth user first in Supabase Dashboard → Authentication → Users → Add user (use a unique temporary password and enable email confirmation as appropriate). Then run this SQL with that account's exact email to grant the program-admin role and force a password update on first sign-in:

```sql
-- Replace the address with the Auth user's email. Confirm exactly one auth user matches.
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'admin@example.com'
on conflict (user_id) do update set role = excluded.role;

update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"force_password_change": true}'::jsonb
where email = 'admin@example.com';
```

The event-admin login is `/event-admin`. It requires the service-role key on the server; never paste that key or the temporary password into chat or source control.

## Notes

- Public slugs are randomly generated (144 bits of entropy); they are identifiers, not access controls for private material.
- Saved programs are persisted and can be reloaded from the admin program list for later editing. This first release does not include a delete action.
- Database migrations and hosting environment changes must be performed in the deployment project by an authorized maintainer; code changes alone do not enable production storage.
