import type { SupabaseClient } from "@supabase/supabase-js";

/** User-session or service-role client — tokens never touch the browser. */
export type StravaDb = SupabaseClient;
