"use server";

import { revalidatePath } from "next/cache";
import { ensureProfile, requireUser } from "@/lib/auth";
import {
  AVATAR_BUCKET,
  AVATAR_SIZES,
  avatarObjectPath,
  type AvatarSize,
  validateAvatarFileMeta,
} from "@/lib/avatar";

const SIZE_FIELD: Record<AvatarSize, string> = {
  xs: "avatar_xs",
  sm: "avatar_sm",
  md: "avatar_md",
  lg: "avatar_lg",
  xl: "avatar_xl",
};

function revalidateAvatarSurfaces() {
  revalidatePath("/profile");
  revalidatePath("/");
  revalidatePath("/discover");
}

export async function uploadAvatar(formData: FormData) {
  const { supabase, user } = await requireUser("/profile");
  await ensureProfile(supabase, user);

  const folder = user.id;
  const uploads: { size: AvatarSize; file: File }[] = [];

  for (const size of AVATAR_SIZES) {
    const value = formData.get(SIZE_FIELD[size]);
    if (!(value instanceof File) || value.size <= 0) {
      return { error: "Compressed photo variants are missing." };
    }
    const metaError = validateAvatarFileMeta({
      type: value.type || "image/webp",
      size: value.size,
      name: value.name || `${size}.webp`,
    });
    if (metaError) return { error: metaError };
    uploads.push({ size, file: value });
  }

  for (const { size, file } of uploads) {
    const path = avatarObjectPath(folder, size);
    const buffer = file;
    const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, buffer, {
      contentType: "image/webp",
      upsert: true,
      cacheControl: "3600",
    });
    if (error) {
      console.error("avatar upload failed", size, error);
      return { error: "Could not upload photo. Try again." };
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_path: folder })
    .eq("id", user.id);

  if (error) {
    console.error("avatar_path update failed", error);
    return { error: "Photo uploaded but profile did not update." };
  }

  revalidateAvatarSurfaces();
  return { error: null, avatarPath: folder };
}

export async function removeAvatar() {
  const { supabase, user } = await requireUser("/profile");
  await ensureProfile(supabase, user);

  const folder = user.id;
  const paths = AVATAR_SIZES.map((size) => avatarObjectPath(folder, size));
  const { error: removeError } = await supabase.storage.from(AVATAR_BUCKET).remove(paths);
  if (removeError) {
    console.error("avatar remove failed", removeError);
    // Still clear the profile pointer so UI falls back.
  }

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_path: null })
    .eq("id", user.id);

  if (error) {
    console.error("avatar_path clear failed", error);
    return { error: "Could not remove photo." };
  }

  revalidateAvatarSurfaces();
  return { error: null };
}
