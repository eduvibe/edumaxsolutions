"use client";

import { Button } from "@/components/ui/button";
import { contributionTemplates, contributionTypes, formatContribution, printableTemplate, type ContributionType } from "@/lib/platform/contributionTemplates";
import Link from "next/link";
import { useState, type FormEvent } from "react";

const levels = ["Primary 1","Primary 2","Primary 3","Primary 4","Primary 5","Primary 6","JSS 1","JSS 2","JSS 3","SSS 1","SSS 2","SSS 3"];
const input = "mt-1 h-11 w-full rounded-md border border-black/15 bg-white px-3 text-sm text-black dark:border-white/15 dark:bg-black dark:text-white";
const area = "mt-1 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm text-black dark:border-white/15 dark:bg-black dark:text-white";

export function ContentContributionForm({ available }: { available: boolean }) {
  const [type, setType] = useState<ContributionType>("lesson_note");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  function downloadTemplate() {
    const body = ["EduMax Learn — " + contributionTemplates[type].label, "Class:", "Subject:", "Topic:", "Subtopic:",
      "Learning objectives and outcomes:", ...contributionTemplates[type].fields.map((f) => `${f.label}\n${f.guidance}\n`),
      "Sources and permissions:"].join("\n\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `edumax-${type}-template.txt`; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function downloadPrintable() {
    const url = URL.createObjectURL(new Blob([printableTemplate(type)], { type: "text/html;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `edumax-${type}-template.html`; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!available || busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const draft = formatContribution(type, data);
    const payload = {
      contributorName: data.get("contributorName"), email: data.get("email"), schoolName: data.get("schoolName"),
      schoolLevel: data.get("schoolLevel"), subject: data.get("subject"), topic: data.get("topic"), subtopic: data.get("subtopic"),
      resourceType: type, learningObjectives: data.get("learningObjectives"), lessonNotes: draft,
      assessmentQuestions: type === "lesson_note" ? "" : data.get("draft_questions"),
      answerKey: type === "lesson_note" ? "" : data.get("draft_answers"),
      sourceReferences: data.get("sourceReferences"), creditName: data.get("creditName"),
      creditPermission: data.get("creditPermission") === "on", rightsConfirmed: data.get("rightsConfirmed") === "on",
      website: data.get("website"),
    };
    setBusy(true); setMessage(""); setSuccess(false);
    try {
      const response = await fetch("/api/learn-content-submissions", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Submission could not be sent.");
      form.reset(); setType("lesson_note"); setSuccess(true); setMessage("Your contribution has been sent to EduMax for review.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Submission could not be sent."); }
    finally { setBusy(false); }
  }

  if (!available) return <p className="rounded-xl border p-5">The submission service is temporarily unavailable.</p>;
  return <form onSubmit={submit} className="space-y-6 rounded-2xl border border-black/10 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5 md:p-8">
    <fieldset className="space-y-4">
      <legend className="text-xl font-bold">1. Choose a resource</legend>
      <label className="block text-sm font-semibold">Contribution type
        <select className={input} value={type} onChange={(e) => setType(e.target.value as ContributionType)}>
          {contributionTypes.map((t) => <option key={t} value={t}>{contributionTemplates[t].label}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-4 text-sm font-semibold">
        <button type="button" onClick={downloadPrintable} className="underline">Download printable template (.html)</button>
        <button type="button" onClick={downloadTemplate} className="underline">Download text template</button>
      </div>
    </fieldset>
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-3 text-xl font-bold">2. Details and curriculum</legend>
      <label className="text-sm font-semibold">Your name *<input name="contributorName" required minLength={2} maxLength={120} className={input} /></label>
      <label className="text-sm font-semibold">Email for follow-up *<input name="email" required type="email" maxLength={254} className={input} /></label>
      <label className="text-sm font-semibold">School (optional)<input name="schoolName" maxLength={160} className={input} /></label>
      <label className="text-sm font-semibold">Class *<select name="schoolLevel" required defaultValue="" className={input}><option value="" disabled>Select class</option>{levels.map((level) => <option key={level}>{level}</option>)}</select></label>
      <label className="text-sm font-semibold">Subject *<input name="subject" required minLength={2} maxLength={120} className={input} /></label>
      <label className="text-sm font-semibold">Topic *<input name="topic" required minLength={2} maxLength={180} className={input} /></label>
      <label className="text-sm font-semibold">Subtopic (optional)<input name="subtopic" maxLength={180} className={input} /></label>
    </fieldset>
    <fieldset className="space-y-4">
      <legend className="text-xl font-bold">3. Draft your resource</legend>
      <label className="block text-sm font-semibold">Learning objectives and outcomes *
        <span className="block font-normal">Describe what learners should be able to do by the end.</span>
        <textarea name="learningObjectives" required minLength={10} maxLength={4000} rows={3} className={area} />
      </label>
      <div key={type} className="space-y-4">
        {contributionTemplates[type].fields.map((field) => <label key={field.key} className="block text-sm font-semibold">
          {field.label}{field.required ? " *" : " (optional)"}
          <span className="block font-normal">{field.guidance}</span>
          <textarea name={`draft_${field.key}`} required={field.required} maxLength={1800} rows={4} className={area} />
        </label>)}
      </div>
      <label className="block text-sm font-semibold">Sources or references (optional)<textarea name="sourceReferences" maxLength={3000} rows={3} className={area} /></label>
    </fieldset>
    <fieldset className="space-y-4">
      <legend className="text-xl font-bold">4. Credit and permission</legend>
      <label className="block text-sm font-semibold">Name to show for credit (optional)<input name="creditName" maxLength={120} className={input} /></label>
      <label className="flex items-start gap-3 text-sm"><input name="creditPermission" type="checkbox" className="mt-1" /> EduMax may credit me using the name I submitted.</label>
      <label className="flex items-start gap-3 text-sm"><input name="rightsConfirmed" type="checkbox" required className="mt-1" /> I have permission to share this work and allow EduMax to edit and publish it under the Learn terms, including credited commercial and non-commercial reuse.</label>
    </fieldset>
    <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true"><label>Leave empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    {message && <p role="status" className={success ? "text-sm text-green-700" : "text-sm text-red-700"}>{message}</p>}
    <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send for review"}</Button>
    <p className="text-xs text-black/60 dark:text-white/60">Please omit pupil names and personal information. Read the <Link className="underline" href="/learn/privacy">Learn privacy notice</Link> and <Link className="underline" href="/learn/terms">terms</Link>.</p>
  </form>;
}
