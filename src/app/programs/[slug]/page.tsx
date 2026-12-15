import { notFound } from "next/navigation";
import { CalendarDays, MapPin, Clock3, Sparkles } from "lucide-react";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import { getPlatformPublicEnv, getPlatformServerEnv } from "@/lib/platform/env";
import { ChristmasConcertProgram } from "@/components/programs/ChristmasConcertProgram";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return slug === "distinct-star-christmas-concert-2026"
    ? { title: "Distinct Star Schools Christmas Concert 2026", description: "Christmas Concert programme flow and hymn lyrics for Distinct Star Schools, 16 December 2026.", robots: { index: true, follow: true } }
    : { title: "Event Program | EduMax Solutions", robots: { index: false, follow: false } };
}

type AgendaItem = { time: string; title: string; detail: string };
type EventProgram = { title: string; event_date: string; venue: string; description: string; agenda: AgendaItem[] };
export default async function PublicEventProgram({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{12,80}$/.test(slug)) notFound();
  if (slug === "distinct-star-christmas-concert-2026") return <ChristmasConcertProgram/>;
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured) || !getPlatformServerEnv().supabase.serviceRoleKey) notFound();
  let program: EventProgram | null = null;
  try {
    const result = await getSupabaseServerClient().from("event_programs").select("title,event_date,venue,description,agenda").eq("slug", slug).eq("published", true).maybeSingle();
    if (result.error) notFound();
    program = result.data as unknown as EventProgram | null;
  } catch { notFound(); }
  if (!program) notFound();
  const agenda = Array.isArray(program.agenda) ? program.agenda : [];
  return <main className="min-h-screen bg-[#f6f3ec] px-4 py-10 text-[#18332f] sm:py-16">
    <div className="mx-auto max-w-3xl">
      <header className="relative overflow-hidden rounded-[2rem] bg-[#173d36] px-7 py-10 text-white shadow-xl sm:px-12 sm:py-14">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border-[1px] border-white/10"/><div className="absolute -right-8 -top-16 h-48 w-48 rounded-full border border-white/10"/>
        <div className="relative"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide"><Sparkles size={14}/> EVENT PROGRAM</span>
          <h1 className="mt-7 max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{program.title}</h1>
          {program.description && <p className="mt-4 max-w-xl whitespace-pre-wrap text-base leading-7 text-white/75">{program.description}</p>}
          <div className="mt-8 flex flex-col gap-3 text-sm text-white/85 sm:flex-row sm:gap-6">{program.event_date && <span className="flex items-center gap-2"><CalendarDays size={17}/>{program.event_date}</span>}{program.venue && <span className="flex items-center gap-2"><MapPin size={17}/>{program.venue}</span>}</div>
        </div>
      </header>
      <section className="mt-8 rounded-[2rem] border border-[#e7e2d7] bg-white p-6 shadow-sm sm:p-10">
        <div className="mb-8 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#b18245]">The day ahead</p><h2 className="mt-2 text-2xl font-bold">Program outline</h2></div><Clock3 className="text-[#b18245]"/></div>
        {agenda.length ? <ol className="space-y-0">{agenda.map((item, index) => <li key={`${item.time}-${index}`} className="grid grid-cols-[5rem_1fr] gap-4 border-t border-[#eeeae2] py-5 sm:grid-cols-[6rem_1fr] sm:gap-6"><div className="pt-0.5 text-sm font-bold text-[#b18245]">{item.time}</div><div><h3 className="font-semibold leading-6">{item.title}</h3>{item.detail && <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#64736e]">{item.detail}</p>}</div></li>)}</ol> : <p className="border-t border-[#eeeae2] pt-5 text-sm text-[#64736e]">Program details will be announced soon.</p>}
      </section>
      <footer className="py-8 text-center text-xs text-[#75827c]">We’re glad you’re here. Have a wonderful event.</footer>
    </div>
  </main>;
}
