"use server";

import { revalidatePath } from "next/cache";
import { ensureProfile, requireUser } from "@/lib/auth";

export async function updateProfile(formData: FormData) {
  const { supabase, user } = await requireUser();
  await ensureProfile(supabase, user);

  const display_name = String(formData.get("display_name") ?? "").trim();
  const location_name = String(formData.get("location_name") ?? "").trim() || null;
  const bio = String(formData.get("bio") ?? "").trim() || null;

  if (!display_name) {
    return { error: "Name is required." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name,
      location_name,
      bio,
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/profile");
  revalidatePath("/");
  revalidatePath("/discover");
  return { error: null };
}
