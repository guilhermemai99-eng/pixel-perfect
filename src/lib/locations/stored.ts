import type { LocationType, Municipality } from "@/lib/locations/types";

export type StoredPickerValue = {
  locationType: LocationType;
  municipality: Municipality;
};

export function pickerValueFromStored(input: {
  location_type?: string | null;
  municipality?: string | null;
  district?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}): StoredPickerValue | null {
  const locationType = input.location_type;
  if (locationType !== "gps" && locationType !== "selected") return null;
  const name = input.municipality?.trim() ?? "";
  const district = input.district?.trim() ?? "";
  const country = input.country?.trim() ?? "";
  if (!name || !district || !country) return null;

  const latitude = input.latitude;
  const longitude = input.longitude;
  const municipality: Municipality = {
    id: [country, district, name].join(":"),
    name,
    district,
    country,
    countryCode: "",
    latitude:
      typeof latitude === "number" && Number.isFinite(latitude) ? latitude : 0,
    longitude:
      typeof longitude === "number" && Number.isFinite(longitude) ? longitude : 0,
  };

  return { locationType, municipality };
}
