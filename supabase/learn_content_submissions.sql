create table if not exists public.learn_content_submissions (
  id uuid primary key default gen_random_uuid(),
  contributor_name text not null,
  email text not null,
  school_name text null,
  school_level text not null,
  subject text not null,
  topic text not null,
  learning_objectives text not null,
  lesson_notes text not null,
  classroom_activities text null,
  assessment_questions text null,
  answer_key text null,
  source_references text null,
  credit_name text null,
  credit_permission boolean not null default false,
  rights_confirmed boolean not null default false,
  status text not null default 'pending',
  reviewer_notes text null,
  reviewed_by uuid null references auth.users(id) on delete set null,
  reviewed_at timestamptz null,
  created_at timestamptz not null default now(),
  constraint learn_content_submissions_level_check
    check (school_level in ('Primary 1','Primary 2','Primary 3','Primary 4','Primary 5','Primary 6','JSS 1','JSS 2','JSS 3','SSS 1','SSS 2','SSS 3')),
  constraint learn_content_submissions_status_check
    check (status in ('pending','reviewing','accepted','declined'))
);

create index if not exists learn_content_submissions_status_created_idx
  on public.learn_content_submissions(status, created_at desc);

alter table public.learn_content_submissions enable row level security;

revoke all on public.learn_content_submissions from anon;
revoke all on public.learn_content_submissions from authenticated;
grant all on public.learn_content_submissions to service_role;
grant select, update, delete on public.learn_content_submissions to authenticated;

drop policy if exists learn_content_submissions_admin_read on public.learn_content_submissions;
drop policy if exists learn_content_submissions_admin_update on public.learn_content_submissions;
drop policy if exists learn_content_submissions_admin_delete on public.learn_content_submissions;

create policy learn_content_submissions_admin_read
on public.learn_content_submissions
for select
to authenticated
using (public.is_admin());

create policy learn_content_submissions_admin_update
on public.learn_content_submissions
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy learn_content_submissions_admin_delete
on public.learn_content_submissions
for delete
to authenticated
using (public.is_admin());
