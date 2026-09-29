import world from "@/lib/locations/world.json";
import type { CountryCatalog, Municipality } from "@/lib/locations/types";

type CompactPlace = [
  id: string,
  name: string,
  district: string,
  countryCode: string,
  latitude: number,
  longitude: number,
  population: number,
];

type WorldDump = {
  countries: [string, string][];
  places: CompactPlace[];
};

const DUMP = world as WorldDump;

const COUNTRY_NAME = new Map(DUMP.countries);
const COUNTRY_CODE = new Map(
  DUMP.countries.map(([code, name]) => [foldLocationText(name), code]),
);

export function foldLocationText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en");
}

type IndexedPlace = Municipality & {
  foldName: string;
  foldDistrict: string;
  foldCountry: string;
};

const PLACES: IndexedPlace[] = DUMP.places.map(
  ([id, name, district, countryCode, latitude, longitude, population]) => {
    const country = COUNTRY_NAME.get(countryCode) ?? countryCode;
    return {
      id,
      name,
      district,
      country,
      countryCode,
      latitude,
      longitude,
      population,
      foldName: foldLocationText(name),
      foldDistrict: foldLocationText(district),
      foldCountry: foldLocationText(country),
    };
  },
);

const BY_COUNTRY = new Map<string, IndexedPlace[]>();
for (const place of PLACES) {
  const list = BY_COUNTRY.get(place.countryCode);
  if (list) list.push(place);
  else BY_COUNTRY.set(place.countryCode, [place]);
}

function toPublicPlace(place: IndexedPlace): Municipality {
  return {
    id: place.id,
    name: place.name,
    district: place.district,
    country: place.country,
    countryCode: place.countryCode,
    latitude: place.latitude,
    longitude: place.longitude,
    population: place.population,
  };
}
export const DEFAULT_COUNTRY_CODE = "PT";
export const SEARCH_LIMIT = 12;
export const GPS_MATCH_MAX_KM = 100;

export function countryCodeFromName(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (COUNTRY_NAME.has(trimmed.toUpperCase())) return trimmed.toUpperCase();
  return COUNTRY_CODE.get(foldLocationText(trimmed)) ?? null;
}

export function getCountry(code = DEFAULT_COUNTRY_CODE): CountryCatalog | null {
  const name = COUNTRY_NAME.get(code);
  const municipalities = BY_COUNTRY.get(code);
  if (!name || !municipalities?.length) return null;

  const districts = new Map<string, IndexedPlace[]>();
  for (const place of municipalities) {
    const list = districts.get(place.district);
    if (list) list.push(place);
    else districts.set(place.district, [place]);
  }

  return {
    code,
    name,
    districts: [...districts.entries()]
      .sort(([a], [b]) => a.localeCompare(b, "en"))
      .map(([districtName, items]) => ({
        name: districtName,
        municipalities: items.map(toPublicPlace),
      })),
  };
}

export function listDistricts(countryCode = DEFAULT_COUNTRY_CODE) {
  return getCountry(countryCode)?.districts.map((district) => district.name) ?? [];
}

export function listMunicipalities(
  district: string,
  countryCode = DEFAULT_COUNTRY_CODE,
): Municipality[] {
  return (
    getCountry(countryCode)?.districts.find((item) => item.name === district)
      ?.municipalities ?? []
  );
}

export function allMunicipalities(countryCode?: string): Municipality[] {
  const list = countryCode ? (BY_COUNTRY.get(countryCode) ?? []) : PLACES;
  return list.map(toPublicPlace);
}

export function getMunicipalityById(id: string): Municipality | null {
  const match = PLACES.find((place) => place.id === id);
  return match ? toPublicPlace(match) : null;
}

export function findMunicipality(
  name: string,
  district?: string,
  country?: string,
): Municipality | null {
  const needle = foldLocationText(name);
  if (!needle) return null;
  const countryCode = country ? countryCodeFromName(country) : null;
  const districtFold = district ? foldLocationText(district) : "";
  const list = countryCode ? (BY_COUNTRY.get(countryCode) ?? []) : PLACES;
  const matches = list.filter((item) => {
    if (item.foldName !== needle) return false;
    if (districtFold && item.foldDistrict !== districtFold) return false;
    return true;
  });
  return matches.length === 1 ? toPublicPlace(matches[0]) : null;
}

export function searchLocations(
  query: string,
  limit = SEARCH_LIMIT,
): Municipality[] {
  const needle = foldLocationText(query.trim());
  if (needle.length < 2) return [];

  const scored: { place: IndexedPlace; rank: number }[] = [];
  for (const place of PLACES) {
    let rank = 99;
    if (place.foldName === needle) rank = 0;
    else if (place.foldName.startsWith(needle)) rank = 1;
    else if (place.foldName.includes(needle)) rank = 2;
    else if (place.foldDistrict === needle) rank = 3;
    else if (place.foldDistrict.startsWith(needle)) rank = 4;
    else if (place.foldCountry === needle) rank = 5;
    else if (place.foldCountry.startsWith(needle)) rank = 6;
    else if (
      place.foldDistrict.includes(needle) ||
      place.foldCountry.includes(needle)
    ) {
      rank = 7;
    } else continue;
    scored.push({ place, rank });
  }

  scored.sort(
    (a, b) =>
      a.rank - b.rank ||
      (b.place.population ?? 0) - (a.place.population ?? 0) ||
      a.place.name.localeCompare(b.place.name, "en"),
  );

  const seen = new Set<string>();
  const hits: Municipality[] = [];
  for (const item of scored) {
    if (seen.has(item.place.id)) continue;
    seen.add(item.place.id);
    hits.push(toPublicPlace(item.place));
    if (hits.length >= limit) break;
  }
  return hits;
}

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

export function distanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
) {
  const earthKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;
  return 2 * earthKm * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function nearestMunicipality(
  latitude: number,
  longitude: number,
  maxKm = GPS_MATCH_MAX_KM,
): Municipality | null {
  let best: IndexedPlace | null = null;
  let bestKm = Number.POSITIVE_INFINITY;
  for (const place of PLACES) {
    const km = distanceKm(
      latitude,
      longitude,
      place.latitude,
      place.longitude,
    );
    if (km < bestKm) {
      best = place;
      bestKm = km;
    }
  }
  if (!best || bestKm > maxKm) return null;
  return toPublicPlace(best);
}
