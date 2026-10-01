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

const EFFORT_NAMES: Record<string, PrDistance> = {
  "5k": "5k",
  "10k": "10k",
  "half-marathon": "half",
  marathon: "marathon",
};

type BestEffort = { name?: string; elapsed_time?: number; moving_time?: number };

export async function importStravaPrs(
  supabase: StravaDb,
  userId: string,
  opts: { accessToken: string; apiBase: string },
) {
  const headers = { Authorization: `Bearer ${opts.accessToken}` };
  const activities: StravaActivity[] = [];
  for (let page = 1; page <= 4; page++) {
    const res = await fetch(`${opts.apiBase}/athlete/activities?per_page=100&page=${page}`, { headers });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Strava activities ${res.status} ${body.slice(0, 300)}`);
    }
    const batch = (await res.json()) as StravaActivity[];
    activities.push(...batch);
    if (batch.length < 100) break;
  }

  const best = new Map<PrDistance, { time: number; id: number; date?: string }>();
  const consider = (key: PrDistance, time: number, id: number, date?: string) => {
    const prev = best.get(key);
    if (!prev || time < prev.time) best.set(key, { time, id, date });
  };

  const runs: StravaActivity[] = [];
  for (const activity of activities) {
    const sport = (activity.sport_type || activity.type || "").toLowerCase();
    if (sport !== "run" && sport !== "trailrun" && sport !== "virtualrun") continue;
    if (activity.private) continue;
    const distance = Number(activity.distance ?? 0);
    const moving = Number(activity.moving_time ?? 0);
    if (!distance || !moving) continue;
    runs.push(activity);

    const key = matchDistance(distance);
    if (key) consider(key, moving, activity.id, activity.start_date?.slice(0, 10));
  }

  // One batched write keeps the sync fast and under the server's request limit.
  if (runs.length > 0) {
    const { error } = await supabase.from("strava_activities").upsert(
      runs.map((activity) => ({
        id: activity.id,
        user_id: userId,
        name: activity.name ?? null,
        distance_m: Number(activity.distance),
        moving_time_s: Number(activity.moving_time),
        sport_type: activity.sport_type || activity.type || null,
        start_date: activity.start_date ?? null,
        private: Boolean(activity.private),
      })),
    );
    if (error) console.error("strava activities upsert failed", error.message);
  }

  // Strava's best efforts find the fastest 5K/10K/half/marathon inside longer runs too.
  // Fastest-paced long runs are the likeliest to hold best efforts; fetch them in parallel.
  const detailed = runs
    .filter((a) => Number(a.distance) >= 4900)
    .sort((a, b) => Number(a.moving_time) / Number(a.distance) - Number(b.moving_time) / Number(b.distance))
    .slice(0, 24);
  for (let i = 0; i < detailed.length; i += 8) {
    const chunk = detailed.slice(i, i + 8);
    const results = await Promise.all(
      chunk.map(async (activity) => {
        try {
          const res = await fetch(`${opts.apiBase}/activities/${activity.id}`, { headers });
          if (!res.ok) return res.status === 429 ? "limit" : null;
          const detail = (await res.json()) as { best_efforts?: BestEffort[] };
          for (const effort of detail.best_efforts ?? []) {
            const key = EFFORT_NAMES[(effort.name ?? "").toLowerCase()];
            const time = Number(effort.elapsed_time ?? effort.moving_time ?? 0);
            if (key && time > 0) consider(key, time, activity.id, activity.start_date?.slice(0, 10));
          }
          return null;
        } catch {
          return null;
        }
      }),
    );
    if (results.includes("limit")) break;
  }

  const { data: existingRows } = await supabase
    .from("running_prs")
    .select("distance_key, time_seconds")
    .eq("user_id", userId);
  const existingByKey = new Map(
    (existingRows ?? []).map((r) => [r.distance_key as string, Number(r.time_seconds)]),
  );

  for (const [distanceKey, row] of best) {
    // Never overwrite a better manual PR with a slower Strava mark.
    const currentTime = existingByKey.get(distanceKey) ?? null;
    if (currentTime !== null && currentTime <= row.time) continue;

    const { error } = await supabase.from("running_prs").upsert(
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
    if (error) console.error("strava pr upsert failed", distanceKey, error.message);
  }
}
