import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/** PULSE queries run as the signed-in user; access rules in the database decide what they see. */
export const db = supabase as unknown as SupabaseClient;

export async function createClient() {
  return db;
}
