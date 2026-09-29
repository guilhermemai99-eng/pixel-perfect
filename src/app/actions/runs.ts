import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ensureProfile, requireUser } from "@/lib/auth";
import { parseRunForm } from "@/lib/run-parse.functions";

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
  revalidatePath(`/runs/${runId}`);
}

export async function createRun(formData: FormData) {
  const { supabase, user } = await requireUser("/runs/new");
  await ensureProfile(supabase, user);

  const parsed = await parseRunForm({
    data: { fields: fieldsFromForm(formData), legacy: false },
  });
  if (parsed.error || !parsed.columns) {
    redirect(`/runs/new?error=${encodeURIComponent(parsed.error ?? "Could not create the run.")}`);
  }

  const { data, error } = await supabase
    .from("social_runs")
    .insert({ ...parsed.columns, host_id: user.id, status: "scheduled" })
    .select("id")
    .single();

  if (error || !data) {
    redirect(
      `/runs/new?error=${encodeURIComponent(error?.message ?? "Could not create the run.")}`,
    );
  }

  revalidateRunSurfaces(data.id);
  redirect(`/runs/${data.id}?created=1`);
}

export async function updateRun(formData: FormData) {
  const runId = String(formData.get("run_id") ?? "").trim();
  const fail = (message: string): never =>
    redirect(`/runs/${runId || "missing"}/edit?error=${encodeURIComponent(message)}`);

  if (!runId) fail("Run not found.");

  const { supabase, user } = await requireUser(`/runs/${runId}/edit`);
  await ensureProfile(supabase, user);

  const { data: existing, error: loadError } = await supabase
    .from("social_runs")
    .select("id, host_id, status")
    .eq("id", runId)
    .maybeSingle();

  if (loadError || !existing) return fail("Run not found.");
  if (existing.host_id !== user.id) return fail("Only the organizer can edit this run.");
  if (existing.status !== "scheduled") return fail("This run can no longer be edited.");

  const parsed = await parseRunForm({
    data: { fields: fieldsFromForm(formData), legacy: null },
  });
  if (parsed.error || !parsed.columns) return fail(parsed.error ?? "Could not save the run.");

  const { error } = await supabase
    .from("social_runs")
    .update(parsed.columns)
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
    redirect(`/runs/${runId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidateRunSurfaces(runId);
  redirect(`/runs/${runId}`);
}
