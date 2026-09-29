"use server";

import { revalidatePath } from "next/cache";
import { refreshAthleteScore } from "@/app/actions/identity";
import { requireUser } from "@/lib/auth";
import { hasStravaConfig, stravaEnv } from "@/lib/strava/env";
import { importStravaPrs } from "@/lib/strava/import";
import { getValidStravaAccessToken } from "@/lib/strava/tokens";

export async function disconnectStrava() {
  const { supabase, user } = await requireUser("/profile");
  if (!hasStravaConfig()) {
    await supabase.from("strava_connections").delete().eq("user_id", user.id);
    revalidatePath("/profile");
    return { error: null };
  }

  const { data } = await supabase
    .from("strava_connections")
    .select("access_token")
    .eq("user_id", user.id)
    .maybeSingle();

  if (data?.access_token) {
    try {
      await fetch("https://www.strava.com/oauth/deauthorize", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ access_token: data.access_token }),
      });
    } catch (error) {
      console.error("strava deauthorize failed", error);
    }
  }

  await supabase.from("strava_connections").delete().eq("user_id", user.id);
  // Keep historical PRs (source=strava) — they are imported history, not live sync.
  revalidatePath("/profile");
  return { error: null };
}

/** Manual fallback sync when webhooks are unavailable. */
export async function syncStravaNow() {
  const { supabase, user } = await requireUser("/profile");
  if (!hasStravaConfig()) return { error: "Strava is not configured." };

  const tokens = await getValidStravaAccessToken(supabase, user.id);
  if (!tokens) return { error: "Connect Strava first." };

  try {
    const { apiBase } = stravaEnv();
    await importStravaPrs(supabase, user.id, {
      accessToken: tokens.accessToken,
      apiBase,
    });
    await refreshAthleteScore(user.id, supabase);
    revalidatePath("/profile");
    return { error: null };
  } catch (error) {
    console.error("strava sync failed", error);
    return { error: "Could not sync Strava right now." };
  }
}
