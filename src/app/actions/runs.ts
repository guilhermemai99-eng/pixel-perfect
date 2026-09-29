"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ensureProfile, requireUser } from "@/lib/auth";
import { parseRunFields, runLocationColumns } from "@/lib/parse-run";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";

function fieldsFromForm(formData: FormData) {
  return {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    location_name: String(formData.get("location_name") ?? ""),
    location_type: String(formData.get("location_type") ?? ""),
    country: String(formData.get("country") ?? ""),
    district: String(formData.get("district") ?? ""),
    municipality: String(formData.get("municipality") ?? ""),
    latitude: String(formData.get("latitude") ?? ""),
    longitude: String(formData.get("longitude") ?? ""),
    meeting_point: String(formData.get("meeting_point") ?? ""),
    start_date: String(formData.get("start_date") ?? ""),
    start_time: String(formData.get("start_time") ?? ""),
    distance_km: String(formData.get("distance_km") ?? ""),
    pace: String(formData.get("pace") ?? ""),
    minPaceSeconds: String(formData.get("minPaceSeconds") ?? ""),
    maxPaceSeconds: String(formData.get("maxPaceSeconds") ?? ""),
  };
}

function revalidateRunSurfaces(runId: string) {
  revalidatePath("/");
  revalidatePath("/discover");
  revalidatePath("/profile");
  revalidatePath(`/runs/${runId}`);
  revalidatePath(`/runs/${runId}/edit`);
}

export async function createRun(formData: FormData) {
  if (!hasPublicSupabaseEnv()) {
    redirect(
      `/runs/new?error=${encodeURIComponent(
        "Could not create the run. Try again.",
      )}`,
    );
  }

  const { supabase, user } = await requireUser("/runs/new");
  await ensureProfile(supabase, user);

  let fields;
  try {
    fields = parseRunFields(fieldsFromForm(formData), new Date(), {
      allowLegacyLocation: false,
    });
  } catch (error) {
    redirect(
      `/runs/new?error=${encodeURIComponent((error as Error).message)}`,
    );
  }

  const { data, error } = await supabase
    .from("social_runs")
    .insert({
      host_id: user.id,
      title: fields.title,
      description: fields.description,
      starts_at: fields.starts_at.toISOString(),
      ...runLocationColumns(fields),
      meeting_point: fields.meeting_point,
      distance_m: fields.distance_m,
      pace_min_seconds_per_km: fields.pace.min,
      pace_max_seconds_per_km: fields.pace.max,
      status: "scheduled",
    })
    .select("id")
    .single();

  if (error || !data) {
    redirect(
      `/runs/new?error=${encodeURIComponent(error?.message ?? "Could not create the run.")}`,
    );
  }

  revalidateRunSurfaces(data.id);
  redirect(`/runs/${data.id}`);
}

export async function updateRun(formData: FormData) {
  const runId = String(formData.get("run_id") ?? "").trim();
  const fail = (message: string): never =>
    redirect(
      `/runs/${runId || "missing"}/edit?error=${encodeURIComponent(message)}`,
    );

  if (!runId) fail("Run not found.");
  if (!hasPublicSupabaseEnv()) fail("Could not save the run. Try again.");

  const { supabase, user } = await requireUser(`/runs/${runId}/edit`);
  await ensureProfile(supabase, user);

  const { data: existing, error: loadError } = await supabase
    .from("social_runs")
    .select("id, host_id, status")
    .eq("id", runId)
    .maybeSingle();

  if (loadError || !existing) {
    fail("Run not found.");
    return;
  }
  if (existing.host_id !== user.id) {
    fail("Only the organizer can edit this run.");
    return;
  }
  if (existing.status !== "scheduled") {
    fail("This run can no longer be edited.");
    return;
  }

  let fields: ReturnType<typeof parseRunFields>;
  try {
    fields = parseRunFields(fieldsFromForm(formData));
  } catch (error) {
    fail((error as Error).message);
    return;
  }

  const { error } = await supabase
    .from("social_runs")
    .update({
      title: fields.title,
      description: fields.description,
      starts_at: fields.starts_at.toISOString(),
      ...runLocationColumns(fields),
      meeting_point: fields.meeting_point,
      distance_m: fields.distance_m,
      pace_min_seconds_per_km: fields.pace.min,
      pace_max_seconds_per_km: fields.pace.max,
    })
    .eq("id", runId)
    .eq("host_id", user.id);

  if (error) fail(error.message);

  revalidateRunSurfaces(runId);
  redirect(`/runs/${runId}`);
}

export async function cancelRun(formData: FormData) {
  const runId = String(formData.get("run_id") ?? "").trim();
  if (!runId) redirect("/");

  const { supabase, user } = await requireUser(`/runs/${runId}`);
  await ensureProfile(supabase, user);

  const { data: existing, error: loadError } = await supabase
    .from("social_runs")
    .select("id, host_id, status")
    .eq("id", runId)
    .maybeSingle();

  if (loadError || !existing || existing.host_id !== user.id) {
    redirect(`/runs/${runId}`);
  }
  if (existing.status !== "scheduled") {
    redirect(`/runs/${runId}`);
  }

  const { error } = await supabase
    .from("social_runs")
    .update({ status: "cancelled" })
    .eq("id", runId)
    .eq("host_id", user.id);

  if (error) {
    redirect(
      `/runs/${runId}?error=${encodeURIComponent(error.message)}`,
    );
  }

  revalidateRunSurfaces(runId);
  redirect(`/runs/${runId}`);
}
