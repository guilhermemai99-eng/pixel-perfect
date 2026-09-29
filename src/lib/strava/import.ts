import type { PrDistance } from "@/lib/athlete-score";
import type { StravaDb } from "@/lib/strava/client";

type StravaActivity = {
  id: number;
  name?: string;
  distance?: number;
  moving_time?: number;
  sport_type?: string;
  type?: string;
  start_date?: string;
  private?: boolean;
};

const WINDOWS: { key: PrDistance; meters: number; tol: number }[] = [
  { key: "5k", meters: 5000, tol: 150 },
  { key: "10k", meters: 10000, tol: 250 },
  { key: "half", meters: 21097, tol: 400 },
  { key: "marathon", meters: 42195, tol: 600 },
];

function matchDistance(meters: number): PrDistance | null {
  for (const window of WINDOWS) {
    if (Math.abs(meters - window.meters) <= window.tol) return window.key;
  }
  return null;
}

export async function importStravaPrs(
  supabase: StravaDb,
  userId: string,
  opts: { accessToken: string; apiBase: string },
) {
  const res = await fetch(
    `${opts.apiBase}/athlete/activities?per_page=50&page=1`,
    {
      headers: { Authorization: `Bearer ${opts.accessToken}` },
    },
  );
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Strava activities ${res.status} ${body.slice(0, 300)}`);
  }
  const activities = (await res.json()) as StravaActivity[];
  const best = new Map<PrDistance, { time: number; id: number; date?: string }>();

  for (const activity of activities) {
    const sport = (activity.sport_type || activity.type || "").toLowerCase();
    if (sport !== "run" && sport !== "trailrun" && sport !== "virtualrun") {
      continue;
    }
    if (activity.private) continue;
    const distance = Number(activity.distance ?? 0);
    const moving = Number(activity.moving_time ?? 0);
    if (!distance || !moving) continue;

    await supabase.from("strava_activities").upsert({
      id: activity.id,
      user_id: userId,
      name: activity.name ?? null,
      distance_m: distance,
      moving_time_s: moving,
      sport_type: activity.sport_type || activity.type || null,
      start_date: activity.start_date ?? null,
      private: Boolean(activity.private),
    });

    const key = matchDistance(distance);
    if (!key) continue;
    const prev = best.get(key);
    if (!prev || moving < prev.time) {
      best.set(key, {
        time: moving,
        id: activity.id,
        date: activity.start_date?.slice(0, 10),
      });
    }
  }

  for (const [distanceKey, row] of best) {
    // Never overwrite a better manual PR with a slower Strava mark.
    const existing = await supabase
      .from("running_prs")
      .select("time_seconds, source")
      .eq("user_id", userId)
      .eq("distance_key", distanceKey)
      .maybeSingle();

    const currentTime =
      existing.data && typeof existing.data.time_seconds === "number"
        ? Number(existing.data.time_seconds)
        : null;
    if (currentTime !== null && currentTime <= row.time) continue;

    await supabase.from("running_prs").upsert(
      {
        user_id: userId,
        distance_key: distanceKey,
        time_seconds: row.time,
        recorded_at: row.date ?? null,
        source: "strava",
        strava_activity_id: row.id,
      },
      { onConflict: "user_id,distance_key" },
    );
  }
}
