export function hasPublicSupabaseEnv() {
  return true;
}

export function publicSupabaseEnv() {
  return {
    url: String(import.meta.env.VITE_SUPABASE_URL ?? ""),
    publishableKey: String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ""),
  };
}
