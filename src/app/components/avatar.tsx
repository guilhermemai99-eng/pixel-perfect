"use client";

import { useEffect, useId, useState } from "react";
import { PhotoViewer } from "@/app/components/photo-viewer";
import { supabase } from "@/integrations/supabase/client";
import {
  AVATAR_SIZE_PX,
  avatarPublicUrl,
  displayToStorageSize,
  type AvatarDisplaySize,
} from "@/lib/avatar";
import { identitySeed, initialsFromName } from "@/lib/identity-mark";
import { publicSupabaseEnv } from "@/lib/supabase/env";

function IdentityMark({ userId, name }: { userId?: string | null; name: string }) {
  const seed = identitySeed(userId || name || "pulse");
  const initials = initialsFromName(name);
  const clipId = `pulse-mark-${useId().replace(/:/g, "")}`;

  const accents = [
    { x: 58, y: 18, w: 28, h: 28 },
    { x: 14, y: 58, w: 26, h: 26 },
    { x: 62, y: 62, w: 24, h: 24 },
    { x: 18, y: 16, w: 22, h: 22 },
  ];
  const accent = accents[seed.accent]!;

  const blocks =
    seed.variant === 0
      ? [
          { x: 18, y: 22, w: 42, h: 42 },
          { x: 48, y: 48, w: 34, h: 34 },
        ]
      : seed.variant === 1
        ? [
            { x: 22, y: 18, w: 56, h: 28 },
            { x: 22, y: 52, w: 28, h: 30 },
          ]
        : [
            { x: 28, y: 20, w: 44, h: 44 },
            { x: 16, y: 64, w: 68, h: 18 },
          ];

  return (
    <svg
      className="avatar-identity"
      viewBox="0 0 100 100"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="100" height="100" fill="#f5f3ee" />
        {blocks.map((block, index) => (
          <rect
            key={index}
            x={block.x + seed.offset}
            y={block.y}
            width={block.w}
            height={block.h}
            fill="#000"
          />
        ))}
        <rect x={accent.x} y={accent.y} width={accent.w} height={accent.h} fill="#d6ff2e" />
        <text
          x="50"
          y="54"
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#000"
          fontFamily="Archivo, sans-serif"
          fontWeight="800"
          fontSize="28"
          letterSpacing="-0.04em"
        >
          {initials}
        </text>
      </g>
    </svg>
  );
}

export type AvatarProps = {
  name: string;
  userId?: string | null;
  avatarPath?: string | null;
  size?: AvatarDisplaySize;
  loading?: boolean;
  className?: string;
  alt?: string;
  /** Open large viewer on activate (photo or fallback). */
  expandable?: boolean;
};

function useAuthorizedImage(src: string | null) {
  const [state, setState] = useState<{ src: string | null; url: string | null; failed: boolean }>({
    src: null,
    url: null,
    failed: false,
  });

  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const response = await fetch(src, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok || cancelled) {
        if (!cancelled) setState({ src, url: null, failed: true });
        return;
      }
      const blob = await response.blob();
      if (cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      setState({ src, url: objectUrl, failed: false });
    })().catch(() => {
      if (!cancelled) setState({ src, url: null, failed: true });
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  if (!src) return { url: null, pending: false, failed: false };
  if (state.src !== src) return { url: null, pending: true, failed: false };
  return { url: state.url, pending: !state.failed && !state.url, failed: state.failed };
}

function supabaseUrlSafe() {
  try {
    return publicSupabaseEnv().url;
  } catch {
    return "";
  }
}

export function Avatar({
  name,
  userId,
  avatarPath,
  size = "md",
  loading = false,
  className,
  alt,
  expandable = false,
}: AvatarProps) {
  const px = AVATAR_SIZE_PX[size];
  const storageSize = displayToStorageSize(size);
  const src = avatarPath ? avatarPublicUrl(supabaseUrlSafe(), avatarPath, storageSize) : null;
  const fullSrc = avatarPath ? avatarPublicUrl(supabaseUrlSafe(), avatarPath, "xl") : null;
  const [open, setOpen] = useState(false);
  const photo = useAuthorizedImage(src);
  const viewer = useAuthorizedImage(open ? fullSrc : null);
  const showPhoto = Boolean(photo.url) && !loading;
  const showLoading = loading || photo.pending;

  const body = (
    <span
      className={[
        "avatar",
        `avatar-${size}`,
        !showPhoto && !showLoading ? "avatar-identity-wrap" : null,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ width: px, height: px }}
      role={alt && !expandable ? "img" : undefined}
      aria-label={expandable ? undefined : alt}
      aria-hidden={alt || expandable ? undefined : true}
    >
      {showLoading ? (
        <span className="avatar-loading" aria-hidden>
          …
        </span>
      ) : showPhoto ? (
        <img
          className="avatar-photo"
          src={photo.url!}
          alt=""
          width={px}
          height={px}
          decoding="async"
        />
      ) : (
        <IdentityMark userId={userId} name={name} />
      )}
    </span>
  );

  if (!expandable) return body;

  return (
    <>
      <button
        type="button"
        className="avatar-expand"
        aria-label={alt ? `View photo of ${alt}` : "View profile photo"}
        onClick={() => setOpen(true)}
      >
        {body}
      </button>
      <PhotoViewer
        open={open}
        src={viewer.url}
        fallback={
          <span className="photo-viewer-fallback" style={{ width: 280, height: 280 }}>
            <IdentityMark userId={userId} name={name} />
          </span>
        }
        alt={alt || name}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
