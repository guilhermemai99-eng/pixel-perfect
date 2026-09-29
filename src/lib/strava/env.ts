function clean(value: string | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export function hasStravaConfig() {
  return Boolean(
    clean(process.env["STRAVA_CLIENT_ID"]) &&
      clean(process.env["STRAVA_CLIENT_SECRET"]),
  );
}

export function stravaEnv() {
  const clientId = clean(process.env["STRAVA_CLIENT_ID"]);
  const clientSecret = clean(process.env["STRAVA_CLIENT_SECRET"]);
  const apiBase =
    clean(process.env["STRAVA_API_BASE"]) || "https://www.strava.com/api/v3";
  if (!clientId || !clientSecret) {
    throw new Error("Missing STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET.");
  }
  return { clientId, clientSecret, apiBase };
}

/** Read-only activity scope — no write. */
export const STRAVA_SCOPES = "read,activity:read_all";
