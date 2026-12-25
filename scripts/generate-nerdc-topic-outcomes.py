#!/usr/bin/env python3
"""Build the learner-facing objective fallback batch from the reviewed NERDC CSV."""
import csv
import json
import re
import sys
from pathlib import Path

if len(sys.argv) != 2:
    raise SystemExit("Usage: python3 scripts/generate-nerdc-topic-outcomes.py /path/to/reviewed-nerdc-curriculum.csv")
SOURCE = Path(sys.argv[1])
TARGET = Path("src/lib/platform/data/nerdc-topic-outcomes.json")


def sentence(value: str) -> str:
    value = re.sub(r"\s+", " ", value).strip().rstrip(".; ")
    return value + "." if value else ""


def outcome_for(row: dict[str, str]) -> str:
    topic = row["topic"].strip()
    subject = row["subject"].strip()
    source = re.sub(r"\s+", " ", row["learning_outcome"].strip()).rstrip(".; ")

    if subject == "English Language":
        return sentence(f"By the end of this topic, learners should be able to apply {topic} accurately in spoken or written English, using language suited to the audience and purpose")
    if subject == "Christian Religious Studies":
        return sentence(f"By the end of this topic, learners should be able to explain the biblical teaching or example in {topic} and relate it to a responsible choice in the family, school or community")
    if subject == "Social and Citizenship Studies":
        return sentence(f"By the end of this topic, learners should be able to explain the issues involved in {topic} and identify a responsible action that supports rights, safety and peaceful participation in a Nigerian community")
    if subject == "Basic Digital Literacy":
        return sentence(f"By the end of this topic, learners should be able to demonstrate a safe and useful application of {topic} in learning, communication or creating digital content")

    if source:
        fixes = {
            "Understand organisation of life": "explain how living things are organised, from cells to organisms",
            "Demonstrate understanding of biological concepts": "explain key biological concepts and apply them to familiar examples",
            "Demonstrate knowledge of relationships in an ecosystem and biodiversity": "explain interactions among organisms in an ecosystem and describe why biodiversity matters",
            "Promote correction of scientific misconceptions with scientific facts": "identify and correct common misconceptions about biology using reliable scientific evidence",
            "Recognise the critical roles of biological knowledge": "describe how biological knowledge supports decisions about health, agriculture and the environment",
            "Build autonomous robots": "design and build a simple robot that responds to its environment",
            "Explore artificial intelligence and image recognition": "explain how artificial intelligence can support image recognition and discuss responsible use",
        }
        source = fixes.get(source, source)
        source = source[0].lower() + source[1:]
        return sentence(f"By the end of this topic, learners should be able to {source}")

    return sentence(f"By the end of this topic, learners should be able to explain {topic} and apply its key ideas to a relevant Nigerian school, home or community situation")


def objective_for(subject: str, item: str) -> str:
    subject = subject.strip()
    title = re.sub(r"\s+", " ", item).strip()
    quoted_title = f"‘{title}’"
    if subject == "English Language":
        text = f"By the end of this lesson, learners should be able to apply the key features of {quoted_title} accurately in a short spoken or written task."
    elif subject == "Biology":
        text = f"By the end of this lesson, learners should be able to explain {quoted_title} using appropriate biological terms and support the explanation with a diagram, observation or relevant Nigerian example."
    elif subject == "Digital Technologies":
        text = f"By the end of this lesson, learners should be able to explain or demonstrate {quoted_title} in a practical digital task while observing safe and responsible-use practices."
    elif subject == "Basic Digital Literacy":
        text = f"By the end of this lesson, learners should be able to identify or use {quoted_title} during a practical digital task and state one safe-use practice."
    elif subject == "Christian Religious Studies":
        text = f"By the end of this lesson, learners should be able to explain {quoted_title} with reference to the relevant biblical teaching and state one way it can guide conduct in the family, school or community."
    elif subject == "Social and Citizenship Studies":
        text = f"By the end of this lesson, learners should be able to describe {quoted_title} and recommend a practical action that supports responsible citizenship in a Nigerian school, home or community."
    else:
        text = f"By the end of this lesson, learners should be able to explain {quoted_title} and give a relevant example from their learning or community."
    return sentence(text)


with SOURCE.open(encoding="utf-8-sig", newline="") as stream:
    rows = list(csv.DictReader(stream))

batch: dict[str, dict] = {}
for row in rows:
    slug = row["topic_slug"].strip()
    if not slug:
        continue
    outlines = [part.strip() for part in (row.get("subtopics") or "").split("|") if part.strip()]
    outlines += [part.strip() for part in (row.get("lessons") or "").split("|") if part.strip()]
    batch[slug] = {
        "subject": row["subject"].strip(),
        "section": row["section"].strip(),
        "yearGroup": row["year_group"].strip(),
        "outcome": outcome_for(row),
        "objectives": [objective_for(row["subject"], item) for item in outlines],
        "source": row.get("curriculum_source", "").strip(),
        "version": row.get("curriculum_version", "").strip(),
    }

TARGET.parent.mkdir(parents=True, exist_ok=True)
TARGET.write_text(json.dumps(batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {len(batch)} topic outcomes and {sum(len(row['objectives']) for row in batch.values())} lesson objectives to {TARGET}")
