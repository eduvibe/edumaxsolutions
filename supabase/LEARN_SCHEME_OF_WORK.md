# JSS/SSS Scheme of Work import

`learn_scheme_of_work.sql` creates and populates the public `curriculum_scheme_weeks` table from the supplied **Complete Scheme of Work — JSS & SSS** JSON. It imports all six classes (JSS 1–3 and SS 1–3), keeps each week's source columns/cells in `details`, and records the source page for traceability.

The source contains 4,730 extracted rows. The seed imports 4,670 rows after collapsing one duplicated SS1 Chemistry First Term appendix (the original 13-week term is retained). Re-running the SQL transaction replaces only rows tagged with its source key; it does not delete or modify `curriculum_topics`, teacher notes, quizzes, or other curriculum data. For JSS/SSS subject pages, the weekly scheme replaces the old topic list in the browser; primary and generic subject pages continue to use the existing curriculum.

## Apply to Supabase

Run the complete `supabase/learn_scheme_of_work.sql` file in the Supabase SQL Editor for the production project. The UI reads from this table, so deploy the application after applying the SQL. The table is publicly readable and is not client-writable.

## Regenerate from the JSON

The original attachment is intentionally not copied into the repository. To regenerate the SQL seed from a reviewed replacement JSON file, run:

```sh
python3 scripts/generate-scheme-of-work-seed.py /path/to/Complete-Scheme-of-Work-JSS-SSS.json
```
