export function getProgramsPublicConfig() {
  const url = process.env.NEXT_PUBLIC_PROGRAMS_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_PROGRAMS_SUPABASE_PUBLISHABLE_KEY?.trim();
  return { url, publishableKey, configured: Boolean(url && publishableKey) };
}

export function getProgramsSecretKey() {
  return process.env.PROGRAMS_SUPABASE_SECRET_KEY?.trim();
}
