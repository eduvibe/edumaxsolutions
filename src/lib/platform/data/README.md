# Nigerian curriculum outcomes — batch 1

`nerdc-topic-outcomes.json` contains learner-facing topic outcomes and lesson objectives for the reviewed 2025 NERDC curriculum CSV batch: 156 topics and 417 lesson outlines across Basic Digital Literacy, Biology, Christian Religious Studies, Digital Technologies, English Language, and Social and Citizenship Studies (Primary 4, JSS 1, and SSS 1).

The outcome and objective wording is EduMax-authored from the supplied topic/subtopic outlines; it is not copied from Oak National Academy. Nigerian classroom, home, community, safety, and citizenship contexts are used where they fit the subject. These strings are a fallback only: existing live topic metadata and lesson objectives in Supabase remain authoritative when present. Additional curriculum note, activity, and video content can be added in later batches.

## Batch 2 — JSS1 First Term scheme of work

`jss1-first-term-scheme-outcomes.json` adds learner-voiced, first-person outcomes for 249 subtopics across 145 instructional weekly topics and 18 JSS1 First Term subjects. Each outcome is tied to its specific scheme subtopic and begins with “I can”. Administrative weeks (tests, breaks, revision, examinations and closing) are intentionally not presented as instructional lessons. Digital Technologies also has its separately authored interactive lesson sequence; this batch does not replace that richer experience.

Regenerate it from the checked-in scheme seed batches with:

```sh
python3 scripts/generate-jss1-scheme-outcomes.py
```

## Batch 3 — JSS1 Second Term scheme of work

`jss1-second-term-scheme-outcomes.json` adds 259 first-person subtopic outcomes for 144 instructional topics across the same 18 subjects. Administrative weeks are excluded, and content rows that continue a previous week's blank topic are attached to that parent lesson rather than displayed as an empty week. Outcomes use the selected subtopic and specific curriculum skill, not a repeated “By the end of the lesson” template.

Regenerate this term's batch with:

```sh
python3 scripts/generate-jss1-scheme-outcomes.py "Second Term"
```

To regenerate after reviewing a new CSV:

```sh
python3 scripts/generate-nerdc-topic-outcomes.py /path/to/reviewed-nerdc-curriculum.csv
```
