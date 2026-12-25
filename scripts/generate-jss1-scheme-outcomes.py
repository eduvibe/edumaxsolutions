#!/usr/bin/env python3
"""Generate learner-voiced subtopic outcomes for a JSS1 scheme term."""
import json
import re
import sys
from pathlib import Path

SEED_DIR = Path("supabase/learn_scheme_of_work_seed")
TERM = sys.argv[1] if len(sys.argv) > 1 else "First Term"
TERM_SLUGS = {"First Term": "first-term", "Second Term": "second-term"}
if TERM not in TERM_SLUGS:
    raise SystemExit(f"Unsupported term {TERM!r}; choose First Term or Second Term.")
TARGET = Path(f"src/lib/platform/data/jss1-{TERM_SLUGS[TERM]}-scheme-outcomes.json")
SCOPE = {"class_level": "JSS1", "term": TERM}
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


def article_focus(focus: str) -> str:
    focus = clean(focus).lower()
    for prefix in ("meaning of ", "meaning and ", "importance of ", "importance and ", "qualities of ", "functions of ", "types of ", "causes of ", "effects of ", "features of "):
        if focus.startswith(prefix):
            return f"the {focus}"
    return focus


def first_term_outcome(subject_slug: str, focus: str) -> str:
    """Keep the already-reviewed First Term wording stable."""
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


