import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { STRAVA_SCOPES, hasStravaConfig, stravaEnv } from "@/lib/strava/env";

export const getStravaConfigured = createServerFn({ method: "GET" }).handler(async () => hasStravaConfig());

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
            canReadActivities: Boolean(
              scopes?.split(",").some((scope) =>
                ["activity:read", "activity:read_all"].includes(scope.trim()),
              ),
            ),
          }
        : null,
    };
  });

export const startStravaConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { origin: string; popup?: boolean }) => {
    const url = new URL(data.origin);
    if (url.protocol !== "https:" && url.hostname !== "localhost") throw new Error("Invalid origin");
    return { origin: url.origin, popup: Boolean(data.popup) };
  })
  .handler(async ({ data, context }) => {
    if (!hasStravaConfig()) return { url: null, error: "Strava is not configured." };
    const { signState } = await import("@/lib/strava/strava.server");
    const { clientId } = stravaEnv();
    const url = new URL("https://www.strava.com/oauth/authorize");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("response_type", "code");
    const cbOrigin = new URL(data.origin).hostname === "localhost" ? data.origin : "https://pixel-perfect-view-7937.lovable.app";
    url.searchParams.set("redirect_uri", `${cbOrigin}/api/public/strava/callback${data.popup ? "?popup=1" : ""}`);
    // Always show consent so an existing read-only connection can grant activity access.
    url.searchParams.set("approval_prompt", "force");
    url.searchParams.set("scope", STRAVA_SCOPES);
    url.searchParams.set("state", signState(context.userId));
    return { url: url.toString(), error: null };
  });

export const disconnectStravaFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { adminDb } = await import("@/lib/strava/strava.server");
    const db = await adminDb();
    const { data } = await db.from("strava_connections").select("access_token").eq("user_id", context.userId).maybeSingle();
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
    const tokens = await getValidStravaAccessToken(db, context.userId);
    if (!tokens) return { error: "Connect Strava first." };
    try {
      await importStravaPrs(db, context.userId, { accessToken: tokens.accessToken, apiBase: stravaEnv().apiBase });
      await refreshAthleteScoreAdmin(db, context.userId);
      return { error: null };
    } catch (error) {
      console.error("strava sync failed", error);
      const message = error instanceof Error ? error.message : "";
      if (message.includes("Strava activities 403")) {
        if (message.includes("Inactive")) {
          return { error: "The PULSE app on Strava is inactive. The app owner needs to reactivate it in Strava's API settings." };
        }
        const scopes = tokens.connection.scopes ?? "";
        const hasActivity = scopes.split(",").some((s) => ["activity:read", "activity:read_all"].includes(s.trim()));
        if (!hasActivity) {
          return { error: "Strava needs permission to read your activities. Reauthorize the connection below." };
        }
        return { error: "Strava refused the request. Try again in a moment." };
      }
      return { error: "Could not sync Strava right now." };
    }
  });
