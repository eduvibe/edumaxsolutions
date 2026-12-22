#!/usr/bin/env python3
"""Generate an idempotent Supabase seed migration from the supplied scheme JSON.

Usage:
  python3 scripts/generate-scheme-of-work-seed.py /path/to/Complete-Scheme-of-Work-JSS-SSS.json
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

SOURCE_KEY = "complete-scheme-of-work-jss-sss-2025-12-01"
EXPECTED_LEVELS = {"JSS1", "JSS2", "JSS3", "SS1", "SS2", "SS3"}
TERM_ORDER = {"First Term": 1, "Second Term": 2, "Third Term": 3}


def slugify(value: str) -> str:
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    value = value.replace("&", " and ").lower()
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", value)).strip("-")


def first_text(week: dict, keys: list[str]) -> str:
    for key in keys:
        value = week.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
        if isinstance(value, list):
            values = [str(item).strip() for item in value if str(item).strip()]
            if values:
                return "\n".join(values)
    return ""


def make_row(level: dict, subject: dict, term: dict, week: dict, sequence: int) -> dict:
    class_level = str(subject.get("level") or level["level"]).upper().replace(" ", "")
    term_label = str(term.get("term") or "").strip()
    term_name = term_label if term_label in TERM_ORDER else "Term not specified"
    raw_week = week.get("week", "")
    raw_week_label = str(raw_week).strip() if raw_week is not None else ""
    try:
        week_number = int(raw_week_label) if re.fullmatch(r"\d+", raw_week_label) else None
    except ValueError:
        week_number = None

    return {
        "class_level": class_level,
        "level_name": str(level.get("name") or class_level),
        "school_section": "jss" if class_level.startswith("JSS") else "sss",
        "class_order": int(class_level[-1]),
        "term": term_name,
        "term_order": TERM_ORDER.get(term_name, 4),
        "subject_name": str(subject.get("subject") or "").strip(),
        "subject_slug": slugify(str(subject.get("subject") or "")),
        "sequence_no": sequence,
        "source_week_label": raw_week_label,
        "week_number": week_number,
        "topic": first_text(week, ["topic", "topics", "theme / topic", "thème / unité"]),
        "content": first_text(week, ["content", "content / subtopics", "breakdown", "breakdown (subtopics)", "breakdown / subtopics", "content breakdown", "content_items"]),
        "source_page": week.get("page") if isinstance(week.get("page"), int) else None,
        "subject_header_page": subject.get("header_page") if isinstance(subject.get("header_page"), int) else None,
        "term_start_page": term.get("start_page") if isinstance(term.get("start_page"), int) else None,
        # Keep every extracted table cell and subject-specific column verbatim for UI rendering/audit.
        "details": week,
    }


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python3 scripts/generate-scheme-of-work-seed.py INPUT.json")

    source_path = Path(sys.argv[1])
    document = json.loads(source_path.read_text(encoding="utf-8"))
    level_map = {str(level.get("level", "")).upper(): level for level in document.get("levels", [])}
    if set(level_map) != EXPECTED_LEVELS:
        raise SystemExit(f"Expected exactly {sorted(EXPECTED_LEVELS)}, found {sorted(level_map)}")

    rows: list[dict] = []
    duplicate_terms_skipped = 0
    for class_level in sorted(EXPECTED_LEVELS, key=lambda value: (value[:2], int(value[-1]))):
        level = level_map[class_level]
        for subject in level.get("subjects", []):
            subject_name = str(subject.get("subject") or "").strip()
            if not subject_name or not slugify(subject_name):
                raise SystemExit(f"Subject with empty name in {class_level}")

            # The extraction includes an appended 60-row SS1 Chemistry lesson-notes
            # section under a second First Term header. Keep the original schedule term.
            seen_terms: set[str] = set()
            for term in sorted(subject.get("terms", []), key=lambda item: int(item.get("start_page") or 0)):
                term_label = str(term.get("term") or "").strip()
                canonical_term = term_label if term_label in TERM_ORDER else "Term not specified"
                if canonical_term in seen_terms:
                    duplicate_terms_skipped += 1
                    continue
                seen_terms.add(canonical_term)
                for sequence, week in enumerate(term.get("weeks", []), start=1):
                    rows.append(make_row(level, subject, term, week, sequence))

    if len(rows) != 4670 or duplicate_terms_skipped != 1:
        raise SystemExit(f"Unexpected import contents: {len(rows)} rows, {duplicate_terms_skipped} duplicate term sections skipped")
    seed_json = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
    if "$scheme_rows$" in seed_json:
        raise SystemExit("Input contains the SQL dollar-quote delimiter; choose a different delimiter before generating.")

    sql = f"""-- Generated from {document.get('meta', {}).get('source_file', source_path.name)}.