def second_term_outcome(subject_slug: str, topic: str, focus: str) -> str:
    """Use the selected Second Term subtopic to write a concise, relevant outcome."""
    subject = subject_slug.lower()
    title = clean(topic)
    topic_lc = title.lower()
    focus_lc = clean(focus).lower()
    focus_phrase = article_focus(focus)

    if subject == "mathematics":
        if "addition" in topic_lc and "subtraction" in topic_lc and "fraction" in topic_lc:
            body = "add and subtract fractions with the same or different denominators and show my working"
        elif "multiplication" in topic_lc and "division" in topic_lc and "fraction" in topic_lc:
            body = "multiply and divide fractions to solve real-life problems and show my working"
        elif "estimation" in topic_lc or "approximation" in topic_lc:
            body = "round numbers to an appropriate degree of accuracy and use significant figures to estimate values"
        elif "base 2" in topic_lc and "addition" in topic_lc:
            body = "add binary numbers using the correct base-two rules"
        elif "base 2" in topic_lc and "subtraction" in topic_lc:
            body = "subtract binary numbers using the correct base-two rules"
        elif "base 2" in topic_lc and "multiplication" in topic_lc:
            body = "multiply binary numbers using the correct base-two rules"
        elif "algebraic processes" in topic_lc:
            body = "use symbols and coefficients to form and interpret algebraic expressions"
        elif "simplification" in topic_lc:
            body = "expand brackets, collect like terms and simplify algebraic expressions"
        else:
            body = f"use {focus_lc} to solve a problem about {topic_lc} and show my working"
    elif subject == "english-studies":
        if "adverbials" in focus_lc:
            body = "use adverbials of frequency and manner in my own sentences"
        elif "simple present" in focus_lc and "simple past" in focus_lc:
            body = "write sentences using both the simple present and simple past tenses"
        elif "present continuous" in focus_lc:
            body = "use the present continuous tense to describe actions happening now"
        elif "past continuous" in focus_lc:
            body = "use the past continuous tense to describe actions that were in progress"
        elif "simple future" in focus_lc or "future tense" in focus_lc:
            body = "use will and shall to talk about future actions in complete sentences"
        elif "simple present" in focus_lc:
            body = "use the simple present tense to write clear sentences about routines and facts"
        elif "simple past" in focus_lc:
            body = "use the simple past tense to write clear sentences about completed actions"
        else:
            body = f"use {focus_lc} accurately in my own spoken and written sentences"
    elif subject == "physical-and-health-education":
        if "benefits of recreation" in topic_lc:
            body = "identify physical, mental, emotional and social benefits of recreation and dance"
        elif "shot-put" in topic_lc and "execution" in topic_lc:
            body = "perform the glide or rotational shot-put technique and follow its performance rules safely"
        elif "shot-put" in topic_lc:
            body = "demonstrate the grip, stance, holding and release used in shot-put safely"
        elif "discus" in topic_lc and "execution" in topic_lc:
            body = "use correct body position, release and follow-through when throwing a discus safely"
        elif "discus" in topic_lc:
            body = "demonstrate how to hold, swing and throw a discus safely"
        elif "rules governing" in topic_lc:
            body = "apply the rules for shot-put and discus, including fouls and measuring throws"
        elif "safety measures" in topic_lc:
            body = "identify ways to prevent injuries and follow supervision and facility-safety rules during athletics"
        elif "football" in topic_lc:
            body = "demonstrate passing, dribbling and shooting, follow basic rules and cooperate safely as a team"
        else:
            body = f"demonstrate {focus_lc} safely during physical activity"
    elif subject == "christian-religious-studies-crs":
        if topic_lc.endswith("repentance i"):
            body = "explain repentance and describe King David’s repentance using 2 Samuel 12:7–13 and Psalm 51"
        elif topic_lc.endswith("repentance ii"):
            body = "describe how the people of Nineveh repented, using Jonah 3:1–10"
        elif topic_lc.endswith("repentance iii"):
            body = "explain John the Baptist’s call to repentance using Luke 3:1–14"
        elif topic_lc.endswith("repentance iv"):
            body = "describe how Jesus commended Zacchaeus and explain a consequence of refusing to repent, using the cited Bible accounts"
        elif topic_lc.endswith("obedience i"):
            body = "explain obedience and describe Abraham’s response to God’s call in Genesis 12:1–9"
        elif topic_lc.endswith("obedience ii"):
            body = "describe Abraham’s blessings and his willingness to sacrifice Isaac, using the cited Bible accounts"
        elif topic_lc.endswith("service i"):
            body = "explain service and describe examples from the lives of Joseph and Ruth using the cited Bible accounts"
        elif topic_lc.endswith("service ii"):
            body = "describe lessons from Joseph and Ruth and identify a challenge and responsibility of serving God"
        else:
            body = f"describe {focus_lc} and explain what it teaches me about Christian life"
    elif subject == "islamic-religious-studies-irs":
        if "introduction to hadith" in topic_lc:
            if "difference" in focus_lc:
                body = "explain the difference between Hadith and Sunnah"
            elif "preservation" in focus_lc:
                body = "explain why Hadith were preserved and why their preservation matters"
            else:
                body = "explain what Hadith means and why it is significant in Islam"
        elif "hadith no. 11" in topic_lc:
            if "text" in focus_lc or "translation" in focus_lc:
                body = "read and explain Hadith No. 11 in the supplied translation"
            else:
                body = "identify lessons about good manners and sincerity in Hadith No. 11"
        elif "hadith nos. 12" in topic_lc:
            if "explanation of purity" in focus_lc:
                body = "explain how Hadith Nos. 12–13 teach purity, faith and humility"
            else:
                body = "describe a moral lesson from Hadith Nos. 12–13 and relate it to daily conduct"
        elif "hadith nos. 14" in topic_lc:
            if "translation" in focus_lc:
                body = "explain Hadith Nos. 14–15 in translation and apply their teaching to daily life"
            else:
                body = "identify how Hadith Nos. 14–15 encourage discipline and honesty"
        elif "healthy social relationships" in topic_lc:
            if "meaning" in focus_lc or "importance" in focus_lc:
                body = "explain why healthy social relationships matter in Islam"
            else:
                body = "apply Islamic teachings on kindness, cooperation and unity in a social situation"
        elif "corruption" in topic_lc:
            if "islamic stance" in focus_lc:
                body = "explain Islam’s position on corruption"
            elif "honesty" in focus_lc or "accountability" in focus_lc:
                body = "explain how honesty and accountability can help prevent corruption"
            else:
                body = "define corruption and identify its forms and dangers"
        elif "spirituality" in topic_lc:
            if "purpose" in focus_lc:
                body = "explain the purpose of human creation in Islam"
            elif "spiritual growth" in focus_lc:
                body = "describe how worship supports spiritual growth in Islam"
            else:
                body = "explain a person’s duties on earth according to Islamic teaching"
        elif "islamic ethics" in topic_lc:
            body = "apply honesty, justice and compassion to familiar situations"
        else:
            body = f"explain {focus_phrase} and relate it to Islamic teaching and daily conduct"
    elif subject == "nigerian-history":
        if "islam in nigeria" in topic_lc:
            body = "describe how Islam came to Nigeria and spread across the country and explain one impact it had on society"
        elif "christianity in nigeria" in topic_lc:
            body = "describe how Christianity came to Nigeria and spread across the country and explain one impact it had on society"
        elif "european contact" in topic_lc:
            body = "describe the arrival of Portuguese visitors, missionaries and traders and explain one effect of their contact with Nigeria"
        elif "trans-atlantic slave trade" in topic_lc:
            body = "explain causes of the trans-Atlantic slave trade and describe its effects on Nigeria"
        elif "abolition" in topic_lc:
            body = "explain the humanitarian movement against slave trading and describe British involvement in abolition"
        elif "legitimate trade" in topic_lc:
            body = "describe the palm-oil trade and explain one economic effect it had on Nigeria"
        elif "british conquest" in topic_lc:
            body = "describe methods used in the British conquest of Nigerian territories and give an example of local resistance"
        elif "amalgamation" in topic_lc:
            body = "explain reasons for the 1914 amalgamation and describe one impact on Nigeria"
        else:
            body = f"describe {focus_lc} and explain its significance in Nigerian history"
    elif subject == "social-and-citizenship-studies":
        if "environment" in topic_lc:
            body = f"explain {focus_phrase} and name one practical action I can take to care for the environment"
        elif "climate change" in topic_lc:
            body = f"explain {focus_phrase} and identify one action I can take to respond to climate change"
        elif "disaster forecasting" in topic_lc:
            body = f"explain {focus_phrase} and describe how warnings help my community prepare for danger"
        elif "disaster risk reduction" in topic_lc:
            body = f"explain {focus_phrase} and describe how I can reduce risk and protect people in my community"
        elif "epidemic" in topic_lc:
            body = f"explain {focus_phrase} and name a safe action I can take to limit the spread of illness"
        elif "safety" in topic_lc:
            body = f"explain {focus_phrase} and identify one safe action I can take in my community"
        elif "harmful traditional" in topic_lc:
            body = f"explain {focus_phrase} and describe how to seek help and protect people’s rights"
        else:
            body = f"explain {focus_phrase} and give an example of how it affects my community"
    elif subject == "cultural-and-creative-arts":
        if "collage" in topic_lc:
            if "meaning" in focus_lc or "materials" in focus_lc:
                body = "explain what a collage is and choose suitable tools and materials for making one"
            else:
                body = "make a simple collage and explain one way it can be used"
        elif "mosaic" in topic_lc:
            body = "choose suitable materials and make a simple mosaic using a planned arrangement"
        elif "papier" in topic_lc:
            body = "prepare papier-mâché materials and model a simple form while observing safety measures"
        elif "bead work" in topic_lc:
            if "meaning" in focus_lc or "production" in focus_lc:
                body = "describe bead work and make a simple bead item for jewellery"
            else:
                body = "identify ways beads can be used as creative objects"
        else:
            body = f"use suitable materials to create a simple artwork related to {topic_lc}"
    elif subject == "french":
        if "propriétés des objets" in topic_lc:
            body = "describe an object’s size, colour, shape and texture in French"
        elif "demander quelque chose" in topic_lc:
            body = "make a polite request and ask to see someone using appropriate French expressions"
        elif "professions" in topic_lc:
            body = "name common professions and describe what people do in French"
        elif "donner l’heure" in topic_lc:
            body = "ask and tell the time in French and connect times to daily activities"
        elif "certaines heures" in topic_lc:
            body = "describe daily routines and schedules at different times of day in French"
        elif "dates" in topic_lc:
            body = "name days and months and give a date in French"
        elif "situer un événement" in topic_lc:
            body = "sequence events using avant, après and pendant in French"
        elif "tous les jours" in topic_lc or "toutes les semaines" in topic_lc:
            body = "talk about weekly routines in French"
        else:
            body = f"use {focus_lc} in a short French exchange"
    elif subject == "intermediate-science":
        if topic_lc.startswith("living matter"):
            if "examples of plants" in focus_lc:
                body = "give examples of living things, including plants and animals"
            elif "growth" in focus_lc:
                body = "describe growth, respiration and reproduction as characteristics of living things"
            elif "differences" in focus_lc:
                body = "distinguish living matter from non-living matter using observable characteristics"
            else:
                body = "explain the characteristics of living things"
        elif "non-living matter" in topic_lc:
            if "physical and chemical" in focus_lc:
                body = "describe physical and chemical properties of non-living matter"
            elif "importance" in focus_lc:
                body = "give examples of how non-living matter supports life and the environment"
            elif "relationship" in focus_lc:
                body = "explain one way living and non-living matter depend on each other"
            else:
                body = "define non-living matter and identify familiar examples"
        elif "matter" in topic_lc and "review" not in topic_lc:
            if "states of matter" in focus_lc:
                body = "identify solids, liquids and gases as states of matter"
            elif "properties" in focus_lc:
                body = "describe properties that distinguish solids, liquids and gases"
            elif "changes in states" in focus_lc:
                body = "describe melting, freezing, evaporation and condensation as changes of state"
            else:
                body = "explain what matter is and identify examples in my surroundings"
        elif topic_lc == "energy":
            if "forms of energy" in focus_lc:
                body = "identify forms of energy and give a familiar example of each"
            elif "transformations" in focus_lc:
                body = "describe how energy can change from one form to another"
            elif "sources and uses" in focus_lc:
                body = "identify sources of energy and explain how people use them"
            else:
                body = "explain why energy is important in everyday life"
        elif "renewable energy" in topic_lc and "non-renewable" not in topic_lc:
            if "importance" in focus_lc or "advantages" in focus_lc:
                body = "explain benefits of using renewable energy"
            elif "local sources" in focus_lc:
                body = "identify local renewable energy sources and describe a simple demonstration"
            elif "limitations" in focus_lc:
                body = "describe limitations that can affect the use of renewable energy sources"
            else:
                body = "define renewable energy and identify examples such as sunlight, wind, water and biomass"
        elif "non-renewable energy" in topic_lc:
            if "uses" in focus_lc:
                body = "give examples of how people use non-renewable energy"
            elif "effects" in focus_lc:
                body = "describe environmental effects of using non-renewable energy"
            elif "conservation" in focus_lc:
                body = "identify ways to conserve energy and reduce unnecessary fuel use"
            else:
                body = "define non-renewable energy and identify examples such as coal, petroleum and natural gas"
        elif "conversion and conservation" in topic_lc:
            if "law of conservation" in focus_lc:
                body = "state the law of conservation of energy in my own words"
            elif "energy-saving habits" in focus_lc:
                body = "identify habits that help save energy at home or school"
            elif "experiment" in focus_lc:
                body = "describe an experiment that demonstrates a change in energy form"
            else:
                body = "describe an example of energy changing from one form to another"
        elif "review" in topic_lc:
            if "renewable" in focus_lc:
                body = "compare renewable and non-renewable energy sources"
            elif "revision exercises" in focus_lc:
                body = "use practical exercises to review matter and energy concepts"
            else:
                body = "summarize the differences among matter, living matter and non-living matter"
        else:
            body = f"explain {focus_phrase} and give a familiar example"
    elif subject == "digital-technologies":
        if "powerpoint" in topic_lc and ("meaning" in focus_lc or "uses" in focus_lc):
            body = "explain what presentation software is used for and give a familiar example"
        elif "powerpoint" in topic_lc and "creating" in focus_lc:
            body = "create and save a simple PowerPoint presentation"
        elif "powerpoint" in topic_lc:
            body = "add text, images and transitions to make a PowerPoint slide clear and engaging"
        elif "paint 3d" in topic_lc and "introduction" in focus_lc:
            body = "identify what Paint 3D is and name a way it can be used"
        elif "paint 3d" in topic_lc and "drawing" in focus_lc:
            body = "use Paint 3D to draw basic shapes and combine them into a simple model"
        elif "paint 3d" in topic_lc:
            body = "save and export a three-dimensional project from Paint 3D"
        elif "data processing" in topic_lc and "meaning and stages" in focus_lc:
            body = "explain what data processing means and put its stages in the correct order"
        elif "data processing" in topic_lc and "manual" in focus_lc:
            body = "compare manual and electronic data processing using a familiar example"
        elif "data processing" in topic_lc:
            body = "give a real-life example of data processing and explain why it is useful"
        elif "computer communication" in topic_lc and "meaning" in focus_lc:
            body = "explain what computer communication means and why it is important"
        elif "computer communication" in topic_lc and "wired" in focus_lc:
            body = "distinguish wired from wireless computer communication"
        elif "computer communication" in topic_lc:
            body = "explain how the Internet can be used for computer communication"
        elif "computer networks" in topic_lc and "definition" in focus_lc:
            body = "define a computer network and give a familiar example"
        elif "computer networks" in topic_lc and "components" in focus_lc:
            body = "identify computers, cables and routers as components of a network"
        elif "computer networks" in topic_lc:
            body = "explain benefits of connecting computers in a network"
        elif "internet" in topic_lc and "meaning" in focus_lc:
            body = "explain what the Internet is and give a familiar example of its use"
        elif "internet" in topic_lc and "common terms" in focus_lc:
            body = "explain the terms website, URL, browser and search engine"
        elif "internet" in topic_lc:
            body = "describe a responsible way to use the Internet"
        elif "online safety" in topic_lc:
            body = "apply online safety rules to protect personal information and report suspicious contact"
        else:
            body = f"explain {focus_lc} and give a safe, familiar example"
    elif subject == "business-studies":
        if "production" in topic_lc:
            body = "identify the factors of production, their rewards and their importance to business"
        elif "occupation" in topic_lc:
            body = "distinguish direct and indirect service occupations and identify factors that influence career choice"
        elif "honesty" in topic_lc:
            body = "describe honest business conduct and explain the consequences of dishonesty"
        elif "fairplay" in topic_lc or "ethics" in topic_lc:
            body = "identify fair and ethical business choices, including safe handling and disposal of chemicals"
        elif "entrepreneurship" in topic_lc:
            body = "explain entrepreneurship and identify qualities of successful entrepreneurs"
        elif "forms of business" in topic_lc and topic_lc.endswith("organisation i"):
            body = "compare sole proprietorships and partnerships using familiar examples"
        elif "forms of business" in topic_lc:
            body = "compare limited liability companies and cooperatives, including their advantages and disadvantages"
        elif "consumer, market" in topic_lc:
            body = "explain the roles of consumers, markets and society and why consumer education matters"
        else:
            body = f"explain {focus_lc} and apply it to a familiar business example"
    elif subject == "solar-photovoltaic-pv-installation-and-maintenance":
        if "review" in topic_lc and "components" in focus_lc:
            body = "identify solar components and explain the function of each"
        elif "review" in topic_lc and "load sizing" in focus_lc:
            body = "recall basic load-sizing steps and the safety precautions used when handling PV materials"
        elif "review" in topic_lc:
            body = "identify common handling errors and explain how to avoid them when working with PV materials"
        elif "entrepreneurship" in topic_lc and "meaning" in focus_lc:
            body = "explain what entrepreneurship means"
        elif "entrepreneurship" in topic_lc and "importance" in focus_lc:
            body = "explain how entrepreneurship can support renewable energy in Nigeria"
        elif "entrepreneurship" in topic_lc and "characteristics" in focus_lc:
            body = "identify characteristics of a responsible and capable entrepreneur"
        elif "entrepreneurship" in topic_lc:
            body = "identify a possible small-business opportunity in solar energy"
        elif "concept of money" in topic_lc and "meaning" in focus_lc:
            body = "explain what money is and name its main functions"
        elif "concept of money" in topic_lc and "importance" in focus_lc:
            body = "explain why money matters in running a business"
        elif "concept of money" in topic_lc and "capital" in focus_lc:
            body = "identify possible sources of capital for a small business"
        elif "concept of money" in topic_lc:
            body = "describe how careful money management supports entrepreneurship"
        elif "bookkeeping" in topic_lc and "meaning" in focus_lc:
            body = "explain what bookkeeping means in a solar business"
        elif "bookkeeping" in topic_lc and "income and expenditure" in focus_lc:
            body = "record simple income and expenditure for a solar business"
        elif "bookkeeping" in topic_lc and "daily sales" in focus_lc:
            body = "prepare a simple daily sales record"
        elif "bookkeeping" in topic_lc:
            body = "keep a simple record of business transactions"
        elif "business start-up" in topic_lc and "steps" in focus_lc:
            body = "outline steps for starting a small solar business"
        elif "business start-up" in topic_lc and "customer needs" in focus_lc:
            body = "identify customer needs that a small solar business could meet"
        elif "business start-up" in topic_lc and "marketing" in focus_lc:
            body = "identify ways a new solar business can promote its products and services"
        elif "business start-up" in topic_lc:
            body = "describe ethical customer relations for a small solar business"
        elif "marketing" in topic_lc and "meaning" in focus_lc:
            body = "explain what marketing means for solar products and services"
        elif "marketing" in topic_lc and "types" in focus_lc:
            body = "distinguish marketing goods from marketing services"
        elif "marketing" in topic_lc and "strategies" in focus_lc:
            body = "choose a suitable strategy for promoting a solar-energy product"
        elif "marketing" in topic_lc:
            body = "compare advertising methods and explain which may work best for a solar product"
        elif "safety" in topic_lc and "risks" in focus_lc:
            body = "identify risks and hazards that may occur during solar installation"
        elif "safety" in topic_lc and "protective equipment" in focus_lc:
            body = "identify safety tools and protective equipment for solar installation work"
        elif "safety" in topic_lc and "emergency" in focus_lc:
            body = "describe an appropriate emergency response during solar installation or maintenance"
        elif "safety" in topic_lc:
            body = "identify and follow workplace safety practices during solar installation and maintenance"
        elif "maintenance" in topic_lc and "types" in focus_lc:
            body = "distinguish preventive maintenance from corrective maintenance"
        elif "maintenance" in topic_lc and "care and storage" in focus_lc:
            body = "describe safe care and storage practices for solar tools"
        elif "maintenance" in topic_lc and "replacing" in focus_lc:
            body = "identify when a damaged or worn-out tool should be replaced"
        elif "maintenance" in topic_lc:
            body = "explain why solar tools and equipment need regular maintenance"
        else:
            body = f"explain {focus_lc} and apply it safely in a solar-workplace example"
    elif subject == "fashion-design-and-garment-making":
        if "body measurements" in topic_lc:
            body = "identify the body parts and tools used for measurement and take accurate measurements"
        elif "pattern drafting" in topic_lc:
            body = "explain why patterns are drafted and interpret basic pattern symbols"
        elif "obtaining pattern" in topic_lc:
            body = "compare flat-pattern, draping and freehand methods of obtaining a garment pattern"
        elif "drafting basic patterns" in topic_lc:
            body = "draft a simple pattern for a skirt, blouse or pair of shorts"
        elif "cutting and sewing" in topic_lc:
            body = "lay and cut a drafted pattern accurately, allowing seams before joining pieces"
        elif "sewing simple garment" in topic_lc:
            body = "sew a simple garment such as an apron, pillowcase or skirt"
        elif "finishing techniques" in topic_lc:
            body = "finish seams, neaten fabric edges and hem a garment neatly"
        elif "pressing and ironing" in topic_lc:
            body = "select a suitable pressing tool and iron a garment safely"
        elif "digital sketching" in topic_lc:
            body = "use a suitable digital drawing platform to create a simple fashion sketch"
        else:
            body = f"apply {focus_lc} to a simple garment-making task"
    elif subject == "livestock-farming":
        if "rabbit production" in topic_lc:
            body = "explain the benefits of rabbit rearing and describe characteristics of rabbits kept for production"
        elif "breeds of rabbit" in topic_lc:
            body = "compare local and exotic rabbit breeds and identify their characteristics and uses"
        elif "rabbit housing" in topic_lc:
            body = "identify requirements of a suitable rabbit hutch and select appropriate housing materials"
        elif "rabbit feeds" in topic_lc:
            body = "distinguish concentrates from roughages and describe a suitable rabbit feeding schedule"
        elif "health management" in topic_lc:
            body = "recognize common rabbit-disease signs and describe prevention and control measures"
        elif "reproduction" in topic_lc:
            body = "describe rabbit mating, gestation, kindling and weaning in the correct order"
        elif "record keeping" in topic_lc:
            body = "explain why rabbitry records matter and identify records for feeding, breeding and sales"
        elif "handling and management" in topic_lc:
            body = "handle and groom rabbits safely and describe good sanitation and waste-disposal practices"
        else:
            body = f"explain {focus_lc} and apply it to responsible rabbit care"
    elif subject == "beauty-and-cosmetology":
        if "review" in topic_lc:
            body = "recall basic beauty-care ideas and demonstrate good personal hygiene"
        elif "hair structure" in topic_lc:
            body = "identify parts of the hair and explain their functions"
        elif "hair types" in topic_lc:
            body = "identify straight, curly and kinky hair types and describe their differences respectfully"
        elif "hair treatment" in topic_lc:
            body = "describe safe steps for washing and conditioning hair and discuss suitable natural treatments"
        elif "hair styling" in topic_lc:
            body = "identify tools for plaiting and weaving and demonstrate a simple style safely"
        elif "skin care products" in topic_lc:
            body = "identify soaps, creams and lotions and explain how to use them appropriately"
        elif "facial treatment" in topic_lc:
            body = "put facial-care steps in order and explain safe cleansing, steaming, exfoliation and toning"
        elif "nail care" in topic_lc:
            body = "use and clean manicure and pedicure tools safely"
        elif "customer care" in topic_lc:
            body = "communicate courteously with a client and demonstrate a helpful professional attitude"
        else:
            body = f"apply {focus_lc} safely in a basic beauty-care task"
    elif subject == "computer-hardware-and-gsm-repairs":
        if "classification of computers" in topic_lc:
            body = "classify digital, analogue and hybrid computers and describe their sizes or uses"
        elif "mobile phones" in topic_lc:
            body = "compare feature phones and smartphones and identify suitable uses for each"
        elif "system unit parts" in topic_lc:
            body = "identify the motherboard, CPU, RAM and power supply and explain their basic roles"
        elif "sim cards" in topic_lc or "memory cards" in topic_lc:
            body = "identify types and uses of SIM and memory cards and describe how to care for them"
        elif "software" in topic_lc:
            body = "distinguish system software from application software and give an example of each"
        elif "power supply" in topic_lc:
            body = "identify batteries, chargers and UPS devices and explain their roles in powering computers and phones"
        elif "troubleshooting" in topic_lc:
            body = "follow safe first checks when a computer will not boot or a phone will not charge"
        elif "disassembling a phone" in topic_lc:
            body = "identify phone parts during a supervised disassembly and follow safe handling procedures"
        else:
            body = f"identify {focus_lc} and explain its role in computer or phone repair"
    elif subject == "horticulture-and-crop-production":
        if "introduction to horticulture" in topic_lc and "meaning" in focus_lc:
            body = "explain what horticulture means"
        elif "introduction to horticulture" in topic_lc and "branches" in focus_lc:
            body = "name branches of horticulture, including floriculture, olericulture and pomology"
        elif "introduction to horticulture" in topic_lc and "importance" in focus_lc:
            body = "explain the scope and importance of horticulture"
        elif "introduction to horticulture" in topic_lc:
            body = "name careers related to horticulture"
        elif "nursery establishment" in topic_lc and "meaning" in focus_lc:
            body = "explain what a nursery is and why it is important"
        elif "nursery establishment" in topic_lc and "types" in focus_lc:
            body = "identify different types of nursery"
        elif "nursery establishment" in topic_lc and "site selection" in focus_lc:
            body = "choose a suitable site for a nursery and identify the tools needed"
        elif "nursery establishment" in topic_lc:
            body = "put the main steps for establishing a nursery in the correct order"
        elif "nursery bed" in topic_lc and "meaning" in focus_lc:
            body = "explain the purpose of a nursery bed"
        elif "nursery bed" in topic_lc and "materials and tools" in focus_lc:
            body = "select materials and tools suitable for preparing a nursery bed"
        elif "nursery bed" in topic_lc and ("sterilization" in focus_lc or "watering" in focus_lc):
            body = "describe safe soil sterilization and watering practices for a nursery bed"
        elif "nursery bed" in topic_lc:
            body = "prepare a nursery bed using appropriate tools and safety practices"
        elif "fertilizer" in topic_lc and "meaning and types" in focus_lc:
            body = "explain what fertilizer is and identify common types"
        elif "fertilizer" in topic_lc and "methods" in focus_lc:
            body = "describe methods of applying fertilizer to crops"
        elif "fertilizer" in topic_lc and "importance" in focus_lc:
            body = "explain why balanced fertilizer application matters for crop growth"
        elif "fertilizer" in topic_lc:
            body = "describe possible effects of fertilizer misuse on crops and the environment"
        elif "seed collection" in topic_lc and "meaning" in focus_lc:
            body = "explain what seed collection means"
        elif "seed collection" in topic_lc and "dormancy" in focus_lc and "reasons" in focus_lc:
            body = "explain why some seeds become dormant"
        elif "seed collection" in topic_lc and "methods" in focus_lc:
            body = "describe methods used to break seed dormancy"
        elif "seed collection" in topic_lc:
            body = "describe how to store seeds while keeping them viable"
        elif "rootstock" in topic_lc and "meaning" in focus_lc:
            body = "explain what a rootstock is"
        elif "rootstock" in topic_lc and "qualities" in focus_lc:
            body = "identify qualities of a good rootstock"
        elif "rootstock" in topic_lc and "demonstration" in focus_lc:
            body = "demonstrate safe preparation and care of a rootstock"
        elif "rootstock" in topic_lc and "preparation steps" in focus_lc:
            body = "describe the steps for preparing and caring for a rootstock"
        elif "rootstock" in topic_lc:
            body = "explain the role of a rootstock in plant propagation"
        elif "scion collection" in topic_lc and "meaning" in focus_lc:
            body = "explain what a scion is"
        elif "scion collection" in topic_lc and "qualities" in focus_lc:
            body = "identify qualities of a suitable scion"
        elif "scion collection" in topic_lc:
            body = "describe and demonstrate safe scion collection and handling"
        elif "vegetable production" in topic_lc and "common vegetables" in focus_lc:
            body = "name common vegetables and explain their importance"
        elif "vegetable production" in topic_lc and "cultural practices" in focus_lc:
            body = "describe cultural practices used to grow vegetables"
        elif "vegetable production" in topic_lc:
            body = "describe appropriate harvesting, packaging and storage of vegetables"
        else:
            body = f"explain {focus_phrase} and apply it to a practical horticulture task"
    else:
        body = f"explain {focus_lc} and give a relevant example from my school or community"

    return f"I can {body}."


