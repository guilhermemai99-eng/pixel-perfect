export function parsePaceBand(raw: string): {
  min: number;
  max: number;
} {
  const match = raw
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*[–\-]\s*(\d{1,2}):(\d{2})/);
  if (!match) {
    throw new Error("Pace band must look like 5:30–6:00");
  }
  const min = Number(match[1]) * 60 + Number(match[2]);
  const max = Number(match[3]) * 60 + Number(match[4]);
  if (min <= 0 || max <= 0 || min > max) {
    throw new Error("Pace min must be less than or equal to pace max");
  }
  return { min, max };
}

export function kmToMeters(raw: string): number {
  const km = Number(raw.replace(",", "."));
  if (!Number.isFinite(km) || km <= 0) {
    throw new Error("Distance must be a positive number of km");
  }
  return Math.round(km * 1000);
}

export function metersToKmInput(distanceM: number) {
  const km = distanceM / 1000;
  return Number.isInteger(km) ? String(km) : String(km);
}

export function isoToDateTimeInputs(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { start_date: "", start_time: "" };
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return {
    start_date: `${year}-${month}-${day}`,
    start_time: `${hour}:${minute}`,
  };
}
