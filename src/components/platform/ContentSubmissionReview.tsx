"use client";

import { Button } from "@/components/ui/button";
import { getSupabaseAccessToken } from "@/lib/platform/supabaseBrowser";
import { useCallback, useEffect, useState } from "react";

type Submission = {
  id: string; contributor_name: string; email: string; school_name: string | null; school_level: string;
  subject: string; topic: string; learning_objectives: string; lesson_notes: string; classroom_activities: string | null;
  resource_type?: string | null; subtopic?: string | null;
  assessment_questions: string | null; answer_key: string | null; source_references: string | null; credit_name: string | null;
  credit_permission: boolean; status: "pending" | "reviewing" | "accepted" | "declined"; reviewer_notes: string | null; created_at: string;
};
const statuses = ["pending", "reviewing", "accepted", "declined"] as const;

export function ContentSubmissionReview() {
  const [rows, setRows] = useState<Submission[]>([]);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const token = await getSupabaseAccessToken();
      if (!token) throw new Error("Admin sign-in is required.");
      const response = await fetch(`/api/learn-content-submissions?status=${filter}`, { headers: { Authorization: `Bearer ${token}` } });
      const result = await response.json() as { submissions?: Submission[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not load submissions.");
      setRows(result.submissions ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load submissions."); }
    finally { setLoading(false); }
  }, [filter]);

  useEffect(() => { void load(); }, [load]);

  async function update(row: Submission, form: HTMLFormElement) {
    setSaving(row.id); setError("");
    try {
      const token = await getSupabaseAccessToken();
      if (!token) throw new Error("Admin sign-in is required.");
      const data = new FormData(form);
      const response = await fetch("/api/learn-content-submissions", {
        method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: row.id, status: data.get("status"), reviewerNotes: data.get("reviewerNotes") }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update submission.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update submission."); }
    finally { setSaving(null); }
  }

  async function remove(row: Submission) {
    if (!window.confirm(`Permanently delete the submission for “${row.topic}”? This cannot be undone.`)) return;
    setSaving(row.id); setError("");
    try {
      const token = await getSupabaseAccessToken();
      if (!token) throw new Error("Admin sign-in is required.");
      const response = await fetch("/api/learn-content-submissions", {
        method: "DELETE", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: row.id }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not delete submission.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete submission."); }
    finally { setSaving(null); }
  }

  const detail = (label: string, value: string | null | undefined) => value ? <div><dt className="font-semibold text-black/70 dark:text-white/70">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words">{value}</dd></div> : null;

  return <section className="space-y-4">
    <div className="flex flex-wrap items-center gap-3"><label htmlFor="submission-status" className="text-sm font-semibold">Show</label><select id="submission-status" value={filter} onChange={(event) => setFilter(event.target.value)} className="h-10 rounded-md border border-black/15 bg-white px-3 text-sm dark:border-white/15 dark:bg-black"><option value="pending">Pending</option><option value="reviewing">In review</option><option value="accepted">Accepted for editorial work</option><option value="declined">Declined</option><option value="all">All statuses</option></select><Button type="button" variant="secondary" onClick={() => void load()}>Refresh</Button></div>
    {error ? <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">{error}</p> : null}
    {loading ? <p className="text-sm text-black/60 dark:text-white/60">Loading private submissions…</p> : rows.length === 0 ? <p className="rounded-xl border border-black/10 p-5 text-sm text-black/70 dark:border-white/10 dark:text-white/70">No submissions in this view.</p> : rows.map((row) => <article key={row.id} className="space-y-5 rounded-2xl border border-black/10 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5 md:p-7">
      <header className="flex flex-wrap justify-between gap-3"><div><p className="text-sm font-semibold">{(row.resource_type ?? "lesson_note").replaceAll("_", " ")}</p><h2 className="text-xl font-bold">{row.topic} · {row.school_level} · {row.subject}</h2>{row.subtopic && <p className="text-sm">Subtopic · {row.subtopic}</p>}<p className="mt-1 text-sm text-black/60 dark:text-white/60">{row.contributor_name} · <a className="underline" href={`mailto:${encodeURIComponent(row.email)}`}>{row.email}</a>{row.school_name ? ` · ${row.school_name}` : ""}</p></div><time className="text-xs text-black/60 dark:text-white/60" dateTime={row.created_at}>{new Date(row.created_at).toLocaleString()}</time></header>
      <dl className="grid gap-4 text-sm md:grid-cols-2">{detail("Learning objectives", row.learning_objectives)}{detail("Lesson notes", row.lesson_notes)}{detail("Classroom activities", row.classroom_activities)}{detail("Assessment questions", row.assessment_questions)}{detail("Answer key", row.answer_key)}{detail("Sources", row.source_references)}{detail("Requested credit", row.credit_permission ? row.credit_name || "Contributor name" : "No public credit requested")}</dl>
      <form onSubmit={(event) => { event.preventDefault(); void update(row, event.currentTarget); }} className="grid gap-3 border-t border-black/10 pt-4 dark:border-white/10 md:grid-cols-[200px_1fr_auto]">
        <label className="text-sm font-semibold">Review status<select name="status" defaultValue={row.status} className="mt-1 h-10 w-full rounded-md border border-black/15 bg-white px-2 text-sm dark:border-white/15 dark:bg-black">{statuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
        <label className="text-sm font-semibold">Private reviewer notes<textarea name="reviewerNotes" maxLength={2000} defaultValue={row.reviewer_notes ?? ""} rows={2} className="mt-1 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-black" /></label>
        <div className="flex flex-wrap gap-2 self-end"><Button type="submit" disabled={saving === row.id}>{saving === row.id ? "Saving…" : "Save review"}</Button><Button type="button" variant="destructive" disabled={saving === row.id} onClick={() => void remove(row)}>Delete</Button></div>
      </form>
    </article>)}
  </section>;
}
