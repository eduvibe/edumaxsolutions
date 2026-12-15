-- Public event programs. Apply this migration in the Supabase SQL editor before using the feature.
create table if not exists public.event_programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  event_date text not null default '',
  venue text not null default '',
  description text not null default '',
  agenda jsonb not null default '[]'::jsonb,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.event_programs enable row level security;
-- No direct anon/authenticated table access. Public reads go through a server route
-- that selects only the attendee-facing fields and filters to published programs.
revoke all on public.event_programs from anon, authenticated;
grant select, insert, update, delete on public.event_programs to service_role;
create index if not exists event_programs_published_slug_idx
  on public.event_programs (slug) where published = true;
