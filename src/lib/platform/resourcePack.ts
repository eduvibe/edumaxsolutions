import type { McqQuestion } from "@/lib/platform/types";

function cleanLine(value: string) {
  return value.replace(/\r\n?/g, "\n").trim();
}

export function formatAssessmentSheet(topicName: string, questions: McqQuestion[]) {
  const lines = [`${topicName} — Assessment`, "", "Choose the best answer for each question.", ""];
  questions.forEach((question, index) => {
    lines.push(`${index + 1}. ${cleanLine(question.questionText)}`);
    lines.push(`   A. ${cleanLine(question.optionAText)}`);
    lines.push(`   B. ${cleanLine(question.optionBText)}`);
    lines.push(`   C. ${cleanLine(question.optionCText)}`);
    lines.push(`   D. ${cleanLine(question.optionDText)}`);
    lines.push("");
  });
  return lines.join("\n");
}

export function formatAnswerKey(topicName: string, questions: McqQuestion[]) {
  const lines = [`${topicName} — Teacher Answer Key`, ""];
  questions.forEach((question, index) => {
    lines.push(`${index + 1}. ${question.correctAnswer}`);
    if (question.explanation.trim()) lines.push(`   ${cleanLine(question.explanation)}`);
  });
  return lines.join("\n");
}
