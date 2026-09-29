import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { onboardingIncomplete } from "@/lib/onboarding";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

const PROFILE_BASE =
  "id, handle, display_name, bio, location_name, avatar_path";
const PROFILE_IDENTITY =
  `${PROFILE_BASE}, is_public, onboarding_step, onboarding_completed_at, experience_band, typical_distance, typical_pace_seconds, running_tags, athlete_score, athlete_score_updated_at`;

export type ProfileRow = {
  id: string;
  handle: string;
  display_name: string;
  bio: string | null;
  location_name: string | null;
  avatar_path: string | null;
  is_public?: boolean;
  onboarding_step?: string | null;
  onboarding_completed_at?: string | null;
  experience_band?: string | null;
  typical_distance?: string | null;
  typical_pace_seconds?: number | null;
  running_tags?: string[] | null;
  athlete_score?: number | null;
  athlete_score_updated_at?: string | null;
};

export async function getUser() {
  const supabase = await createClient();
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return { supabase, user };
  } catch (error) {
    console.error("getUser failed", error);
    return { supabase, user: null };
  }
}

export async function requireUser(nextPath?: string) {
  const session = await getUser();
  if (!session.user) {
    redirect(`/login?next=${encodeURIComponent(safeNext(nextPath))}`);
  }
  return { supabase: session.supabase, user: session.user };
}

async function selectProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
  const full = await supabase
    .from("profiles")
    .select(PROFILE_IDENTITY)
    .eq("id", userId)
    .maybeSingle();
  if (!full.error && full.data) return full.data as ProfileRow;

  const base = await supabase
    .from("profiles")
    .select(PROFILE_BASE)
    .eq("id", userId)
    .maybeSingle();
  return (base.data as ProfileRow | null) ?? null;
}

export async function ensureProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  user: User,
): Promise<ProfileRow> {
  const existing = await selectProfile(supabase, user.id);
  if (existing) return existing;

  const handle = `r${user.id.replace(/-/g, "").slice(0, 12)}`;
  const display_name =
    (typeof user.user_metadata?.display_name === "string" &&
      user.user_metadata.display_name.trim()) ||
    user.email?.split("@")[0] ||
    "Runner";

  const fallback: ProfileRow = {
    id: user.id,
    handle,
    display_name,
    bio: null,
    location_name: null,
    avatar_path: null,
    is_public: true,
    onboarding_step: "intro",
    onboarding_completed_at: null,
    experience_band: null,
    typical_distance: null,
    typical_pace_seconds: null,
    running_tags: [],
    athlete_score: null,
    athlete_score_updated_at: null,
  };

  const withIdentity = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      handle,
      display_name,
      onboarding_step: "intro",
    })
    .select(PROFILE_IDENTITY)
    .single();

  if (!withIdentity.error && withIdentity.data) {
    return withIdentity.data as ProfileRow;
  }

  // Pre-migration fallback — columns may not exist yet.
  const basic = await supabase
    .from("profiles")
    .insert({ id: user.id, handle, display_name })
    .select(PROFILE_BASE)
    .single();

  if (basic.error) {
    const retry = await selectProfile(supabase, user.id);
    if (retry) return retry;
    return fallback;
  }

  return (basic.data as ProfileRow) ?? fallback;
}

/** Redirect signed-in users who have not finished identity onboarding. */
export async function requireCompletedOnboarding(nextPath = "/") {
  const { supabase, user } = await requireUser(nextPath);
  const profile = await ensureProfile(supabase, user);
  if (onboardingIncomplete(profile)) {
    redirect("/onboarding");
  }
  return { supabase, user, profile };
}
