export function getProgramsDatabaseConfig() {
  const url = process.env.PROGRAMS_SUPABASE_URL?.trim();
  return { url, configured: Boolean(url) };
}

export function getProgramsSecretKey() {
  return process.env.PROGRAMS_SUPABASE_SECRET_KEY?.trim();
}
