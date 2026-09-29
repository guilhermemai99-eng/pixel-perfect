import { createFileRoute } from "@tanstack/react-router";

/** Strava webhook verification (GET) + activity event receiver (POST). */
export const Route = createFileRoute("/api/public/strava/webhook")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const expected = (process.env["STRAVA_WEBHOOK_VERIFY_TOKEN"] ?? "").trim();
        const challenge = url.searchParams.get("hub.challenge");
        if (url.searchParams.get("hub.mode") === "subscribe" && expected && url.searchParams.get("hub.verify_token") === expected && challenge) {
          return Response.json({ "hub.challenge": challenge });
        }
        return Response.json({ error: "Forbidden" }, { status: 403 });
      },
      POST: async ({ request }) => {
        try {
          const { hasStravaConfig, stravaEnv } = await import("@/lib/strava/env");
          if (!hasStravaConfig()) return Response.json({ ok: true });
          const body = (await request.json()) as { object_type?: string; aspect_type?: string; object_id?: number; owner_id?: number };
          if (
            body.object_type !== "activity" ||
            typeof body.owner_id !== "number" ||
            !["create", "update", "delete"].includes(String(body.aspect_type))
          ) {
            return Response.json({ ok: true });
          }
          const { adminDb, refreshAthleteScoreAdmin } = await import("@/lib/strava/strava.server");
          const { findUserIdByAthleteId, getValidStravaAccessToken } = await import("@/lib/strava/tokens");
          const { importStravaPrs } = await import("@/lib/strava/import");
          const db = await adminDb();
          const userId = await findUserIdByAthleteId(db, body.owner_id);
          if (!userId) return Response.json({ ok: true });
          if (body.aspect_type === "delete" && typeof body.object_id === "number") {
            await db.from("strava_activities").delete().eq("id", body.object_id).eq("user_id", userId);
            await refreshAthleteScoreAdmin(db, userId);
            return Response.json({ ok: true });
          }
          // Never trust the event body: re-read activities from Strava with the stored token.
          const tokens = await getValidStravaAccessToken(db, userId);
          if (!tokens) return Response.json({ ok: true });
          await importStravaPrs(db, userId, { accessToken: tokens.accessToken, apiBase: stravaEnv().apiBase });
          await refreshAthleteScoreAdmin(db, userId);
        } catch (error) {
          console.error("strava webhook failed", error);
        }
        return Response.json({ ok: true });
      },
    },
  },
});
