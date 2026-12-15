import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getProgramsPublicConfig, getProgramsSecretKey } from "@/lib/programs/config";

let cached: SupabaseClient | null = null;
export function getProgramsServerClient(): SupabaseClient {
  if (cached) return cached;
  const { url } = getProgramsPublicConfig();
  const secretKey = getProgramsSecretKey();
  if (!url || !secretKey) throw new Error("Event Programs Supabase is not configured");
  cached = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return cached;
}
