import Link from "next/link";
import { redirect } from "next/navigation";
import { getPlatformRole } from "@/lib/platform/session";
import { ProgramManager } from "@/components/platform/ProgramManager";
import { getPlatformPublicEnv } from "@/lib/platform/env";

export const metadata = { title: "Event Programs | EduMax Admin" };
export default async function AdminProgramsPage() {
  if ((await getPlatformRole()) !== "teacher") redirect("/learn/teacher/login");
  const env = getPlatformPublicEnv();
  return <main className="min-h-screen bg-[#f3edf6] px-4 py-10 text-black"><div className="mx-auto max-w-6xl space-y-7">
    <nav className="text-sm font-semibold text-black/65"><Link href="/learn/teacher/admin" className="hover:underline">Admin</Link><span className="px-2">/</span>Event programs</nav>
    <header><p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-800">Attendee experience</p><h1 className="mt-2 text-4xl font-extrabold tracking-tight">Event programs</h1><p className="mt-2 max-w-2xl text-black/65">Create a beautiful, phone-friendly schedule page and share it with a QR code. Admin sign-in is required to save and publish.</p></header>
    {env.platformMode !== "supabase" || !env.supabaseConfigured ? <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6">Connect and configure Supabase with <code>NEXT_PUBLIC_PLATFORM_MODE=supabase</code>, then apply <code>supabase/programs.sql</code>. Until then, program creation is unavailable.</div> : <ProgramManager/>}
  </div></main>;
}
