-- Read-only audit of every subject, class and term from the imported scheme.
-- This does not modify data and does not scan curriculum_topics or lessons.

select
  class_level,
  term,
  subject_name,
  subject_slug,
  count(*) as topic_rows,
  min(sequence_no) as first_sequence,
  max(sequence_no) as last_sequence
from public.curriculum_scheme_weeks
where source_key = 'complete-scheme-of-work-jss-sss-2025-12-01'
group by class_level, term, subject_name, subject_slug
order by class_level, term, subject_name, subject_slug;
