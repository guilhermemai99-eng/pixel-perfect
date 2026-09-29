import { createFileRoute } from "@tanstack/react-router";

function back(popupMode: boolean, origin: string, path: string) {
  const target = new URL(path, origin).toString();
  if (!popupMode) return Response.redirect(target, 302);
  const ok = path.includes("strava=connected");
  const payload = JSON.stringify({ type: "pulse-strava", ok, target });
  const html = `<!doctype html><meta charset="utf-8"><title>Strava</title><body style="font-family:sans-serif;padding:24px">${ok ? "Connected. You can close this window." : "Could not connect Strava."}<script>
try{if(window.opener){window.opener.postMessage(${payload},${JSON.stringify(origin)});window.close();}else{location.replace(${JSON.stringify(target)});}}catch(e){location.replace(${JSON.stringify(target)});}
</script>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/public/strava/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const origin = url.origin;
        const popupMode = url.searchParams.get("popup") === "1";
        if (url.searchParams.get("error")) return back(popupMode, origin, "/profile/settings/strava?error=Strava%20access%20was%20denied");
        const { hasStravaConfig, stravaEnv } = await import("@/lib/strava/env");
        if (!hasStravaConfig()) return back(popupMode, origin, "/profile?error=Strava%20is%20not%20configured");

        const { adminDb, verifyState, refreshAthleteScoreAdmin } = await import("@/lib/strava/strava.server");
        const { importStravaPrs } = await import("@/lib/strava/import");
        const { encryptToken } = await import("@/lib/strava/token-crypto.server");
        const code = url.searchParams.get("code");
        const userId = verifyState(url.searchParams.get("state") ?? "");
        if (!code || !userId) return back(popupMode, origin, "/profile?error=Strava%20auth%20failed");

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
          return back(popupMode, origin, "/profile?error=Strava%20token%20exchange%20failed");
        }

        const db = await adminDb();
        const { error } = await db.from("strava_connections").upsert({
          user_id: userId,
          athlete_id: tokenJson.athlete.id,
          access_token: encryptToken(tokenJson.access_token),
          refresh_token: encryptToken(tokenJson.refresh_token),
          expires_at: new Date(tokenJson.expires_at * 1000).toISOString(),
          scopes: url.searchParams.get("scope"),
        });
        if (error) {
          console.error("strava connection save failed", error);
          return back(popupMode, origin, "/profile?error=Could%20not%20save%20Strava");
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
        return back(popupMode, origin, dest);
      },
    },
  },
});
