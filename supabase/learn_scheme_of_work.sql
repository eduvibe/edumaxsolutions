-- Generated from Complete-Scheme-of-Work-JSS n SSS New.pdf (source PDF modified: 2025-12-01).
-- Schema/setup only. Load the data using supabase/learn_scheme_of_work_seed/ in order.
begin;

create table if not exists public.curriculum_scheme_weeks (
  id uuid primary key default gen_random_uuid(),
  source_key text not null,
  class_level text not null check (class_level in ('JSS1','JSS2','JSS3','SS1','SS2','SS3')),
  level_name text not null,
  school_section text not null check (school_section in ('jss','sss')),
  class_order smallint not null check (class_order between 1 and 3),
  term text not null check (term in ('First Term','Second Term','Third Term','Term not specified')),
  term_order smallint not null check (term_order between 1 and 4),
  subject_name text not null,
  subject_slug text not null,
  sequence_no integer not null check (sequence_no > 0),
  source_week_label text not null default '',
  week_number integer null,
  topic text not null default '',
  content text not null default '',
  source_page integer null,
  subject_header_page integer null,
  term_start_page integer null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_key, class_level, term, subject_slug, sequence_no)
);

create index if not exists curriculum_scheme_weeks_class_term_subject_idx
  on public.curriculum_scheme_weeks (class_level, term, subject_name, sequence_no);

create index if not exists curriculum_scheme_weeks_scoped_page_idx
  on public.curriculum_scheme_weeks (class_level, term, subject_slug, sequence_no);

alter table public.curriculum_scheme_weeks enable row level security;
drop policy if exists curriculum_scheme_weeks_public_read on public.curriculum_scheme_weeks;
create policy curriculum_scheme_weeks_public_read
  on public.curriculum_scheme_weeks for select using (true);
grant select on public.curriculum_scheme_weeks to anon, authenticated;
grant all on public.curriculum_scheme_weeks to service_role;

commit;