def outcome(subject_slug: str, topic: str, focus: str) -> str:
    if TERM == "First Term":
        return first_term_outcome(subject_slug, focus)
    return second_term_outcome(subject_slug, topic, focus)


all_rows = []
for path in sorted(SEED_DIR.glob("[0-9][0-9][0-9]-of-024.sql")):
    text = path.read_text(encoding="utf-8")
    match = re.search(r"\$scheme_rows\$(.*?)\$scheme_rows\$", text, re.S)
    if match:
        all_rows.extend(json.loads(match.group(1)))

entries = {}
scoped_rows = sorted(
    (row for row in all_rows if row.get("class_level") == SCOPE["class_level"] and row.get("term") == SCOPE["term"]),
    key=lambda row: (row.get("subject_slug", ""), int(row.get("sequence_no") or 0)),
)
for row in scoped_rows:
    topic = clean(row.get("topic", ""))
    details = row.get("details") or {}
    raw_focus = details.get("content_items") or []
    if not raw_focus:
        raw_focus = [row.get("content", "")]
    focuses = []
    for item in raw_focus:
        text_item = clean(str(item))
        if text_item and text_item not in {"–", "-", "—"} and text_item not in focuses:
            focuses.append(text_item)

    # The horticulture seed has distinct syllabus points on separate lines,
    # although one merged content_items value was imported for some weeks.
    if TERM == "Second Term" and row.get("subject_slug") == "horticulture-and-crop-production" and len(focuses) == 1:
        content_lines = [clean(line.lstrip("•●▪◦*- ")) for line in str(row.get("content") or "").splitlines()]
        content_lines = [line for line in content_lines if line and line not in {"–", "-", "—"}]
        if len(content_lines) > 1:
            focuses = content_lines

    key = f"{row['class_level']}|{row['term']}|{row['subject_slug']}|{row['sequence_no']}"
    if not topic:
        # Some seed pages continue the previous week's content in a row with a blank topic.
        # Keep those supplied subtopics with the parent lesson rather than exposing an empty week.
        previous_key = f"{row['class_level']}|{row['term']}|{row['subject_slug']}|{int(row['sequence_no']) - 1}"
        previous = entries.get(previous_key)
        if TERM == "Second Term" and focuses and previous:
            previous_topic = previous["topic"]
            for focus in focuses:
                if not any(item["subtopic"].casefold() == focus.casefold() for item in previous["subtopicOutcomes"]):
                    previous["subtopicOutcomes"].append({
                        "subtopic": focus,
                        "outcome": outcome(row["subject_slug"], previous_topic, focus),
                    })
        continue
    if topic in {"–", "-", "—"} or ADMIN.search(topic):
        continue

    if not focuses:
        focuses = [topic]
    entries[key] = {
        "classLevel": row["class_level"],
        "term": row["term"],
        "subjectSlug": row["subject_slug"],
        "subjectName": row["subject_name"],
        "sequenceNumber": row["sequence_no"],
        "topic": topic,
        "subtopicOutcomes": [
            {"subtopic": focus, "outcome": outcome(row["subject_slug"], topic, focus)}
            for focus in focuses
        ],
        "sourcePage": row.get("source_page"),
    }

TARGET.parent.mkdir(parents=True, exist_ok=True)
TARGET.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {len(entries)} topic outcomes and {sum(len(x['subtopicOutcomes']) for x in entries.values())} subtopic outcomes to {TARGET}")
