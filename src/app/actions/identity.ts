"use server";

import { revalidatePath } from "next/cache";
import { ensureProfile, requireUser } from "@/lib/auth";
import {
  computeAthleteScore,
  type PrDistance,
  PR_DISTANCES,
  parsePrTime,
} from "@/lib/athlete-score";
import {
  ONBOARDING_DISTANCES,
  ONBOARDING_EXPERIENCE,
  ONBOARDING_TAGS,
} from "@/lib/onboarding-options";

export type OnboardingPayload = {
  step?: string;
  display_name?: string;
  handle?: string;
  location_name?: string | null;
  experience_band?: string | null;
  typical_distance?: string | null;
  typical_pace_seconds?: number | null;
  running_tags?: string[];
  is_public?: boolean;
  complete?: boolean;
};

function normalizeHandle(raw: string) {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 30);
}

export async function saveOnboarding(payload: OnboardingPayload) {
  const { supabase, user } = await requireUser("/onboarding");
  await ensureProfile(supabase, user);

  const patch: Record<string, unknown> = {};
  if (payload.step) patch.onboarding_step = payload.step;
  if (typeof payload.display_name === "string") {
    const name = payload.display_name.trim();
    if (!name) return { error: "Name is required." };
    patch.display_name = name;
  }
  if (typeof payload.handle === "string") {
    const handle = normalizeHandle(payload.handle);
    if (handle.length < 3) return { error: "Username needs at least 3 characters." };
    const { data: taken } = await supabase
      .from("profiles")
      .select("id")
      .eq("handle", handle)
      .neq("id", user.id)
      .maybeSingle();
    if (taken) return { error: "That @ is taken." };
    patch.handle = handle;
  }
  if (payload.location_name !== undefined) {
    patch.location_name = payload.location_name?.trim() || null;
  }
  if (payload.experience_band !== undefined) {
    if (
      payload.experience_band &&
      !(ONBOARDING_EXPERIENCE as readonly string[]).includes(
        payload.experience_band,
      )
    ) {
      return { error: "Pick a valid experience." };
    }
    patch.experience_band = payload.experience_band;
  }
  if (payload.typical_distance !== undefined) {
    if (
      payload.typical_distance &&
      !(ONBOARDING_DISTANCES as readonly string[]).includes(
        payload.typical_distance,
      )
    ) {
      return { error: "Pick a valid distance." };
    }
    patch.typical_distance = payload.typical_distance;
  }
  if (payload.typical_pace_seconds !== undefined) {
    patch.typical_pace_seconds = payload.typical_pace_seconds;
  }
  if (payload.running_tags) {
    patch.running_tags = payload.running_tags.filter((tag) =>
      (ONBOARDING_TAGS as readonly string[]).includes(tag),
    );
  }
  if (typeof payload.is_public === "boolean") {
    patch.is_public = payload.is_public;
  }
  if (payload.complete) {
    patch.onboarding_completed_at = new Date().toISOString();
    patch.onboarding_step = "done";
  }

  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/profile");
  revalidatePath("/onboarding");
  return { error: null };
}

export async function checkHandleAvailable(handleRaw: string) {
  const { supabase, user } = await requireUser("/onboarding");
  const handle = normalizeHandle(handleRaw);
  if (handle.length < 3) return { available: false, handle, error: "Too short." };
  const { data } = await supabase
    .from("profiles")
    .select("id")
    .eq("handle", handle)
    .neq("id", user.id)
    .maybeSingle();
  return { available: !data, handle, error: null as string | null };
}

export async function upsertManualPr(distanceKey: string, timeRaw: string) {
  const { supabase, user } = await requireUser("/profile");
  if (!(PR_DISTANCES as readonly string[]).includes(distanceKey)) {
    return { error: "Unknown distance." };
  }
  const time = parsePrTime(timeRaw);
  if (!time) return { error: "Use m:ss or h:mm:ss." };

  const { error } = await supabase.from("running_prs").upsert(
    {
      user_id: user.id,
      distance_key: distanceKey as PrDistance,
      time_seconds: time,
      recorded_at: new Date().toISOString().slice(0, 10),
      source: "manual",
    },
    { onConflict: "user_id,distance_key" },
  );
  if (error) return { error: error.message };

  await refreshAthleteScore(user.id, supabase);
  revalidatePath("/profile");
  return { error: null };
}

export async function setProfilePrivacy(isPublic: boolean) {
  const { supabase, user } = await requireUser("/profile");
  const { error } = await supabase
    .from("profiles")
    .update({ is_public: isPublic })
    .eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/profile");
  revalidatePath(`/u`);
  return { error: null };
}

export async function refreshAthleteScore(
  userId: string,
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
) {
  const { data } = await supabase
    .from("running_prs")
    .select("distance_key, time_seconds")
    .eq("user_id", userId);
  const result = computeAthleteScore(
    (data ?? []).map((row) => ({
      distanceKey: row.distance_key as PrDistance,
      timeSeconds: Number(row.time_seconds),
    })),
  );
  await supabase
    .from("profiles")
    .update({
      athlete_score: result.score,
      athlete_score_updated_at: new Date().toISOString(),
    })
    .eq("id", userId);
  return result;
}

