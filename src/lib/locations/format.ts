import type { LocationType, Municipality } from "@/lib/locations/types";

export function formatMunicipalityLine(municipality: Municipality) {
  return `${municipality.name}, ${municipality.district}, ${municipality.country}`;
}

export function formatLocationName(municipality: Municipality) {
  return formatMunicipalityLine(municipality);
}

export function formatSelectedLocation(municipality: Municipality) {
  return {
    primary: municipality.name,
    secondary: `${municipality.district}, ${municipality.country}`,
  };
}

export function formatGpsLocation(municipality: Municipality) {
  return {
    primary: "Current location",
    secondary: `${municipality.name}, ${municipality.country}`,
  };
}

export function formatPublicRunLocation(input: {
  municipality?: string | null;
  district?: string | null;
  country?: string | null;
  locationName: string;
}): { primary: string; secondary: string | null } {
  const municipality = input.municipality?.trim() || "";
  const district = input.district?.trim() || "";
  const country = input.country?.trim() || "";
  if (municipality) {
    return {
      primary: municipality,
      secondary: [district, country].filter(Boolean).join(", ") || null,
    };
  }
  return { primary: input.locationName, secondary: null };
}

export function formatStoredRunLocation(input: {
  locationType?: LocationType | string | null;
  municipality?: string | null;
  district?: string | null;
  country?: string | null;
  locationName: string;
}): { primary: string; secondary: string | null } {
  const municipality = input.municipality?.trim() || "";
  const country = input.country?.trim() || "";
  if (input.locationType === "gps" && municipality) {
    return {
      primary: "Current location",
      secondary: country ? `${municipality}, ${country}` : municipality,
    };
  }
  return formatPublicRunLocation(input);
}
