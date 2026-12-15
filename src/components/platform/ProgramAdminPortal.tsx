"use client";

import { FormEvent, useEffect, useState } from "react";
import { CalendarDays, LockKeyhole, LogOut, ShieldCheck } from "lucide-react";
import { ProgramManager } from "@/components/platform/ProgramManager";
import { getSupabaseAccessToken, getSupabaseBrowserClient } from "@/lib/platform/supabaseBrowser";

export function ProgramAdminPortal() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [passwordChangeRequired, setPasswordChangeRequired] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function verifyAdmin(): Promise<"ok" | "password-change" | "signed-out"> {
    const token = await getSupabaseAccessToken();
    if (!token) return "signed-out";
    const response = await fetch("/api/programs/manage", { headers: { Authorization: `Bearer ${token}` } });
    if (response.ok) return "ok";
    if (response.status === 428) return "password-change";
    if (response.status === 403) throw new Error("This account does not have Event Programs admin access.");
    if (response.status === 503) throw new Error("Event Programs storage is not configured yet. Ask your site administrator to finish the Supabase setup.");
    throw new Error("Could not verify admin access. Please try again.");
  }

  useEffect(() => {
    let active = true;
    void verifyAdmin().then(status => { if (active) { setAuthorized(status === "ok"); setPasswordChangeRequired(status === "password-change"); } }).catch(err => { if (active) { setError(err instanceof Error ? err.message : "Could not verify access."); try { void getSupabaseBrowserClient().auth.signOut(); } catch { /* Supabase may be unconfigured; the error is shown on the page. */ } } }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  async function signIn(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) {
        if (authError.code === "email_not_confirmed") throw new Error("Supabase has not confirmed this email address. Confirm the user in Authentication → Users, then try again.");
        if (authError.code === "invalid_credentials") throw new Error("Supabase rejected this email/password. Check that the SQL reset and this website use the same Supabase project, and re-enter the exact temporary password.");
        if (authError.status === 429) throw new Error("Too many sign-in attempts. Wait a few minutes, then try again.");
        throw new Error(`Supabase sign-in failed: ${authError.message}`);
      }
      const status = await verifyAdmin();
      if (status === "signed-out") { await supabase.auth.signOut(); throw new Error("Sign-in did not return an active session."); }
      setPasswordChangeRequired(status === "password-change");
      setAuthorized(status === "ok");
    } catch (err) {
      if (err instanceof Error) setError(err.message);
      else setError("Could not sign in. Please try again.");
    } finally { setBusy(false); }
  }

  async function changeTemporaryPassword(event: FormEvent) {
    event.preventDefault(); setError("");
    if (newPassword.length < 12) { setError("Use at least 12 characters for your new password."); return; }
    if (newPassword !== confirmPassword) { setError("The new passwords do not match."); return; }
    setBusy(true);
    try {
      const token = await getSupabaseAccessToken();
      const response = await fetch("/api/programs/password", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ password: newPassword }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not change password.");
      setPasswordChangeRequired(false); setAuthorized(true); setPassword(""); setNewPassword(""); setConfirmPassword("");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not change password."); }
    finally { setBusy(false); }
  }

  async function signOut() {
    await getSupabaseBrowserClient().auth.signOut();
    setAuthorized(false); setPassword(""); setError("");
  }

  if (checking) return <main className="grid min-h-screen place-items-center bg-[#f4f2ec] p-6 text-[#193a34]"><p className="text-sm text-black/60">Checking secure access…</p></main>;
  if (!authorized && passwordChangeRequired) return <main className="grid min-h-screen place-items-center bg-[#f4f2ec] px-4 py-10 text-[#193a34]"><div className="w-full max-w-md rounded-[2rem] border border-black/10 bg-white p-7 shadow-xl sm:p-10"><div className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#173d36] text-white"><LockKeyhole size={22}/></div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#a7773e]">Temporary password</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Set a new password</h1><p className="mt-2 text-sm leading-6 text-black/60">For your account’s security, change the temporary password before continuing.</p><form onSubmit={changeTemporaryPassword} className="mt-8 space-y-5"><label className="block text-sm font-semibold">New password<input required minLength={12} type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3 font-normal outline-none focus:border-[#173d36]" placeholder="At least 12 characters"/></label><label className="block text-sm font-semibold">Confirm new password<input required minLength={12} type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3 font-normal outline-none focus:border-[#173d36]" placeholder="Enter it again"/></label>{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}<button disabled={busy} className="w-full rounded-xl bg-[#173d36] px-5 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Updating password…" : "Change password and continue"}</button></form><button onClick={signOut} className="mt-4 w-full text-sm text-black/60 underline">Sign out</button></div></main>;
  if (!authorized) return <main className="grid min-h-screen place-items-center bg-[#f4f2ec] px-4 py-10 text-[#193a34]"><div className="w-full max-w-md rounded-[2rem] border border-black/10 bg-white p-7 shadow-xl sm:p-10">
    <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#173d36] text-white"><CalendarDays size={23}/></div>
    <p className="text-xs font-bold uppercase tracking-[.2em] text-[#a7773e]">EduMax · Events</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Program dashboard</h1><p className="mt-2 text-sm leading-6 text-black/60">Sign in with an authorized event admin account to create and manage public event programs.</p>
    <form onSubmit={signIn} className="mt-8 space-y-5"><label className="block text-sm font-semibold">Admin email<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3 font-normal outline-none focus:border-[#173d36]" placeholder="name@example.com"/></label><label className="block text-sm font-semibold">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3 font-normal outline-none focus:border-[#173d36]" placeholder="Your password"/></label>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}<button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#173d36] px-5 py-3 font-semibold text-white hover:bg-[#24564c] disabled:opacity-60"><LockKeyhole size={16}/>{busy ? "Verifying…" : "Sign in to event dashboard"}</button></form>
    <p className="mt-5 flex items-center gap-2 text-xs leading-5 text-black/50"><ShieldCheck size={15} className="shrink-0"/>Access is restricted to existing Supabase accounts with the event admin role. There is no public registration.</p>
  </div></main>;
  return <main className="min-h-screen bg-[#f4f2ec] px-4 py-8 text-[#193a34] sm:py-12"><div className="mx-auto max-w-6xl">
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#173d36] px-6 py-5 text-white shadow-lg sm:px-8"><div className="flex items-center gap-4"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10"><CalendarDays/></div><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-white/60">EduMax · Events</p><h1 className="text-xl font-bold sm:text-2xl">Program dashboard</h1></div></div><button onClick={signOut} className="flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold hover:bg-white/10"><LogOut size={16}/>Sign out</button></header>
    <ProgramManager/>
  </div></main>;
}
