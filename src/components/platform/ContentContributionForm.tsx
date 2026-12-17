"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useState } from "react";

const levels = ["Primary 1","Primary 2","Primary 3","Primary 4","Primary 5","Primary 6","JSS 1","JSS 2","JSS 3","SSS 1","SSS 2","SSS 3"];
const fields = [
  { name: "learningObjectives", label: "What should learners understand or be able to do?", required: true, rows: 4, maxLength: 4000 },
  { name: "lessonNotes", label: "Lesson content and explanations", required: true, rows: 8, maxLength: 12000 },
  { name: "classroomActivities", label: "Suggested classroom activities", required: false, rows: 4, maxLength: 6000 },
  { name: "assessmentQuestions", label: "Assessment questions", required: false, rows: 5, maxLength: 6000 },
  { name: "answerKey", label: "Suggested answers or marking guide", required: false, rows: 4, maxLength: 6000 },
  { name: "sourceReferences", label: "Sources or references (plain text only)", required: false, rows: 3, maxLength: 3000 },
] as const;
const inputClass = "mt-1 h-11 w-full rounded-md border border-black/15 bg-white px-3 text-sm text-black outline-none focus-visible:ring-2 focus-visible:ring-black dark:border-white/15 dark:bg-black dark:text-white";
const areaClass = "mt-1 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm text-black outline-none focus-visible:ring-2 focus-visible:ring-black dark:border-white/15 dark:bg-black dark:text-white";

export function ContentContributionForm({ available }: { available: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!available || busy) return;
    setBusy(true); setMessage(""); setSuccess(false);
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload: Record<string, FormDataEntryValue | boolean> = Object.fromEntries(data.entries());
    payload.creditPermission = data.get("creditPermission") === "on";
    payload.rightsConfirmed = data.get("rightsConfirmed") === "on";
    try {
      const response = await fetch("/api/learn-content-submissions", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Submission could not be sent.");
      form.reset(); setSuccess(true); setMessage("Thank you. Your written contribution has been sent to EduMax for review.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Submission could not be sent.");
    } finally { setBusy(false); }
  }

  if (!available) return <div className="rounded-xl border border-amber-500/30 bg-amber-50 p-5 text-sm text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">The private submission service is not configured yet. Please try again later.</div>;

  return (
    <form onSubmit={submit} className="space-y-6 rounded-2xl border border-black/10 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5 md:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Your name *<input name="contributorName" required minLength={2} maxLength={120} autoComplete="name" className={inputClass} /></label>
        <label className="text-sm font-semibold">Email for follow-up *<input name="email" required type="email" maxLength={254} autoComplete="email" className={inputClass} /></label>
        <label className="text-sm font-semibold">School (optional)<input name="schoolName" maxLength={160} autoComplete="organization" className={inputClass} /></label>
        <label className="text-sm font-semibold">Class level *<select name="schoolLevel" required defaultValue="" className={inputClass}><option value="" disabled>Select class</option>{levels.map((level) => <option key={level}>{level}</option>)}</select></label>
        <label className="text-sm font-semibold">Subject *<input name="subject" required minLength={2} maxLength={120} className={inputClass} /></label>
        <label className="text-sm font-semibold">Topic *<input name="topic" required minLength={2} maxLength={180} className={inputClass} /></label>
      </div>
      {fields.map((field) => <label key={field.name} className="block text-sm font-semibold">{field.label}{field.required ? " *" : " (optional)"}<textarea name={field.name} required={field.required} maxLength={field.maxLength} rows={field.rows} className={areaClass} /></label>)}
      <label className="block max-w-sm text-sm font-semibold">Name to show for credit (optional)<input name="creditName" maxLength={120} className={inputClass} /></label>
      <label className="flex items-start gap-3 text-sm leading-5"><input name="creditPermission" type="checkbox" className="mt-1 h-4 w-4" /><span>EduMax may credit me using the name I submitted if this contribution is used.</span></label>
      <label className="flex items-start gap-3 text-sm leading-5"><input name="rightsConfirmed" type="checkbox" required className="mt-1 h-4 w-4" /><span>I confirm I have permission to submit this work, and I grant EduMax permission to edit, format, reproduce and publish it if selected. I have identified sources where relevant.</span></label>
      <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true"><label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {message ? <p role="status" className={success ? "text-sm font-semibold text-green-800 dark:text-green-300" : "text-sm font-semibold text-red-700 dark:text-red-300"}>{message}</p> : null}
      <Button type="submit" disabled={busy} className="min-h-11 rounded-md bg-black px-5 text-white hover:bg-black/90 dark:bg-white dark:text-black">{busy ? "Sending…" : "Send for review"}</Button>
      <p className="text-xs leading-5 text-black/60 dark:text-white/60">Your contact details and submission are visible only to EduMax reviewers and are used to assess this contribution or follow up about it. Do not include information about pupils. To withdraw a submission, <Link href="/contact" className="underline">contact EduMax</Link> with its topic and your email address.</p>
    </form>
  );
}
