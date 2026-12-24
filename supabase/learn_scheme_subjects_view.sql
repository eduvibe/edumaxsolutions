-- EduMax Learn: compact subject catalog for the imported scheme of work.
-- Apply once, after supabase/learn_scheme_of_work.sql and all 24 seed batches.
-- This exposes one record per source subject instead of transferring hundreds of
-- repeated weekly rows to build the subject dropdown.

begin;

create index if not exists curriculum_scheme_subject_catalog_idx
  on public.curriculum_scheme_weeks (school_section, term, subject_slug, subject_name);

create or replace view public.curriculum_scheme_subjects
with (security_invoker = true)
as
select
  school_section,
  term,
  subject_slug,
  min(subject_name) as subject_name
from public.curriculum_scheme_weeks
group by school_section, term, subject_slug;

grant select on public.curriculum_scheme_subjects to anon, authenticated, service_role;

-- Pre-aggregate topic/lesson totals so the subject catalog does one tiny read
-- instead of issuing one topics query for every subject.
create or replace view public.curriculum_subject_topic_stats
with (security_invoker = true)
as
select
  subjects.slug as subject_slug,
  topics.school_section,
  topics.year_group,
  count(topics.id)::integer as topic_count,
  coalesce(sum(topics.lesson_count), 0)::integer as lesson_count
from public.curriculum_subjects as subjects
join public.curriculum_topics as topics on topics.subject_id = subjects.id
where topics.school_section in ('primary', 'jss', 'sss')
group by subjects.slug, topics.school_section, topics.year_group;

grant select on public.curriculum_subject_topic_stats to anon, authenticated, service_role;

commit;

-- Focused verification only: the source has 13 SS1 First Term rows for this slug.
-- Use supabase/learn_scheme_import_audit.sql to summarize every imported subject.
select
  class_level,
  term,
  min(subject_name) as source_subject_name,
  subject_slug,
  count(*) as topic_rows
from public.curriculum_scheme_weeks
where subject_slug in ('catering-and-craft', 'catering-and-craft-practice')
group by class_level, term, subject_slug
order by class_level, term, subject_slug;
