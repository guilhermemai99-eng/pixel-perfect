/**
 * Runner matching — "people you'd actually run with."
 * Pace proximity, preferred distance, shared tags, location text overlap.
 * Not a dating product. Deterministic scoring for Discover.
 */

export type MatchCandidate = {
  id: string;
  handle: string;
  display_name: string;
  avatar_path: string | null;
  location_name: string | null;
  typical_distance: string | null;
  typical_pace_seconds: number | null;
  running_tags: string[] | null;
  athlete_score: number | null;
};

export type MatchResult = MatchCandidate & {
  score: number;
  reasons: string[];
};

function locationToken(value: string | null | undefined) {
  return (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

export function scoreRunnerMatch(
  self: MatchCandidate,
  other: MatchCandidate,
): MatchResult | null {
  if (self.id === other.id) return null;

  let score = 0;
  const reasons: string[] = [];

  if (
    self.typical_pace_seconds &&
    other.typical_pace_seconds &&
    Math.abs(self.typical_pace_seconds - other.typical_pace_seconds) <= 30
  ) {
    score += 40;
    reasons.push("Similar pace");
  } else if (
    self.typical_pace_seconds &&
    other.typical_pace_seconds &&
    Math.abs(self.typical_pace_seconds - other.typical_pace_seconds) <= 60
  ) {
    score += 22;
    reasons.push("Close pace");
  }

  if (
    self.typical_distance &&
    other.typical_distance &&
    self.typical_distance === other.typical_distance
  ) {
    score += 20;
    reasons.push("Same distance habit");
  }

  const selfTags = new Set(self.running_tags ?? []);
  const shared = (other.running_tags ?? []).filter((t) => selfTags.has(t));
  if (shared.length > 0) {
    score += Math.min(24, shared.length * 8);
    reasons.push(shared[0]!);
  }

  const a = new Set(locationToken(self.location_name));
  const b = locationToken(other.location_name);
  if (b.some((t) => a.has(t))) {
    score += 16;
    reasons.push("Same area");
  }

  if (score < 22) return null;
  return { ...other, score, reasons: reasons.slice(0, 3) };
}

export function rankRunnerMatches(
  self: MatchCandidate,
  others: MatchCandidate[],
  limit = 6,
): MatchResult[] {
  return others
    .map((other) => scoreRunnerMatch(self, other))
    .filter((row): row is MatchResult => Boolean(row))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
