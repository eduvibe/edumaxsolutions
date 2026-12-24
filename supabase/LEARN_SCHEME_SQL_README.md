# EduMax scheme SQL

## This incident

The 24 seed batches include the requested SSS 1, First Term Catering Craft entries. In the repository seed, that source subject is stored as `CATERING AND CRAFT PRACTICE` / `catering-and-craft-practice`; the live subject URL in the supplied screenshot uses `catering-craft`. This is a subject-slug/catalog mismatch, not proof that the seed rows are absent. The application code now normalizes those equivalent source names/slugs and presents consistent title case.

## One-time SQL file

Apply `learn_scheme_subjects_view.sql` once in the Supabase SQL Editor after the scheme table and seed batches already exist. It creates compact read-only views used by the subject selector and subject-count summary, adds the supporting index, and prints a verification result for Catering Craft. The subject page no longer requests every topic list one subject at a time.

Do not rerun the 24 batches, and do not run `000-clear-source.sql` for this fix. Those batches were the data import; the new view is only a small query optimization.

The repository seed and the Supabase screenshot both show 13 `SS1` / `First Term` rows for `catering-and-craft-practice` (39 across SS1 First, Second and Third Terms). `SS3` / `First Term` has 13 rows. The final verification in the view script is intentionally filtered to the two Catering source slugs; it is not a full import report.
