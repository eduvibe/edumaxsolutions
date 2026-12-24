-- Optional EduMax Learn reporting/statistics views for the imported scheme.
-- The current subject browser reads curriculum_scheme_weeks directly and does
-- not require this file. This file does not import or count scheme rows.
-- Apply only when intentionally installing/updating these optional views.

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
  min(subject_name) as subject_name,
  class_level
from public.curriculum_scheme_weeks
group by school_section, term, subject_slug, class_level;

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
