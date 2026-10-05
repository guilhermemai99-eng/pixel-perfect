import { PageHeader } from "@/app/components/page-header";
import { ensureProfile, requireUser } from "@/lib/auth";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";
import { getStravaConfigured, getStravaStatus } from "@/lib/strava.functions";
import { redirect } from "next/navigation";
import { OnboardingFlow } from "./onboarding-flow";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; strava?: string }>;
}) {
  const params = await searchParams;
  if (!hasPublicSupabaseEnv()) {
    redirect("/signup");
  }
  const { supabase, user } = await requireUser("/onboarding");
  const profile = await ensureProfile(supabase, user);

  const { data } = await supabase
    .from("profiles")
    .select(
      "id, display_name, handle, avatar_path, location_name, experience_band, typical_distance, typical_pace_seconds, running_tags, is_public, onboarding_step, onboarding_completed_at",
    )
    .eq("id", user.id)
    .maybeSingle();

  if (data?.onboarding_completed_at) {
    redirect("/profile");
  }

  const strava = await getStravaStatus().catch(() => null);

  return (
    <>
      <PageHeader variant="brand" />
      <OnboardingFlow
        profile={{
          id: profile.id,
          display_name: data?.display_name ?? profile.display_name,
          handle: data?.handle ?? profile.handle,
          avatar_path: data?.avatar_path ?? null,
          location_name: data?.location_name ?? null,
          experience_band: data?.experience_band ?? null,
          typical_distance: data?.typical_distance ?? null,
          typical_pace_seconds: data?.typical_pace_seconds ?? null,
          running_tags: data?.running_tags ?? [],
          is_public: data?.is_public ?? true,
          onboarding_step: data?.onboarding_step ?? null,
        }}
        stravaConfigured={strava?.configured ?? (await getStravaConfigured().catch(() => false))}
        stravaConnected={Boolean(strava?.connection)}
        stravaCanRead={strava?.connection?.canReadActivities ?? false}
        initialError={params.error ?? null}
        justConnected={params.strava === "connected"}
      />
    </>
  );
}
