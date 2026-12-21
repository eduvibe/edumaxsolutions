export const contributionTypes = ["lesson_note", "worksheet", "quiz"] as const;
export type ContributionType = typeof contributionTypes[number];

type DraftField = { key: string; label: string; guidance: string; required?: boolean };
export const contributionTemplates: Record<ContributionType, { label: string; fields: DraftField[] }> = {
  lesson_note: { label: "Lesson note and plan", fields: [
    { key: "prior", label: "Prior knowledge", guidance: "What should learners already know?" },
    { key: "materials", label: "Materials and preparation", guidance: "List teaching aids and any preparation." },
    { key: "starter", label: "Introduction / starter", guidance: "Give the duration and a short opening activity.", required: true },
    { key: "content", label: "Lesson development", guidance: "Explain the key ideas, examples and teaching steps with timings.", required: true },
    { key: "practice", label: "Practice and differentiation", guidance: "Describe learner activities and support or extension." },
    { key: "assessment", label: "Assessment and closure", guidance: "Explain how you will check the objectives and close the lesson.", required: true },
  ] },
  worksheet: { label: "Worksheet", fields: [
    { key: "instructions", label: "Learner instructions", guidance: "State the task, time and materials needed.", required: true },
    { key: "questions", label: "Tasks and questions", guidance: "Number each task. Include space or guidance for responses.", required: true },
    { key: "answers", label: "Answer guide", guidance: "Give answers or marking guidance for each task.", required: true },
  ] },
  quiz: { label: "Quiz", fields: [
    { key: "instructions", label: "Quiz instructions", guidance: "State the time, format and total marks.", required: true },
    { key: "questions", label: "Questions and options", guidance: "Number questions and label options A–D where applicable.", required: true },
    { key: "answers", label: "Answer key and explanations", guidance: "For each question give the answer, marks and a brief explanation.", required: true },
  ] },
};

export function formatContribution(type: ContributionType, values: FormData) {
  return contributionTemplates[type].fields.map((field) => {
    const value = String(values.get(`draft_${field.key}`) ?? "").trim();
    return value ? `${field.label}\n${value}` : "";
  }).filter(Boolean).join("\n\n");
}

export function printableTemplate(type: ContributionType) {
  const template = contributionTemplates[type];
  const fields = ["Class", "Subject", "Topic", "Subtopic", "Date", "Duration", "Curriculum reference",
    "Learning objectives and outcomes", ...template.fields.map((field) => field.label), "Sources and permissions"];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${template.label} template</title>
<style>body{font:15px/1.5 Arial,sans-serif;color:#17233a;max-width:760px;margin:32px auto;padding:0 20px}
header{border-bottom:3px solid #375a96;padding-bottom:14px}h1{margin:0}section{margin:18px 0;break-inside:avoid}
h2{font-size:16px;margin:0 0 5px;color:#294978}.entry{min-height:60px;border:1px solid #aeb9ca;border-radius:4px;padding:8px}
@media print{body{margin:0;max-width:none}section{break-inside:avoid}}</style></head>
<body><header><p>EduMax Learn · Drafting template</p><h1>${template.label}</h1></header>
${fields.map((label) => `<section><h2>${label}</h2><div class="entry" contenteditable="true">&nbsp;</div></section>`).join("")}
</body></html>`;
}
