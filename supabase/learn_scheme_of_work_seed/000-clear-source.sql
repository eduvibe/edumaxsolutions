-- Run once before loading all numbered seed batches.
begin;
delete from public.curriculum_scheme_weeks where source_key = 'complete-scheme-of-work-jss-sss-2025-12-01';
commit;
