import type { SupabaseClient } from "@supabase/supabase-js";
import { computeAthleteScore, type PrDistance } from "@/lib/athlete-score";

export async function adminDb() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as SupabaseClient;
}

export async function refreshAthleteScoreAdmin(db: SupabaseClient, userId: string) {
  const { data } = await db.from("running_prs").select("distance_key, time_seconds").eq("user_id", userId);
  const result = computeAthleteScore(
    (data ?? []).map((row) => ({
      distanceKey: row.distance_key as PrDistance,
      timeSeconds: Number(row.time_seconds),
    })),
  );
  await db
    .from("profiles")
    .update({ athlete_score: result.score, athlete_score_updated_at: new Date().toISOString() })
    .eq("id", userId);
}
