# JSS/SSS Scheme of Work import

`learn_scheme_of_work.sql` creates the public `curriculum_scheme_weeks` table. The data is split into small SQL Editor-safe scripts under `learn_scheme_of_work_seed/`; there are 24 batches, each at most about 201 KB. The source JSON contains six classes (JSS 1–3 and SS 1–3), and each week's source columns and page reference are retained for traceability.

The source contains 4,730 extracted rows. The import contains 4,670 schedule rows after collapsing one duplicated SS1 Chemistry First Term appendix; the original 13-week term is retained. The import only deletes rows tagged with its own source key. It does not delete or modify `curriculum_topics`, teacher notes, quizzes, or other curriculum data. For JSS/SSS subject pages, the weekly scheme replaces the old topic list in the browser; primary and generic subject pages keep the existing curriculum.

## Apply in Supabase SQL Editor

The full data script is too large to run as one SQL Editor query. Run these files **one at a time**, in this order, against the production project:

1. `supabase/learn_scheme_of_work.sql` — create table, indexes, and read policy.
2. `supabase/learn_scheme_of_work_seed/000-clear-source.sql` — clear only this import's prior rows.
3. Run every numbered file from `001-of-024.sql` through `024-of-024.sql` in numeric order. Each file is a small, independent transaction.

If a batch fails or the import is interrupted, start again at step 2 and rerun all 24 batches. Do not rerun the clear step after the batches have completed, or it will remove the imported rows. The numbered batch files are safe to rerun individually when correcting a failed batch, provided you do not rerun the clear step.

Afterward, verify the import with:

```sql
select class_level, count(*) as schedule_rows
from public.curriculum_scheme_weeks
where source_key = 'complete-scheme-of-work-jss-sss-2025-12-01'
group by class_level
order by class_level;
```

Expected counts: JSS1 685, JSS2 685, JSS3 645, SS1 902, SS2 1,042, SS3 711 (4,670 total). The table is publicly readable and not client-writable. The application must be deployed with the corresponding page changes for the new scheme browser to appear.

## Regenerate from the JSON

The original attachment is intentionally not copied into the repository. To regenerate the schema and the SQL Editor batches from a reviewed replacement JSON file, run:

```sh
python3 scripts/generate-scheme-of-work-seed.py /path/to/Complete-Scheme-of-Work-JSS-SSS.json
```
