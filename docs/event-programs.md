# Event programs and QR links

The program feature uses one reusable attendee-facing page at `/programs/[slug]`; each program is a database row, not a separately generated HTML file. Only published event schedule fields are rendered publicly. Drafts remain inaccessible to attendees, and the public route is `noindex`.

## Deployment setup

1. In the dedicated Event Programs storage project, apply `supabase/programs.sql`. It creates only the `event_programs` table; it does not create Auth users or roles.
2. Set `PROGRAMS_SUPABASE_URL` (Config) and `PROGRAMS_SUPABASE_SECRET_KEY` (Secret/server-only) from that storage project. Keep the existing site-wide `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` pointed at the site's existing Supabase Auth project. Do not replace them.
3. In the site's existing Auth project, apply `supabase/roles_admin.sql` if `public.user_roles` does not exist, then ensure the account has `user_roles.role = 'admin'` (and `app_metadata.force_password_change = true` if it needs a forced password change). The account and role must not be created in the separate storage project.
4. Redeploy. The separate dashboard and sign-in are at `/event-admin`. It signs in using the site's shared Supabase Auth; only program data is stored in the dedicated database.
4. Create a program, review the attendee link, and download the generated PNG QR code. Anyone with a published link can view its public details; unpublish by saving with **Publish for attendees** unchecked.

The service role is used only in server handlers/pages, and the table denies direct `anon`/`authenticated` access. Public reads use an explicit attendee-field allowlist and require `published = true`. Keep attendee identities, internal notes, and other sensitive data out of program content.

## Provisioning an initial event admin

Create the Auth user in the site's existing Supabase Auth project first (or use the existing account). Then run this SQL in that same Auth project's SQL Editor with the account's exact email to grant the program-admin role and force a password update on first sign-in. This is separate from the Event Programs storage project's `programs.sql` migration.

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
