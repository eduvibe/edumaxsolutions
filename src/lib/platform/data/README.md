# Nigerian curriculum outcomes — batch 1

`nerdc-topic-outcomes.json` contains learner-facing topic outcomes and lesson objectives for the reviewed 2025 NERDC curriculum CSV batch: 156 topics and 417 lesson outlines across Basic Digital Literacy, Biology, Christian Religious Studies, Digital Technologies, English Language, and Social and Citizenship Studies (Primary 4, JSS 1, and SSS 1).

The outcome and objective wording is EduMax-authored from the supplied topic/subtopic outlines; it is not copied from Oak National Academy. Nigerian classroom, home, community, safety, and citizenship contexts are used where they fit the subject. These strings are a fallback only: existing live topic metadata and lesson objectives in Supabase remain authoritative when present. Additional curriculum note, activity, and video content can be added in later batches.

To regenerate after reviewing a new CSV:

```sh
python3 scripts/generate-nerdc-topic-outcomes.py /path/to/reviewed-nerdc-curriculum.csv
```
