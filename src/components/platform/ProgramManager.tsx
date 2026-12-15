"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Image from "next/image";
import { getSupabaseAccessToken } from "@/lib/platform/supabaseBrowser";

type AgendaItem = { time: string; title: string; detail: string };
type FormValue = { title: string; event_date: string; venue: string; description: string; agenda: AgendaItem[]; published: boolean };
type SavedProgram = FormValue & { slug: string; updated_at: string };
const blank: FormValue = { title: "", event_date: "", venue: "", description: "", agenda: [{ time: "09:00", title: "Welcome and opening", detail: "" }], published: false };

export function ProgramManager() {
  const [value, setValue] = useState<FormValue>(blank);
  const [slug, setSlug] = useState("");
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [programs, setPrograms] = useState<SavedProgram[]>([]);
  const [listMessage, setListMessage] = useState("Loading saved programs…");
  const publicUrl = typeof window !== "undefined" && slug ? `${window.location.origin}/programs/${slug}` : "";
  async function loadPrograms() {
    try {
      const token = await getSupabaseAccessToken();
      if (!token) { setListMessage("Sign in with an admin account to load saved programs."); return; }
      const response = await fetch("/api/programs/manage", { headers: { Authorization: `Bearer ${token}` } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not load saved programs.");
      setPrograms(result.programs ?? []);
      setListMessage(result.programs?.length ? "" : "No programs yet. Create your first event program.");
    } catch (error) { setListMessage(error instanceof Error ? error.message : "Could not load saved programs."); }
  }
  useEffect(() => { void loadPrograms(); }, []);
  function update<K extends keyof FormValue>(key: K, next: FormValue[K]) { setValue(old => ({ ...old, [key]: next })); }
  async function selectProgram(program: SavedProgram) {
    setSlug(program.slug);
    setValue({ title: program.title, event_date: program.event_date, venue: program.venue, description: program.description, agenda: program.agenda ?? [], published: program.published });
    setQr(program.published ? await QRCode.toDataURL(`${window.location.origin}/programs/${program.slug}`, { width: 320, margin: 2, color: { dark: "#18332f", light: "#ffffff" } }) : "");
    setMessage("");
  }
  function startNew() { setSlug(""); setValue(blank); setQr(""); setMessage(""); }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const token = await getSupabaseAccessToken();
      if (!token) throw new Error("Sign in to the admin account first.");
      const response = await fetch("/api/programs", { method: slug ? "PATCH" : "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...value, ...(slug ? { slug } : {}) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save program.");
      setSlug(result.slug);
      const url = `${window.location.origin}/programs/${result.slug}`;
      setQr(value.published ? await QRCode.toDataURL(url, { width: 320, margin: 2, color: { dark: "#18332f", light: "#ffffff" } }) : "");
      await loadPrograms();
      setMessage(value.published ? "Published — the public link and QR code are ready." : "Saved as a draft. Publish it when it’s ready for attendees.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Something went wrong."); }
    finally { setBusy(false); }
  }
  return <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
    <section className="col-span-full rounded-3xl border border-black/10 bg-white p-6 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Saved programs</h2><p className="mt-1 text-sm text-black/60">Select a program to edit it or create a new one.</p></div><button type="button" onClick={startNew} className="rounded-xl border border-black/15 px-4 py-2 text-sm font-semibold hover:bg-black/5">+ New program</button></div>{listMessage && <p className="mt-4 text-sm text-black/55">{listMessage}</p>}{programs.length > 0 && <div className="mt-4 flex gap-3 overflow-x-auto pb-1">{programs.map(program => <button key={program.slug} type="button" onClick={() => void selectProgram(program)} className={`min-w-52 rounded-xl border p-4 text-left ${slug === program.slug ? "border-emerald-800 bg-emerald-50" : "border-black/10 hover:bg-black/[.03]"}`}><span className="block truncate font-semibold">{program.title}</span><span className="mt-1 block text-xs text-black/55">{program.event_date || "Date not set"} · {program.published ? "Published" : "Draft"}</span></button>)}</div>}</section>
    <form onSubmit={save} className="space-y-6 rounded-3xl border border-black/10 bg-white p-6 shadow-sm sm:p-8">
      <div><span className="text-xs font-bold uppercase tracking-[.18em] text-emerald-800">Event setup</span><h2 className="mt-2 text-2xl font-bold">Create a program page</h2><p className="mt-1 text-sm text-black/60">Add the information guests should see when they scan your printed QR code.</p></div>
      <label className="block text-sm font-semibold">Event name<input required maxLength={180} value={value.title} onChange={e => update("title", e.target.value)} placeholder="Annual Awards Ceremony" className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3 font-normal outline-none focus:border-emerald-800"/></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">Date and time<input value={value.event_date} onChange={e => update("event_date", e.target.value)} placeholder="Saturday, 20 June · 9:00 am" className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3 font-normal outline-none focus:border-emerald-800"/></label><label className="block text-sm font-semibold">Venue<input value={value.venue} onChange={e => update("venue", e.target.value)} placeholder="Main auditorium" className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3 font-normal outline-none focus:border-emerald-800"/></label></div>
      <label className="block text-sm font-semibold">Welcome note<textarea rows={3} value={value.description} onChange={e => update("description", e.target.value)} placeholder="A short message for your attendees" className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3 font-normal outline-none focus:border-emerald-800"/></label>
      <div><div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Program schedule</h3><button type="button" onClick={() => update("agenda", [...value.agenda, { time: "", title: "", detail: "" }])} className="rounded-lg border border-black/15 px-3 py-2 text-sm font-semibold hover:bg-black/5">+ Add item</button></div>
        <div className="space-y-3">{value.agenda.map((item, index) => <div key={index} className="grid gap-3 rounded-2xl bg-[#f7f7f3] p-4 sm:grid-cols-[6rem_1fr_auto]"><input aria-label="Time" value={item.time} onChange={e => update("agenda", value.agenda.map((x,i) => i===index ? {...x,time:e.target.value}:x))} placeholder="09:00" className="rounded-lg border border-black/10 bg-white px-3 py-2 text-sm"/><input required aria-label="Program item" value={item.title} onChange={e => update("agenda", value.agenda.map((x,i) => i===index ? {...x,title:e.target.value}:x))} placeholder="Opening remarks" className="rounded-lg border border-black/10 bg-white px-3 py-2 text-sm"/><button type="button" disabled={value.agenda.length===1} onClick={() => update("agenda", value.agenda.filter((_,i)=>i!==index))} className="text-sm text-red-700 disabled:opacity-40">Remove</button><textarea aria-label="Details" rows={2} value={item.detail} onChange={e => update("agenda", value.agenda.map((x,i) => i===index ? {...x,detail:e.target.value}:x))} placeholder="Optional details" className="rounded-lg border border-black/10 bg-white px-3 py-2 text-sm sm:col-start-2"/></div>)}</div>
      </div>
      <label className="flex items-start gap-3 rounded-xl bg-[#f7f7f3] p-4 text-sm"><input type="checkbox" checked={value.published} onChange={e => update("published", e.target.checked)} className="mt-1 accent-emerald-800"/><span><b>Publish for attendees</b><span className="mt-1 block text-black/60">Anyone with the link can view this program. Keep private information out.</span></span></label>
      <button disabled={busy} className="rounded-xl bg-[#173d36] px-6 py-3 font-semibold text-white hover:bg-[#24564c] disabled:opacity-60">{busy ? "Saving…" : slug ? "Save changes" : "Create program"}</button>
      {message && <p role="status" className="text-sm text-black/70">{message}</p>}
    </form>
    <aside className="h-fit rounded-3xl border border-black/10 bg-white p-6 text-center shadow-sm"><div className="text-left"><span className="text-xs font-bold uppercase tracking-[.18em] text-emerald-800">Your QR code</span><h2 className="mt-2 text-xl font-bold">Ready to print</h2><p className="mt-1 text-sm text-black/60">Save your program to generate a scannable QR code.</p></div>{qr ? <><Image src={qr} alt="QR code linking to this event program" width={260} height={260} unoptimized className="mx-auto my-5 w-full max-w-[260px] rounded-xl border border-black/5 p-2"/><a href={qr} download="event-program-qr.png" className="block rounded-xl border border-black/15 px-4 py-3 text-sm font-semibold hover:bg-black/5">Download QR image</a><a href={publicUrl} target="_blank" rel="noreferrer" className="mt-3 block break-all text-xs text-emerald-900 underline">Open attendee page</a></> : <div className="my-8 rounded-xl border-2 border-dashed border-black/10 py-12 text-sm text-black/35">QR preview appears here</div>}</aside>
  </div>;
}
