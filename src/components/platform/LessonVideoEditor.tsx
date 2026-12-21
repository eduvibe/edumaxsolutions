"use client";

import { getSupabaseAccessToken } from "@/lib/platform/supabaseBrowser";
import { useState, type FormEvent } from "react";

export function LessonVideoEditor({ topic = "", lesson = "" }: { topic?: string; lesson?: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setMessage("");
    try {
      const token = await getSupabaseAccessToken();
      if (!token) throw new Error("Please sign in as an administrator.");
      const response = await fetch("/api/learn/lesson-videos", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ topicSlug: data.get("topicSlug"), lessonNumber: Number(data.get("lessonNumber")),
          title: data.get("title"), videoUrl: data.get("videoUrl") }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not save video.");
      setMessage("Video added to the lesson."); form.reset();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save video."); }
    finally { setBusy(false); }
  }
  const field = "w-full rounded-lg border border-black/20 bg-white px-3 py-2 text-black";
  return <form onSubmit={submit} className="max-w-xl space-y-4">
    <label className="block">Topic slug<input className={field} name="topicSlug" defaultValue={topic} required maxLength={200} /></label>
    <label className="block">Subtopic number<input className={field} name="lessonNumber" defaultValue={lesson} type="number" min={1} max={1000} required /></label>
    <label className="block">Video title<input className={field} name="title" required maxLength={200} /></label>
    <label className="block">Video URL<input className={field} name="videoUrl" type="url" required maxLength={2048} placeholder="https://www.youtube.com/watch?v=…" /></label>
    <button disabled={busy} className="rounded-lg bg-black px-4 py-2 font-semibold text-white">{busy ? "Saving…" : "Add video"}</button>
    <p role="status" className="text-sm">{message}</p>
  </form>;
}
