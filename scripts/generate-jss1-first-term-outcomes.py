#!/usr/bin/env python3
"""Generate learner-voiced subtopic outcomes for JSS1 First Term scheme topics."""
import json
import re
from pathlib import Path

SEED_DIR = Path("supabase/learn_scheme_of_work_seed")
TARGET = Path("src/lib/platform/data/jss1-first-term-scheme-outcomes.json")
SCOPE = {"class_level": "JSS1", "term": "First Term"}
ADMIN = re.compile(r"\b(mid[ -]?term|break|revision|examinations?|exams?|closing|vacation)\b", re.I)


def clean(value: str) -> str:
    return re.sub(r"\s+", " ", value.replace("\u00a0", " ")).strip().strip(".; ")


def inline(value: str) -> str:
    value = clean(value)
    first, *rest = value.split(" ", 1)
    preserve = {"God", "Jesus", "Qur’an", "Quran", "Nigeria", "Nigerian", "French", "ICT", "PV", "GSM"}
    if first not in preserve and not (first.isupper() and any(char.isalpha() for char in first)):
        first = first[:1].lower() + first[1:]
    return " ".join([first, *rest])


def outcome(subject_slug: str, focus: str) -> str:
    """Write a learner-facing, first-person outcome for one scheme subtopic."""
    focus = inline(focus)
    for phrase in ("meaning of ", "importance of ", "qualities of ", "functions of ", "types of ", "causes of ", "effects of ", "features of "):
        if focus.lower().startswith(phrase):
            focus = f"the {focus}"
            break
    subject = subject_slug.lower()
    if subject == "mathematics":
        body = f"solve a problem involving {focus} and show the method I used"
    elif subject == "english-studies":
        body = f"explain {focus} and apply it accurately in a short spoken or written example"
    elif subject == "french":
        body = f"use {focus} in a short French exchange and pronounce the key words clearly"
    elif subject == "physical-and-health-education":
        body = f"describe {focus} and demonstrate a related movement or exercise safely"
    elif subject == "christian-religious-studies-crs":
        body = f"explain {focus} with reference to the relevant biblical account and say how its teaching can guide my conduct"
    elif subject == "islamic-religious-studies-irs":
        body = f"describe or practise {focus} accurately and explain its importance in Islamic learning and daily conduct"
    elif subject == "social-and-citizenship-studies":
        body = f"explain {focus} and identify one responsible action I can take in my Nigerian school, home or community"
    elif subject == "nigerian-history":
        body = f"describe {focus} and support my explanation with an example or source from Nigerian history"
    elif subject == "intermediate-science":
        body = f"explain {focus} and support my explanation with a simple observation, diagram or Nigerian environmental example"
    elif subject == "cultural-and-creative-arts":
        body = f"describe {focus} and apply the idea in a simple creative task using available materials"
    elif subject == "business-studies":
        body = f"explain {focus} and apply it to a practical school-office or small-business example"
    elif subject in {
        "beauty-and-cosmetology", "computer-hardware-and-gsm-repairs",
        "fashion-design-and-garment-making", "horticulture-and-crop-production",
        "livestock-farming", "solar-photovoltaic-pv-installation-and-maintenance",
    }:
        body = f"identify the key ideas in {focus} and carry out a related practical task while observing safety procedures"
    else:
        body = f"explain {focus} and give a relevant example from my school or community"
    return f"I can {body}."


entries = {}
for path in sorted(SEED_DIR.glob("[0-9][0-9][0-9]-of-024.sql")):
    text = path.read_text(encoding="utf-8")
    match = re.search(r"\$scheme_rows\$(.*?)\$scheme_rows\$", text, re.S)
    if not match:
        continue
    for row in json.loads(match.group(1)):
        if row.get("class_level") != SCOPE["class_level"] or row.get("term") != SCOPE["term"]:
            continue
        topic = clean(row.get("topic", ""))
        if not topic or topic in {"–", "-", "—"} or ADMIN.search(topic):
            continue
        details = row.get("details") or {}
        raw_focus = details.get("content_items") or []
        if not raw_focus:
            raw_focus = [row.get("content", "")]
        focuses = []
        for item in raw_focus:
            text_item = clean(str(item))
            if text_item and text_item not in {"–", "-", "—"} and text_item not in focuses:
                focuses.append(text_item)
        if not focuses:
            focuses = [topic]
        key = f"{row['class_level']}|{row['term']}|{row['subject_slug']}|{row['sequence_no']}"
        entries[key] = {
            "classLevel": row["class_level"],
            "term": row["term"],
            "subjectSlug": row["subject_slug"],
            "subjectName": row["subject_name"],
            "sequenceNumber": row["sequence_no"],
            "topic": topic,
            "subtopicOutcomes": [
                {"subtopic": focus, "outcome": outcome(row["subject_slug"], focus)}
                for focus in focuses
            ],
            "sourcePage": row.get("source_page"),
        }

TARGET.parent.mkdir(parents=True, exist_ok=True)
TARGET.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {len(entries)} topic outcomes and {sum(len(x['subtopicOutcomes']) for x in entries.values())} subtopic outcomes to {TARGET}")
