"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getProgramsPublicConfig } from "@/lib/programs/config";

let cached: SupabaseClient | null = null;
export function getProgramsBrowserClient(): SupabaseClient {
  if (cached) return cached;
  const { url, publishableKey } = getProgramsPublicConfig();
  if (!url || !publishableKey) throw new Error("Event Programs Supabase is not configured");
  cached = createClient(url, publishableKey);
  return cached;
}

export async function getProgramsAccessToken(): Promise<string | null> {
  const { data } = await getProgramsBrowserClient().auth.getSession();
  return data.session?.access_token ?? null;
}
