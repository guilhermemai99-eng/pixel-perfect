/**
 * Athlete Score (0–100) — performance indicator from verified PRs only.
 *
 * NOT a judgment of worth. Only distances with a recorded PR contribute.
 *
 * Method:
 * 1. For each distance, convert time → equivalent performance vs a reference
 *    elite mark (age/gender-agnostic open standard used for scoring only).
 * 2. Score_d = clamp(0..100, 100 * (ref / time)^1.05) capped so recreational
 *    times land in a readable band.
 * 3. Combined score = weighted mean of available distance scores.
 *
 * Weights (only among distances present):
 *   5k 0.30 · 10k 0.25 · half 0.25 · marathon 0.20
 *
 * Missing distances are omitted — never invented.
 */

export const PR_DISTANCES = ["5k", "10k", "half", "marathon"] as const;
export type PrDistance = (typeof PR_DISTANCES)[number];

/** Reference elite open marks (seconds) used only for normalization. */
export const REFERENCE_ELITE_SECONDS: Record<PrDistance, number> = {
  "5k": 12 * 60 + 35, // ~12:35
  "10k": 26 * 60 + 11,
  half: 57 * 60 + 31,
  marathon: 2 * 3600 + 1 * 60 + 9,
};

export const SCORE_WEIGHTS: Record<PrDistance, number> = {
  "5k": 0.3,
  "10k": 0.25,
  half: 0.25,
  marathon: 0.2,
};

export type PrInput = {
  distanceKey: PrDistance;
  timeSeconds: number;
};

export type DistanceContribution = {
  distanceKey: PrDistance;
  timeSeconds: number;
  score: number;
  weight: number;
};

export type AthleteScoreResult = {
  score: number | null;
  contributions: DistanceContribution[];
  method: string;
};

export function distanceScore(distance: PrDistance, timeSeconds: number) {
  if (!Number.isFinite(timeSeconds) || timeSeconds <= 0) return null;
  const ref = REFERENCE_ELITE_SECONDS[distance];
  const raw = 100 * (ref / timeSeconds) ** 1.05;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function computeAthleteScore(prs: PrInput[]): AthleteScoreResult {
  const contributions: DistanceContribution[] = [];
  for (const pr of prs) {
    const score = distanceScore(pr.distanceKey, pr.timeSeconds);
    if (score === null) continue;
    contributions.push({
      distanceKey: pr.distanceKey,
      timeSeconds: pr.timeSeconds,
      score,
      weight: SCORE_WEIGHTS[pr.distanceKey],
    });
  }

  if (contributions.length === 0) {
    return {
      score: null,
      contributions: [],
      method:
        "Based on your verified running performances. Add a PR or connect Strava.",
    };
  }

  const weightSum = contributions.reduce((sum, row) => sum + row.weight, 0);
  const weighted = contributions.reduce(
    (sum, row) => sum + row.score * row.weight,
    0,
  );
  const score = Math.round(weighted / weightSum);

  return {
    score,
    contributions,
    method:
      "Distance-normalized scores vs open elite references, then weighted among the distances you have. Missing distances are omitted — never invented.",
  };
}

export function formatPrTime(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function parsePrTime(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const parts = trimmed.split(":").map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 2) return Math.round(parts[0]! * 60 + parts[1]!);
  if (parts.length === 3) {
    return Math.round(parts[0]! * 3600 + parts[1]! * 60 + parts[2]!);
  }
  return null;
}

export const DISTANCE_LABEL: Record<PrDistance, string> = {
  "5k": "5K",
  "10k": "10K",
  half: "Half",
  marathon: "Marathon",
};
