import { createFileRoute } from "@tanstack/react-router";
import { normalizeScopes, verifyState } from "@/lib/strava/oauth";

function back(origin: string, next: string, query: string) {
  const target = new URL(`${next}?${query}`, origin);
  return Response.redirect(target, 302);
}

function deniedMessage(raw: string | null) {
  if (!raw || raw === "access_denied") return "Strava access was denied";
  const clean = raw.replace(/[^\w .:-]/g, "").slice(0, 120);
  return clean || "Strava access was denied";
}

export const Route = createFileRoute("/api/public/strava/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const origin = url.origin;
        const { hasStravaConfig, stravaEnv } = await import("@/lib/strava/env");
        if (!hasStravaConfig()) {
          return back(origin, "/profile/settings/strava", "error=Strava%20is%20not%20configured");
        }
        const state = verifyState(url.searchParams.get("state") ?? "");
        const next = state?.next ?? "/profile/settings/strava";
        if (url.searchParams.get("error")) {
          return back(
            origin,
            next,
            `error=${encodeURIComponent(deniedMessage(url.searchParams.get("error")))}`,
          );
        }

        const code = url.searchParams.get("code");
        const userId = state?.userId ?? null;
        if (!code || !userId) return back(origin, next, "error=Strava%20auth%20failed");

        const { clientId, clientSecret, apiBase } = stravaEnv();
        const tokenRes = await fetch("https://www.strava.com/oauth/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            code,
            grant_type: "authorization_code",
          }),
        });
        const tokenJson = (await tokenRes.json().catch(() => ({}))) as {
          access_token?: string;
          refresh_token?: string;
          expires_at?: number;
          athlete?: { id?: number };
          scope?: string;
          message?: string;
        };
        if (
          !tokenRes.ok ||
          !tokenJson.access_token ||
          !tokenJson.refresh_token ||
          !tokenJson.expires_at ||
          !tokenJson.athlete?.id
        ) {
          console.error(
            `strava token exchange failed [${tokenRes.status}]`,
            tokenJson.message ?? "no message",
          );
          const detail =
            typeof tokenJson.message === "string"
              ? tokenJson.message.replace(/\s+/g, " ").slice(0, 80)
              : "";
          const error = detail
            ? `Strava token exchange failed: ${detail}`
            : "Strava token exchange failed";
          return back(origin, next, `error=${encodeURIComponent(error)}`);
        }

        const { adminDb, refreshAthleteScoreAdmin } = await import("@/lib/strava/strava.server");
        const { importStravaPrs } = await import("@/lib/strava/import");
        const { encryptToken } = await import("@/lib/strava/token-crypto.server");
        const db = await adminDb();
        const scopes = normalizeScopes(tokenJson.scope || url.searchParams.get("scope"));
        const { error } = await db.from("strava_connections").upsert(
          {
            user_id: userId,
            athlete_id: tokenJson.athlete.id,
            access_token: encryptToken(tokenJson.access_token),
            refresh_token: encryptToken(tokenJson.refresh_token),
            expires_at: new Date(tokenJson.expires_at * 1000).toISOString(),
            scopes,
          },
          { onConflict: "user_id" },
        );
        if (error) {
          console.error("strava connection save failed", error.code, error.message);
          const taken = error.code === "23505" || /athlete_id/i.test(error.message ?? "");
          const message = taken
            ? "This Strava account is already linked to another PULSE profile."
            : "Could not save Strava";
          return back(origin, next, `error=${encodeURIComponent(message)}`);
        }

        try {
          await importStravaPrs(db, userId, { accessToken: tokenJson.access_token, apiBase });
          await refreshAthleteScoreAdmin(db, userId);
        } catch (importError) {
          console.error("strava import failed", importError);
        }

        const { data: profile } = await db
          .from("profiles")
          .select("onboarding_completed_at")
          .eq("id", userId)
          .maybeSingle();
        const dest = profile && profile.onboarding_completed_at === null ? "/onboarding" : next;
        return back(origin, dest, "strava=connected");
      },
    },
  },
});
