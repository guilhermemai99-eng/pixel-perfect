import { createFileRoute } from "@tanstack/react-router";

function back(origin: string, path: string) {
  return Response.redirect(new URL(path, origin).toString(), 302);
}

export const Route = createFileRoute("/api/public/strava/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const origin = url.origin;
        const { hasStravaConfig, stravaEnv } = await import("@/lib/strava/env");
        if (!hasStravaConfig()) return back(origin, "/profile?error=Strava%20is%20not%20configured");

        const { adminDb, verifyState, refreshAthleteScoreAdmin } = await import("@/lib/strava/strava.server");
        const { importStravaPrs } = await import("@/lib/strava/import");
        const code = url.searchParams.get("code");
        const userId = verifyState(url.searchParams.get("state") ?? "");
        if (!code || !userId) return back(origin, "/profile?error=Strava%20auth%20failed");

        const { clientId, clientSecret, apiBase } = stravaEnv();
        const tokenRes = await fetch("https://www.strava.com/oauth/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code, grant_type: "authorization_code" }),
        });
        const tokenJson = (await tokenRes.json()) as {
          access_token?: string;
          refresh_token?: string;
          expires_at?: number;
          athlete?: { id?: number };
          message?: string;
        };
        if (!tokenRes.ok || !tokenJson.access_token || !tokenJson.refresh_token || !tokenJson.expires_at || !tokenJson.athlete?.id) {
          console.error(`strava token exchange failed [${tokenRes.status}]`, tokenJson.message || tokenJson);
          return back(origin, "/profile?error=Strava%20token%20exchange%20failed");
        }

        const db = await adminDb();
        const { error } = await db.from("strava_connections").upsert({
          user_id: userId,
          athlete_id: tokenJson.athlete.id,
          access_token: tokenJson.access_token,
          refresh_token: tokenJson.refresh_token,
          expires_at: new Date(tokenJson.expires_at * 1000).toISOString(),
          scopes: url.searchParams.get("scope"),
        });
        if (error) {
          console.error("strava connection save failed", error);
          return back(origin, "/profile?error=Could%20not%20save%20Strava");
        }

        try {
          await importStravaPrs(db, userId, { accessToken: tokenJson.access_token, apiBase });
          await refreshAthleteScoreAdmin(db, userId);
        } catch (importError) {
          console.error("strava import failed", importError);
        }

        const { data: profile } = await db.from("profiles").select("onboarding_completed_at").eq("id", userId).maybeSingle();
        const dest =
          profile && profile.onboarding_completed_at === null
            ? "/onboarding?strava=connected"
            : "/profile/settings/strava?strava=connected";
        return back(origin, dest);
      },
    },
  },
});
