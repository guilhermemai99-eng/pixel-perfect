"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

export async function followUser(followeeId: string) {
  const { supabase, user } = await requireUser();
  if (followeeId === user.id) return { error: "You already have yourself." };

  const { data: target } = await supabase
    .from("profiles")
    .select("id, is_public, handle")
    .eq("id", followeeId)
    .maybeSingle();
  if (!target) return { error: "Runner not found." };

  const status = target.is_public ? "active" : "pending";
  const { error } = await supabase.from("follows").upsert(
    {
      follower_id: user.id,
      followee_id: followeeId,
      status,
      responded_at: status === "active" ? new Date().toISOString() : null,
    },
    { onConflict: "follower_id,followee_id" },
  );
  if (error) return { error: error.message };
  revalidatePath(`/u/${target.handle}`);
  revalidatePath("/profile");
  return { error: null, status };
}

export async function unfollowUser(followeeId: string) {
  const { supabase, user } = await requireUser();
  const { data: target } = await supabase
    .from("profiles")
    .select("handle")
    .eq("id", followeeId)
    .maybeSingle();
  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", user.id)
    .eq("followee_id", followeeId);
  if (error) return { error: error.message };
  if (target?.handle) revalidatePath(`/u/${target.handle}`);
  revalidatePath("/profile");
  return { error: null };
}

export async function respondFollowRequest(
  followerId: string,
  accept: boolean,
) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("follows")
    .update({
      status: accept ? "active" : "declined",
      responded_at: new Date().toISOString(),
    })
    .eq("follower_id", followerId)
    .eq("followee_id", user.id)
    .eq("status", "pending");
  if (error) return { error: error.message };
  revalidatePath("/profile");
  return { error: null };
}
