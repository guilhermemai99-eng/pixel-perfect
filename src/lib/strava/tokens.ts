import type { StravaDb } from "@/lib/strava/client";
import { stravaEnv } from "@/lib/strava/env";
import { decryptToken, encryptToken } from "@/lib/strava/token-crypto.server";

type ConnectionRow = {
  user_id: string;
  athlete_id: number;
  access_token: string;
  refresh_token: string;
  expires_at: string;
  scopes: string | null;
};

/** Return a valid access token, refreshing when within 2 minutes of expiry. */
export async function getValidStravaAccessToken(
  supabase: StravaDb,
  userId: string,
  opts?: { force?: boolean },
): Promise<{ accessToken: string; connection: ConnectionRow } | null> {
  const { data } = await supabase
    .from("strava_connections")
    .select(
      "user_id, athlete_id, access_token, refresh_token, expires_at, scopes",
    )
    .eq("user_id", userId)
    .maybeSingle();

  if (!data) return null;

  const row = data as unknown as ConnectionRow;
  const connection: ConnectionRow = {
    ...row,
    access_token: decryptToken(row.access_token),
    refresh_token: decryptToken(row.refresh_token),
  };
  const expiresAt = new Date(connection.expires_at).getTime();
  if (!opts?.force && expiresAt - Date.now() > 120_000) {
    return { accessToken: connection.access_token, connection };
  }

  const { clientId, clientSecret } = stravaEnv();
  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: connection.refresh_token,
    }),
  });
  const json = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_at?: number;
    message?: string;
  };

  if (!res.ok || !json.access_token || !json.expires_at) {
    console.error("strava refresh failed", json.message || json);
    return null;
  }

  const patch = {
    access_token: json.access_token,
    refresh_token: json.refresh_token || connection.refresh_token,
    expires_at: new Date(json.expires_at * 1000).toISOString(),
  };
  await supabase
    .from("strava_connections")
    .update({
      access_token: encryptToken(patch.access_token),
      refresh_token: encryptToken(patch.refresh_token),
      expires_at: patch.expires_at,
    })
    .eq("user_id", userId);

  return {
    accessToken: json.access_token,
    connection: { ...connection, ...patch },
  };
}

export async function findUserIdByAthleteId(
  supabase: StravaDb,
  athleteId: number,
) {
  const { data } = await supabase
    .from("strava_connections")
    .select("user_id")
    .eq("athlete_id", athleteId)
    .maybeSingle();
  const userId = data?.user_id;
  return typeof userId === "string" ? userId : null;
}
