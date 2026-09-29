"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { removeAvatar, uploadAvatar } from "@/app/actions/avatar";
import { updateProfile } from "@/app/actions/profile";
import { Avatar } from "@/app/components/avatar";
import { compressAvatarFile } from "@/lib/avatar-image";
import { validateAvatarFileMeta } from "@/lib/avatar";

export type ProfileFields = {
  id: string;
  display_name: string;
  handle: string;
  bio: string | null;
  location_name: string | null;
  avatar_path: string | null;
};

export function ProfilePerson({
  profile,
  compact = false,
}: {
  profile: ProfileFields;
  compact?: boolean;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const result = await updateProfile(formData);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setEditing(false);
    router.refresh();
  }

  async function onPickPhoto(file: File | null) {
    if (!file) return;
    setPhotoError(null);
    const metaError = validateAvatarFileMeta({
      type: file.type,
      size: file.size,
      name: file.name,
    });
    if (metaError) {
      setPhotoError(metaError);
      return;
    }
    setUploading(true);
    try {
      const variants = await compressAvatarFile(file);
      const formData = new FormData();
      for (const [size, blob] of Object.entries(variants)) {
        formData.append(
          `avatar_${size}`,
          new File([blob], `${size}.webp`, { type: "image/webp" }),
        );
      }
      const result = await uploadAvatar(formData);
      if (result.error) {
        setPhotoError(result.error);
        return;
      }
      router.refresh();
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Could not upload photo.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function onRemovePhoto() {
    setPhotoError(null);
    setUploading(true);
    const result = await removeAvatar();
    setUploading(false);
    if (result.error) {
      setPhotoError(result.error);
      return;
    }
    router.refresh();
  }

  if (editing) {
    return (
      <section className="profile-person">
        <Avatar
          name={profile.display_name}
          userId={profile.id}
          avatarPath={profile.avatar_path}
          size="profile"
          loading={uploading}
          alt={profile.display_name}
          expandable
        />
        <form className="form profile-edit" action={onSubmit}>
          <label>
            <span className="meta">Name</span>
            <input
              name="display_name"
              defaultValue={profile.display_name}
              required
            />
          </label>
          <label>
            <span className="meta">Bio</span>
            <textarea name="bio" rows={3} defaultValue={profile.bio ?? ""} />
          </label>
          <label>
            <span className="meta">Place</span>
            <input
              name="location_name"
              defaultValue={profile.location_name ?? ""}
              placeholder="City or neighbourhood"
            />
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          <div className="form-actions">
            <button className="btn" type="button" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button className="btn primary" type="submit" disabled={pending}>
              Save
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="profile-person">
      <Avatar
        name={profile.display_name}
        userId={profile.id}
        avatarPath={profile.avatar_path}
        size="profile"
        loading={uploading}
        alt={profile.display_name}
        expandable
      />
      <h1 className="profile-name">{profile.display_name}</h1>
      <p className="profile-handle">@{profile.handle}</p>
      {profile.bio?.trim() ? <p className="lede">{profile.bio.trim()}</p> : null}
      {profile.location_name?.trim() ? (
        <p className="lede">{profile.location_name.trim()}</p>
      ) : null}

      {!compact ? (
        <>
          <div className="profile-photo-actions">
            <input
              ref={fileRef}
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={(event) =>
                void onPickPhoto(event.target.files?.[0] ?? null)
              }
            />
            <button
              className="btn"
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {profile.avatar_path ? "Change photo" : "Add photo"}
            </button>
            {profile.avatar_path ? (
              <button
                className="btn"
                type="button"
                disabled={uploading}
                onClick={() => void onRemovePhoto()}
              >
                Remove photo
              </button>
            ) : null}
          </div>
          {photoError ? <p className="form-error">{photoError}</p> : null}
        </>
      ) : null}

      <div className="profile-photo-actions">
        <button className="btn" type="button" onClick={() => setEditing(true)}>
          Edit
        </button>
        {compact ? (
          <button
            className="btn"
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
          >
            Photo
          </button>
        ) : null}
      </div>
      {compact ? (
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={(event) => void onPickPhoto(event.target.files?.[0] ?? null)}
        />
      ) : null}
      {photoError ? <p className="form-error">{photoError}</p> : null}
    </section>
  );
}
