"use server";

import { revalidatePath } from "next/cache";
import { ensureProfile, requireUser } from "@/lib/auth";
import { runIsJoinable } from "@/lib/runs";

export async function joinRun(runId: string) {
  const { supabase, user } = await requireUser(`/runs/${runId}`);
  await ensureProfile(supabase, user);

  const { data: run, error: runError } = await supabase
    .from("social_runs")
    .select("id, status, starts_at")
    .eq("id", runId)
    .single();

  if (runError || !run) {
    return { error: "Run not found." };
  }
  if (!runIsJoinable(run)) {
    return { error: "This run is not joinable." };
  }

  const { data: existing } = await supabase
    .from("social_run_participants")
    .select("rsvp_status")
    .eq("social_run_id", runId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("social_run_participants")
      .update({ rsvp_status: "going", responded_at: new Date().toISOString() })
      .eq("social_run_id", runId)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("social_run_participants").insert({
      social_run_id: runId,
      user_id: user.id,
      rsvp_status: "going",
    });
    if (error) return { error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/discover");
  revalidatePath("/profile");
  revalidatePath(`/runs/${runId}`);
  return { error: null };
}

export async function leaveRun(runId: string) {
  const { supabase, user } = await requireUser(`/runs/${runId}`);
  await ensureProfile(supabase, user);

  const { data: existing } = await supabase
    .from("social_run_participants")
    .select("rsvp_status")
    .eq("social_run_id", runId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) {
    return { error: "You are not on this run." };
  }

  const { error } = await supabase
    .from("social_run_participants")
    .update({
      rsvp_status: "not_going",
      responded_at: new Date().toISOString(),
    })
    .eq("social_run_id", runId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/discover");
  revalidatePath("/profile");
  revalidatePath(`/runs/${runId}`);
  return { error: null };
}
