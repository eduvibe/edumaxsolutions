# EduMax scheme SQL — current issue

## No SQL is required to diagnose or fix the current subject-page query issue

The app now builds its class-and-term subject picker directly from `curriculum_scheme_weeks` using bounded pagination. It no longer depends on the optional `curriculum_scheme_subjects` compact view, so applying `learn_scheme_subjects_view.sql` is not required for the picker fix.

`learn_scheme_subjects_view.sql` is an optional view/index optimization for existing reporting and primary-subject statistics. It does not import scheme rows, repair subject aliases, or create missing class/term content. It contains no result-count query now.

`learn_scheme_import_audit.sql` is a separate read-only audit. If you already ran an audit and supplied its JSON output, there is no need to rerun it for this issue.

**Do not rerun the 24 seed files, and do not run `000-clear-source.sql`.**

## What the available source says

- The provided scheme JSON and seed rows include 13 SSS 1 / First Term Agriculture entries under `agricultural-science`; the app's subject URL uses `agriculture`. The code maps those slugs together.
- The provided scheme JSON records no SS1 weeks for Computer Hardware and GSM Repairs. Its JSS1 and SS2/SS3 entries are separate class levels, so they do not populate SS1.
- The scheme JSON currently available in the upload workspace has no Arabic scheme section. A separate JAMB question-bank manifest includes Arabic, but that is not a scheme-of-work source. Do not conflate those two datasets.
