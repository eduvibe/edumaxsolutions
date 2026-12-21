"use client";

import { getSupabaseAccessToken } from "@/lib/platform/supabaseBrowser";
import { contributionTemplates, contributionTypes, type ContributionType } from "@/lib/platform/contributionTemplates";
import { useEffect, useState, type FormEvent } from "react";

type Choice = { slug: string; name: string; year_group?: string | null };
type Lesson = { lesson_number: number; title: string };
const field = "w-full rounded-lg border border-black/20 bg-white px-3 py-2 text-sm text-black";

export function LearnPublishEditor({ subjects }: { subjects: Choice[] }) {
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [topics, setTopics] = useState<Choice[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [type, setType] = useState<ContributionType>("lesson_note");
  const [selected, setSelected] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!subject) return;
    const controller = new AbortController();
    fetch(`/api/curriculum/topics?subjectSlug=${encodeURIComponent(subject)}`, { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((data: { topics: Choice[] }) => setTopics(data.topics))
      .catch(() => { if (!controller.signal.aborted) setMessage("Could not load topics."); });
    return () => controller.abort();
  }, [subject]);
  useEffect(() => {
    if (!topic) return;
    const controller = new AbortController();
    fetch(`/api/curriculum/topics/${encodeURIComponent(topic)}/lessons`, { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((data: { lessons: Lesson[] }) => setLessons(data.lessons))
      .catch(() => { if (!controller.signal.aborted) setMessage("Could not load subtopics."); });
    return () => controller.abort();
  }, [topic]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected.length) { setMessage("Select at least one subtopic."); return; }
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setMessage("");
    try {
      const token = await getSupabaseAccessToken();
      if (!token) throw new Error("Please sign in as an administrator.");
      const response = await fetch("/api/learn/publish-resource", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ topicSlug: topic, lessonNumbers: selected, type, title: data.get("title"),
          content: data.get("content"), credit: data.get("credit"),
          ...(type === "quiz" ? { options: ["A","B","C","D"].map((k) => data.get(k)),
            answer: data.get("answer"), explanation: data.get("explanation") } : {}) }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not publish.");
      form.reset(); setMessage("Published to the selected subtopics.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not publish."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-5 rounded-2xl border border-black/15 p-5 dark:border-white/15">
    <label className="block space-y-1">Subject<select className={field} required value={subject} onChange={(e) => {
      setSubject(e.target.value); setTopic(""); setTopics([]); setLessons([]); setSelected([]); setMessage("");
    }}><option value="">Choose subject</option>{subjects.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
    <label className="block space-y-1">Topic and class<select className={field} required value={topic} onChange={(e) => {
      setTopic(e.target.value); setLessons([]); setSelected([]); setMessage("");
    }}><option value="">Choose topic</option>{topics.map((t) => <option key={t.slug} value={t.slug}>{t.year_group ? `${t.year_group} · ` : ""}{t.name}</option>)}</select></label>
    <fieldset className="space-y-2"><legend className="font-semibold">Subtopics</legend>
      {lessons.map((l) => <label key={l.lesson_number} className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={selected.includes(l.lesson_number)} onChange={(e) => setSelected(e.target.checked
          ? [...selected, l.lesson_number] : selected.filter((n) => n !== l.lesson_number))} />
        {l.lesson_number}. {l.title}
      </label>)}
      {topic && !lessons.length && <p className="text-sm">No subtopics loaded.</p>}
    </fieldset>
    <label className="block space-y-1">Resource type<select className={field} value={type} onChange={(e) => setType(e.target.value as ContributionType)}>
      {contributionTypes.map((t) => <option key={t} value={t}>{contributionTemplates[t].label}</option>)}
    </select></label>
    <label className="block space-y-1">Title<input className={field} name="title" required maxLength={200} /></label>
    <label className="block space-y-1">{type === "quiz" ? "Question" : "Prepared material"}<textarea className={field} name="content" required minLength={20} maxLength={12000} rows={10} /></label>
    {type === "quiz" && <div className="space-y-3">
      {["A","B","C","D"].map((k) => <label key={k} className="block">{k}<input className={field} name={k} required maxLength={500} /></label>)}
      <label className="block">Correct answer<select className={field} name="answer">{["A","B","C","D"].map((k) => <option key={k}>{k}</option>)}</select></label>
      <label className="block">Explanation<textarea className={field} name="explanation" required maxLength={2000} /></label>
    </div>}
    <label className="block">Public credit (optional)<input className={field} name="credit" maxLength={120} /></label>
    <button className="rounded-lg bg-black px-4 py-2 font-semibold text-white" disabled={busy}>{busy ? "Publishing…" : "Publish resource"}</button>
    <p role="status" className="text-sm">{message}</p>
  </form>;
}
