-- Apply before deploying the updated Learn contribution form.
begin;
alter table public.learn_content_submissions
  add column if not exists resource_type text not null default 'lesson_note',
  add column if not exists subtopic text;
alter table public.learn_content_submissions
  drop constraint if exists learn_content_submissions_resource_type_check;
alter table public.learn_content_submissions
  add constraint learn_content_submissions_resource_type_check
  check (resource_type in ('lesson_note', 'worksheet', 'quiz'));
commit;
