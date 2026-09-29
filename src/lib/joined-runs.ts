import { getUser } from "@/lib/auth";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";

/** Ids (from `runIds`) the signed-in user is going to. Empty when signed out. */
export async function loadJoinedRunIds(runIds: string[]): Promise<Set<string>> {
  const joined = new Set<string>();
  if (runIds.length === 0 || !hasPublicSupabaseEnv()) return joined;
  try {
    const { supabase, user } = await getUser();
    if (!user) return joined;
    const { data } = await supabase
      .from("social_run_participants")
      .select("social_run_id")
      .eq("user_id", user.id)
      .eq("rsvp_status", "going")
      .in("social_run_id", runIds);
    for (const row of (data ?? []) as { social_run_id: string }[]) {
      joined.add(row.social_run_id);
    }
  } catch (e) {
    console.error("loadJoinedRunIds failed", e);
  }
  return joined;
}