-- Source PDF modified: {document.get('meta', {}).get('pdf_modified', 'unknown')}.
-- Re-run scripts/generate-scheme-of-work-seed.py to regenerate this data block.
-- Duplicate source term sections are collapsed by keeping the earliest start page.
-- This is a dedicated scheme table; it does not delete teacher notes or other curriculum records.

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
  details jsonb not null default '{{}}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_key, class_level, term, subject_slug, sequence_no)
);

create index if not exists curriculum_scheme_weeks_class_term_subject_idx
  on public.curriculum_scheme_weeks (class_level, term, subject_name, sequence_no);

alter table public.curriculum_scheme_weeks enable row level security;
drop policy if exists curriculum_scheme_weeks_public_read on public.curriculum_scheme_weeks;
create policy curriculum_scheme_weeks_public_read
  on public.curriculum_scheme_weeks for select using (true);
grant select on public.curriculum_scheme_weeks to anon, authenticated;
grant all on public.curriculum_scheme_weeks to service_role;

-- Re-running the file replaces only this source's imported scheme records.
delete from public.curriculum_scheme_weeks where source_key = '{SOURCE_KEY}';

insert into public.curriculum_scheme_weeks (
  source_key, class_level, level_name, school_section, class_order, term, term_order,
  subject_name, subject_slug, sequence_no, source_week_label, week_number, topic, content,
  source_page, subject_header_page, term_start_page, details
)
select
  '{SOURCE_KEY}', seed.class_level, seed.level_name, seed.school_section, seed.class_order,
  seed.term, seed.term_order, seed.subject_name, seed.subject_slug, seed.sequence_no,
  seed.source_week_label, seed.week_number, seed.topic, seed.content,
  seed.source_page, seed.subject_header_page, seed.term_start_page, seed.details
from jsonb_to_recordset($scheme_rows${seed_json}$scheme_rows$::jsonb) as seed(
  class_level text, level_name text, school_section text, class_order integer,
  term text, term_order integer, subject_name text, subject_slug text, sequence_no integer,
  source_week_label text, week_number integer, topic text, content text,
  source_page integer, subject_header_page integer, term_start_page integer, details jsonb
)
on conflict (source_key, class_level, term, subject_slug, sequence_no) do update set
  level_name = excluded.level_name,
  school_section = excluded.school_section,
  class_order = excluded.class_order,
  term_order = excluded.term_order,
  subject_name = excluded.subject_name,
  source_week_label = excluded.source_week_label,
  week_number = excluded.week_number,
  topic = excluded.topic,
  content = excluded.content,
  source_page = excluded.source_page,
  subject_header_page = excluded.subject_header_page,
  term_start_page = excluded.term_start_page,
  details = excluded.details,
  updated_at = now();

commit;
"""
    output = Path("supabase/learn_scheme_of_work.sql")
    output.write_text(sql, encoding="utf-8")
    print(f"Wrote {len(rows)} schedule rows from {len(EXPECTED_LEVELS)} classes to {output} ({output.stat().st_size:,} bytes); skipped {duplicate_terms_skipped} duplicate term section.")


if __name__ == "__main__":
    main()
