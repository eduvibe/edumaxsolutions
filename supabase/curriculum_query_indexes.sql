-- Apply once in Supabase to support the scoped curriculum reads in store.ts.
-- Run after curriculum tables (including curriculum_scheme_weeks) exist.
-- This migration only adds lookup indexes; it does not import curriculum data.

create extension if not exists pg_trgm;

create index if not exists curriculum_topics_subject_section_year_idx
  on public.curriculum_topics (subject_id, school_section, year_group, year_order);

create index if not exists curriculum_topics_section_year_subject_idx
  on public.curriculum_topics (school_section, year_group, subject_id);

create index if not exists curriculum_lessons_topic_number_idx
  on public.curriculum_lessons (topic_id, lesson_number);

create index if not exists curriculum_topics_name_trgm_idx
  on public.curriculum_topics using gin (name gin_trgm_ops);

create index if not exists curriculum_topics_slug_trgm_idx
  on public.curriculum_topics using gin (slug gin_trgm_ops);

create index if not exists curriculum_scheme_weeks_scoped_page_idx
  on public.curriculum_scheme_weeks (class_level, term, subject_slug, sequence_no);
