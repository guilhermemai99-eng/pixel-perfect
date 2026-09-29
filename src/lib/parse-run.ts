import {
  findMunicipality,
  nearestMunicipality,
} from "@/lib/locations/catalog";
import { formatLocationName } from "@/lib/locations/format";
import type { LocationType } from "@/lib/locations/types";
import { kmToMeters, parsePaceBand } from "@/lib/run-input";
import { parsePaceSecondsValue } from "@/lib/pace";

export type ParsedRunLocation = {
  location_name: string;
  location_type: LocationType | null;
  country: string | null;
  district: string | null;
  municipality: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type ParsedRunFields = {
  title: string;
  description: string | null;
  location_name: string;
  location_type: LocationType | null;
  country: string | null;
  district: string | null;
  municipality: string | null;
  latitude: number | null;
  longitude: number | null;
  meeting_point: string;
  starts_at: Date;
  distance_m: number;
  pace: { min: number; max: number };
};

export type ParseRunLocationOptions = {
  allowLegacyLocation?: boolean;
};

function parseCoordinate(raw: string, kind: "latitude" | "longitude"): number {
  const value = Number(raw.trim().replace(",", "."));
  const max = kind === "latitude" ? 90 : 180;
  if (!Number.isFinite(value) || value < -max || value > max) {
    throw new Error("Choose where you are running.");
  }
  return value;
}

export function parseRunLocation(
  input: {
    location_name?: string;
    location_type?: string;
    country?: string;
    district?: string;
    municipality?: string;
    latitude?: string;
    longitude?: string;
  },
  options: ParseRunLocationOptions = {},
): ParsedRunLocation {
  const allowLegacy = options.allowLegacyLocation !== false;
  const locationTypeRaw = input.location_type?.trim() ?? "";
  const municipalityName = input.municipality?.trim() ?? "";
  const district = input.district?.trim() ?? "";
  const country = input.country?.trim() ?? "";
  const latRaw = input.latitude?.trim() ?? "";
  const lngRaw = input.longitude?.trim() ?? "";
  const location_name = input.location_name?.trim() ?? "";

  if (locationTypeRaw === "gps") {
    const latitude = parseCoordinate(latRaw, "latitude");
    const longitude = parseCoordinate(lngRaw, "longitude");
    const match = nearestMunicipality(latitude, longitude);
    if (!match) {
      throw new Error(
        "Could not match a nearby city. Search a location instead.",
      );
    }
    return {
      location_name: formatLocationName(match),
      location_type: "gps",
      country: match.country,
      district: match.district,
      municipality: match.name,
      latitude,
      longitude,
    };
  }

  if (
    locationTypeRaw === "selected" ||
    municipalityName ||
    district ||
    (latRaw && lngRaw && locationTypeRaw)
  ) {
    if (locationTypeRaw && locationTypeRaw !== "selected") {
      throw new Error("Choose where you are running.");
    }
    const match = findMunicipality(
      municipalityName,
      district,
      country || undefined,
    );
    if (!match) {
      throw new Error("Choose a city from the list.");
    }
    return {
      location_name: formatLocationName(match),
      location_type: "selected",
      country: match.country,
      district: match.district,
      municipality: match.name,
      latitude: match.latitude,
      longitude: match.longitude,
    };
  }

  if (allowLegacy && location_name) {
    return {
      location_name,
      location_type: null,
      country: null,
      district: null,
      municipality: null,
      latitude: null,
      longitude: null,
    };
  }

  throw new Error("Choose where you are running.");
}

function parsePaceRange(input: {
  pace?: string;
  minPaceSeconds?: string;
  maxPaceSeconds?: string;
}): { min: number; max: number } {
  const minRaw = input.minPaceSeconds?.trim() ?? "";
  const maxRaw = input.maxPaceSeconds?.trim() ?? "";
  if (minRaw || maxRaw) {
    const min = parsePaceSecondsValue(minRaw);
    const max = parsePaceSecondsValue(maxRaw);
    if (min > max) {
      throw new Error("Pace min must be less than or equal to pace max");
    }
    return { min, max };
  }
  return parsePaceBand(input.pace ?? "");
}

export function parseRunFields(
  input: {
    title: string;
    description: string;
    location_name?: string;
    location_type?: string;
    country?: string;
    district?: string;
    municipality?: string;
    latitude?: string;
    longitude?: string;
    meeting_point: string;
    start_date: string;
    start_time: string;
    distance_km: string;
    pace?: string;
    minPaceSeconds?: string;
    maxPaceSeconds?: string;
  },
  now = new Date(),
  options: ParseRunLocationOptions = {},
): ParsedRunFields {
  const title = input.title.trim();
  const meeting_point = input.meeting_point.trim();
  const description = input.description.trim() || null;
  const startDate = input.start_date.trim();
  const startTime = input.start_time.trim();
  const startsRaw = startDate && startTime ? `${startDate}T${startTime}` : "";
  const distance_m = kmToMeters(input.distance_km);
  const pace = parsePaceRange(input);
  const starts_at = new Date(startsRaw);
  const location = parseRunLocation(input, options);

  if (!title || !meeting_point || Number.isNaN(starts_at.getTime())) {
    throw new Error("Fill all required fields.");
  }
  if (starts_at <= now) {
    throw new Error("Start time must be in the future.");
  }

  return {
    title,
    description,
    ...location,
    meeting_point,
    starts_at,
    distance_m,
    pace,
  };
}

export function runLocationColumns(fields: ParsedRunLocation) {
  return {
    location_name: fields.location_name,
    location_type: fields.location_type,
    country: fields.country,
    district: fields.district,
    municipality: fields.municipality,
    latitude: fields.latitude,
    longitude: fields.longitude,
  };
}
