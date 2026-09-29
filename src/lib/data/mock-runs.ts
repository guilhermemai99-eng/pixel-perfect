import type { AvatarFace } from "@/lib/avatar";
import type { JoinableRun } from "@/lib/runs";

/** Hours from now → ISO, stable enough for demo UI. */
function hoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

export type DemoFace = AvatarFace;

export type DemoRun = JoinableRun & {
  faces: DemoFace[];
  vibe?: string;
};

/**
 * Realistic joinable-run demos for offline / empty backend.
 * Same shape as live JoinableRun so Home/Discover can swap sources.
 */
export const DEMO_RUNS: DemoRun[] = [
  {
    id: "demo-sunrise-10",
    title: "Sunrise river loop",
    location_name: "Porto, Porto, Portugal",
    location_type: "selected",
    country: "Portugal",
    district: "Porto",
    municipality: "Porto",
    latitude: 41.1496,
    longitude: -8.611,
    meeting_point: "Ribeira — by the steps",
    starts_at: hoursFromNow(14),
    distance_m: 10000,
    pace_min_seconds_per_km: 330,
    pace_max_seconds_per_km: 360,
    organizer_name: "Marta R.",
    going_count: 7,
    vibe: "Easy social",
    faces: [
      { userId: "d1", displayName: "Marta R.", avatarPath: null },
      { userId: "d2", displayName: "João P.", avatarPath: null },
      { userId: "d3", displayName: "Ana C.", avatarPath: null },
    ],
  },
  {
    id: "demo-tempo-8",
    title: "Tuesday tempo",
    location_name: "Espinho, Aveiro, Portugal",
    location_type: "selected",
    country: "Portugal",
    district: "Aveiro",
    municipality: "Espinho",
    latitude: 41.007,
    longitude: -8.641,
    meeting_point: "Promenade — south end",
    starts_at: hoursFromNow(28),
    distance_m: 8000,
    pace_min_seconds_per_km: 285,
    pace_max_seconds_per_km: 310,
    organizer_name: "Guilherme",
    going_count: 4,
    vibe: "Tempo",
    faces: [
      { userId: "d4", displayName: "Guilherme", avatarPath: null },
      { userId: "d5", displayName: "Rita S.", avatarPath: null },
      { userId: "d6", displayName: "Nuno", avatarPath: null },
    ],
  },
  {
    id: "demo-long-21",
    title: "Long & chatty",
    location_name: "Vila Nova de Gaia, Porto, Portugal",
    location_type: "selected",
    country: "Portugal",
    district: "Porto",
    municipality: "Vila Nova de Gaia",
    latitude: 41.1239,
    longitude: -8.6118,
    meeting_point: "Jardim do Morro — viewpoint",
    starts_at: hoursFromNow(52),
    distance_m: 21000,
    pace_min_seconds_per_km: 345,
    pace_max_seconds_per_km: 390,
    organizer_name: "Clara M.",
    going_count: 11,
    vibe: "Long run",
    faces: [
      { userId: "d7", displayName: "Clara M.", avatarPath: null },
      { userId: "d8", displayName: "Tiago", avatarPath: null },
      { userId: "d9", displayName: "Sofia L.", avatarPath: null },
    ],
  },
];
