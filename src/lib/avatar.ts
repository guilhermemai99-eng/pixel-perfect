export const AVATAR_BUCKET = "avatars";

export const AVATAR_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

export type AvatarSize = (typeof AVATAR_SIZES)[number];

/** Display sizes include profile/viewer aliases mapped onto storage variants. */
export type AvatarDisplaySize = AvatarSize | "profile" | "viewer";

/** Display diameters — circular crop, overflow hidden. */
export const AVATAR_SIZE_PX: Record<AvatarDisplaySize, number> = {
  xs: 24,
  sm: 32,
  md: 44,
  lg: 88,
  xl: 120,
  profile: 160,
  viewer: 280,
};

export function displayToStorageSize(size: AvatarDisplaySize): AvatarSize {
  if (size === "profile" || size === "viewer") return "xl";
  return size;
}

/** Source pixels written on upload (2× display for sharp screens). */
export const AVATAR_SOURCE_PX: Record<AvatarSize, number> = {
  xs: 48,
  sm: 64,
  md: 88,
  lg: 176,
  xl: 240,
};

export const AVATAR_MAX_INPUT_BYTES = 8 * 1024 * 1024;

export const AVATAR_ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AvatarAllowedMime = (typeof AVATAR_ALLOWED_MIME)[number];

export type AvatarFace = {
  userId: string;
  displayName: string;
  avatarPath: string | null;
  handle?: string | null;
};

export function isAvatarSize(value: string): value is AvatarSize {
  return (AVATAR_SIZES as readonly string[]).includes(value);
}

export function avatarObjectPath(folder: string, size: AvatarSize) {
  const clean = folder.replace(/^\/+|\/+$/g, "");
  return `${clean}/${size}.webp`;
}

/**
 * profiles.avatar_path stores the Storage folder `{user_id}` under bucket avatars.
 * Sized WebP variants live at `{folder}/{size}.webp`.
 */
export function avatarPublicUrl(
  supabaseUrl: string,
  avatarPath: string | null | undefined,
  size: AvatarSize = "md",
) {
  const folder = avatarPath?.trim();
  if (!folder) return null;
  const base = supabaseUrl.replace(/\/+$/, "");
  const objectPath = avatarObjectPath(folder, size);
  return `${base}/storage/v1/object/public/${AVATAR_BUCKET}/${objectPath}`;
}

export function parseAvatarMime(type: string, fileName?: string): AvatarAllowedMime | null {
  const normalized = type.trim().toLowerCase();
  if ((AVATAR_ALLOWED_MIME as readonly string[]).includes(normalized)) {
    return normalized as AvatarAllowedMime;
  }
  const ext = fileName?.split(".").pop()?.toLowerCase();
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return null;
}

export function validateAvatarFileMeta(input: {
  type: string;
  size: number;
  name?: string;
}) {
  if (input.size <= 0) return "Choose a photo.";
  if (input.size > AVATAR_MAX_INPUT_BYTES) {
    return "Photo must be 8 MB or smaller.";
  }
  if (!parseAvatarMime(input.type, input.name)) {
    return "Use JPG, PNG, or WebP.";
  }
  return null;
}

export function asAvatarFace(row: {
  user_id?: unknown;
  userId?: unknown;
  display_name?: unknown;
  displayName?: unknown;
  avatar_path?: unknown;
  avatarPath?: unknown;
}): AvatarFace | null {
  const userId = String(row.user_id ?? row.userId ?? "").trim();
  if (!userId) return null;
  const displayNameRaw = row.display_name ?? row.displayName;
  const displayName =
    typeof displayNameRaw === "string" && displayNameRaw.trim()
      ? displayNameRaw.trim()
      : "Runner";
  const pathRaw = row.avatar_path ?? row.avatarPath;
  const avatarPath =
    typeof pathRaw === "string" && pathRaw.trim() ? pathRaw.trim() : null;
  const handleRaw = (row as { handle?: unknown }).handle;
  const handle =
    typeof handleRaw === "string" && handleRaw.trim()
      ? handleRaw.trim().toLowerCase()
      : null;
  return { userId, displayName, avatarPath, handle };
}
