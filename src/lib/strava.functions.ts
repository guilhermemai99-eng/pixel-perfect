import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { STRAVA_SCOPES, hasStravaConfig, stravaEnv } from "@/lib/strava/env";
import {
  hasActivityScope,
  safeStravaReturn,
  signState,
  stravaCallbackOrigin,
} from "@/lib/strava/oauth";

function stravaSyncError(error: unknown, scopes: string | null) {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("Inactive")) {
    return "The PULSE app on Strava is inactive. The app owner needs to reactivate it in Strava's API settings.";
  }
  if (message.includes("Strava activities 401") || message.includes("Strava activities 403")) {
    if (!hasActivityScope(scopes)) {
      return "Strava needs permission to read your activities. Reauthorize the connection below.";
    }
    return "Strava refused the request. Try again in a moment.";
  }
  return "Could not sync Strava right now.";
}

export const getStravaConfigured = createServerFn({ method: "GET" }).handler(async () =>
  hasStravaConfig(),
);

export const getStravaStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { adminDb } = await import("@/lib/strava/strava.server");
    const db = await adminDb();
    const { data } = await db
      .from("strava_connections")
      .select("athlete_id, updated_at, scopes")
      .eq("user_id", context.userId)
      .maybeSingle();
    const scopes = data ? ((data.scopes as string | null) ?? null) : null;
    return {
      configured: hasStravaConfig(),
      connection: data
        ? {
            athlete_id: Number(data.athlete_id),
            updated_at: String(data.updated_at),
            scopes,
            canReadActivities: hasActivityScope(scopes),
          }
        : null,
    };
  });

export const startStravaConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { origin: string; next?: string }) => {
    const url = new URL(data.origin);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !local) throw new Error("Invalid origin");
    return { origin: url.origin, next: safeStravaReturn(data.next) };
  })
  .handler(async ({ data, context }) => {
    if (!hasStravaConfig()) return { url: null, error: "Strava is not configured." };
    const { clientId } = stravaEnv();
    const url = new URL("https://www.strava.com/oauth/authorize");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("response_type", "code");
    const cbOrigin = stravaCallbackOrigin(data.origin);
    url.searchParams.set("redirect_uri", `${cbOrigin}/api/public/strava/callback`);
    // Always show consent so an existing read-only connection can grant activity access.
    url.searchParams.set("approval_prompt", "force");
    url.searchParams.set("scope", STRAVA_SCOPES);
    url.searchParams.set("state", signState(context.userId, data.next));
    return { url: url.toString(), error: null };
  });

export const disconnectStravaFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { adminDb } = await import("@/lib/strava/strava.server");
    const db = await adminDb();
    const { data } = await db
      .from("strava_connections")
      .select("access_token")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (data?.access_token) {
      const { decryptToken } = await import("@/lib/strava/token-crypto.server");
      try {
        await fetch("https://www.strava.com/oauth/deauthorize", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ access_token: decryptToken(String(data.access_token)) }),
        });
      } catch (error) {
        console.error("strava deauthorize failed", error);
      }
    }
    await db.from("strava_connections").delete().eq("user_id", context.userId);
    return { error: null as string | null };
  });

export const syncStravaFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!hasStravaConfig()) return { error: "Strava is not configured." as string | null };
    const { adminDb, refreshAthleteScoreAdmin } = await import("@/lib/strava/strava.server");
    const { getValidStravaAccessToken } = await import("@/lib/strava/tokens");
    const { importStravaPrs } = await import("@/lib/strava/import");
    const db = await adminDb();
    let tokens = await getValidStravaAccessToken(db, context.userId);
    if (!tokens) {
      const { data: row } = await db
        .from("strava_connections")
        .select("user_id")
        .eq("user_id", context.userId)
        .maybeSingle();
      return { error: row ? "Strava needs to be connected again." : "Connect Strava first." };
    }
    const runImport = (accessToken: string) =>
      importStravaPrs(db, context.userId, { accessToken, apiBase: stravaEnv().apiBase });
    try {
      await runImport(tokens.accessToken);
      await refreshAthleteScoreAdmin(db, context.userId);
      return { error: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const refused =
        message.includes("Strava activities 401") || message.includes("Strava activities 403");
      if (refused) {
        const refreshed = await getValidStravaAccessToken(db, context.userId, { force: true });
        if (refreshed) {
          tokens = refreshed;
          try {
            await runImport(tokens.accessToken);
            await refreshAthleteScoreAdmin(db, context.userId);
            return { error: null };
          } catch (retryError) {
            console.error("strava sync failed", retryError);
            return { error: stravaSyncError(retryError, tokens.connection.scopes) };
          }
        }
      }
      console.error("strava sync failed", error);
      return { error: stravaSyncError(error, tokens.connection.scopes) };
    }
  });
