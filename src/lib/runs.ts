import { formatPublicRunLocation } from "@/lib/locations/format";
import type { LocationType } from "@/lib/locations/types";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const JOINABLE_RUN_COLUMNS =
  "id, title, location_name, meeting_point, starts_at, distance_m, pace_min_seconds_per_km, pace_max_seconds_per_km, organizer_name, going_count, location_type, country, district, municipality, latitude, longitude";

export const JOINABLE_RUN_COLUMNS_WITH_COUNTS =
  "id, title, location_name, meeting_point, starts_at, distance_m, pace_min_seconds_per_km, pace_max_seconds_per_km, organizer_name, going_count";

export const JOINABLE_RUN_COLUMNS_MIN =
  "id, title, location_name, meeting_point, starts_at, distance_m, pace_min_seconds_per_km, pace_max_seconds_per_km";

export const SOCIAL_RUN_LOCATION_COLUMNS =
  "location_type, country, district, municipality, latitude, longitude";

export type JoinableRun = {
  id: string;
  title: string;
  location_name: string;
  location_type: LocationType | null;
  country: string | null;
  district: string | null;
  municipality: string | null;
  latitude: number | null;
  longitude: number | null;
  meeting_point: string;
  starts_at: string;
  distance_m: number;
  pace_min_seconds_per_km: number;
  pace_max_seconds_per_km: number;
  organizer_name: string;
  going_count: number | null;
};

export type ListRunsResult = {
  runs: JoinableRun[];
  error: string | null;
};

export function escapeIlike(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export function normalizeLocationQuery(raw: string | undefined) {
  return raw?.trim().slice(0, 80) ?? "";
}

export function toJoinableRuns(rows: unknown): JoinableRun[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object")
    .map(asJoinableRun);
}

export function runIsJoinable(
  run: { status: string; starts_at: string },
  now = new Date(),
) {
  return run.status === "scheduled" && new Date(run.starts_at) > now;
}

export function readLocationFields(row: Record<string, unknown>): {
  location_type: LocationType | null;
  country: string | null;
  district: string | null;
  municipality: string | null;
  latitude: number | null;
  longitude: number | null;
} {
  const locationType = row.location_type;
  return {
    location_type:
      locationType === "gps" || locationType === "selected" ? locationType : null,
    country: optionalString(row.country),
    district: optionalString(row.district),
    municipality: optionalString(row.municipality),
    latitude: optionalNumber(row.latitude),
    longitude: optionalNumber(row.longitude),
  };
}

export function publicRunPlace(run: {
  location_name: string;
  municipality?: string | null;
  district?: string | null;
  country?: string | null;
}) {
  return formatPublicRunLocation({
    municipality: run.municipality,
    district: run.district,
    country: run.country,
    locationName: run.location_name,
  });
}

function optionalString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function optionalNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asJoinableRun(row: Record<string, unknown>): JoinableRun {
  const going = row.going_count;
  return {
    id: String(row.id),
    title: String(row.title),
    location_name: String(row.location_name),
    ...readLocationFields(row),
    meeting_point: String(row.meeting_point ?? ""),
    starts_at: String(row.starts_at),
    distance_m: Number(row.distance_m),
    pace_min_seconds_per_km: Number(row.pace_min_seconds_per_km),
    pace_max_seconds_per_km: Number(row.pace_max_seconds_per_km),
    organizer_name:
      typeof row.organizer_name === "string" && row.organizer_name.trim()
        ? row.organizer_name.trim()
        : "Organizer",
    going_count: typeof going === "number" && Number.isFinite(going) ? going : null,
  };
}

export async function listJoinableRuns(
  locationQuery?: string,
): Promise<ListRunsResult> {
  if (!hasPublicSupabaseEnv()) {
    return { runs: [], error: "Could not load runs." };
  }

  try {
    const supabase = await createClient();
    const q = normalizeLocationQuery(locationQuery);

    const runQuery = (columns: string) => {
      let query = supabase
        .from("social_runs")
        .select(columns)
        .eq("status", "scheduled")
        .gt("starts_at", new Date().toISOString())
        .order("starts_at", { ascending: true });
      if (q) {
        query = query.ilike("location_name", `%${escapeIlike(q)}%`);
      }
      return query;
    };

    const structured = await runQuery(JOINABLE_RUN_COLUMNS);
    if (!structured.error) {
      return {
        runs: toJoinableRuns(structured.data),
        error: null,
      };
    }

    const withCounts = await runQuery(JOINABLE_RUN_COLUMNS_WITH_COUNTS);
    if (!withCounts.error) {
      return {
        runs: toJoinableRuns(withCounts.data),
        error: null,
      };
    }

    const fallback = await runQuery(JOINABLE_RUN_COLUMNS_MIN);
    if (fallback.error) {
      console.error("listJoinableRuns failed", fallback.error);
      return { runs: [], error: "Could not load runs." };
    }

    return {
      runs: toJoinableRuns(fallback.data),
      error: null,
    };
  } catch (error) {
    console.error("listJoinableRuns failed", error);
    return { runs: [], error: "Could not load runs." };
  }
}
