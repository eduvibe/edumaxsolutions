-- Add the EduMax editor role to an existing Learn deployment.
-- Run after roles_admin.sql. This migration is safe to run more than once.
alter table public.user_roles drop constraint if exists user_roles_role_check;
alter table public.user_roles
  add constraint user_roles_role_check check (role in ('student', 'teacher', 'editor', 'admin'));

-- Editors share the Learn content-authoring RLS policies with teachers and admins.
create or replace function public.is_teacher()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce((select role in ('teacher','editor','admin') from public.user_roles where user_id = auth.uid()), false)
$$;
