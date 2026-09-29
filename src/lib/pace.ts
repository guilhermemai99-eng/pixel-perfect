export const PACE_MIN_SECONDS = 3 * 60 + 30;
export const PACE_MAX_SECONDS = 8 * 60;
export const PACE_STEP_SECONDS = 5;
export const PACE_DEFAULT_MIN_SECONDS = 5 * 60 + 20;
export const PACE_DEFAULT_MAX_SECONDS = 5 * 60 + 55;

export function formatPace(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatPaceBand(
  minSecondsPerKm: number,
  maxSecondsPerKm: number,
): string {
  return `${formatPace(minSecondsPerKm)}–${formatPace(maxSecondsPerKm)}`;
}

export function formatPaceBandPerKm(
  minSecondsPerKm: number,
  maxSecondsPerKm: number,
): string {
  return `${formatPaceBand(minSecondsPerKm, maxSecondsPerKm)}/km`;
}

export function formatPaceValue(secondsPerKm: number): string {
  return `${formatPace(secondsPerKm)} /km`;
}

export function formatDistanceKm(distanceM: number): string {
  const km = distanceM / 1000;
  return Number.isInteger(km) ? `${km} km` : `${km.toFixed(1)} km`;
}

export function snapPaceSeconds(value: number): number {
  if (!Number.isFinite(value)) return PACE_MIN_SECONDS;
  const snapped = Math.round(value / PACE_STEP_SECONDS) * PACE_STEP_SECONDS;
  return Math.min(PACE_MAX_SECONDS, Math.max(PACE_MIN_SECONDS, snapped));
}

export function constrainPaceRange(
  minSeconds: number,
  maxSeconds: number,
  edited: "min" | "max" = "min",
): { min: number; max: number } {
  const min = snapPaceSeconds(minSeconds);
  const max = snapPaceSeconds(maxSeconds);
  if (min <= max) return { min, max };
  if (edited === "min") return { min: max, max };
  return { min, max: min };
}

export function paceSecondsToPercent(seconds: number): number {
  const span = PACE_MAX_SECONDS - PACE_MIN_SECONDS;
  return (snapPaceSeconds(seconds) - PACE_MIN_SECONDS) / span;
}

export function percentToPaceSeconds(percent: number): number {
  const clamped = Math.min(1, Math.max(0, percent));
  const span = PACE_MAX_SECONDS - PACE_MIN_SECONDS;
  return snapPaceSeconds(PACE_MIN_SECONDS + clamped * span);
}

export function parsePaceSecondsValue(raw: string | number): number {
  const value = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error("Pace must be a positive number of seconds per km");
  }
  return snapPaceSeconds(value);
}

export function spokenPace(secondsPerKm: number): string {
  const safe = snapPaceSeconds(secondsPerKm);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  const minutePart =
    minutes === 1 ? "1 minute" : `${minutes} minutes`;
  const secondPart =
    seconds === 0
      ? ""
      : seconds === 1
        ? " 1 second"
        : ` ${seconds} seconds`;
  return `${minutePart}${secondPart} per kilometer`;
}
