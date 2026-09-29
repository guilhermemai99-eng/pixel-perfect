import { createHmac, timingSafeEqual } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeAthleteScore, type PrDistance } from "@/lib/athlete-score";
import { stravaEnv } from "@/lib/strava/env";

export async function adminDb() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as SupabaseClient;
}

/** Signed OAuth state: ties the Strava callback to the PULSE user who started it. */
export function signState(userId: string) {
  const { clientSecret } = stravaEnv();
  const payload = `${userId}.${Date.now()}`;
  const sig = createHmac("sha256", clientSecret).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyState(state: string): string | null {
  const { clientSecret } = stravaEnv();
  const parts = state.split(".");
  if (parts.length !== 3) return null;
  const [userId, ts, sig] = parts as [string, string, string];
  const expected = createHmac("sha256", clientSecret).update(`${userId}.${ts}`).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Date.now() - Number(ts) > 15 * 60_000) return null;
  return userId;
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
