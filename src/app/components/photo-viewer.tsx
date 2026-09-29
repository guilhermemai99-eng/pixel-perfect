"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function PhotoViewer({
  open,
  src,
  fallback,
  alt,
  onClose,
}: {
  open: boolean;
  src?: string | null;
  fallback?: ReactNode;
  alt: string;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="photo-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={onClose}
    >
      <button
        ref={closeRef}
        type="button"
        className="photo-viewer-close"
        aria-label="Close"
        onClick={onClose}
      >
        Close
      </button>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="photo-viewer-image"
          src={src}
          alt={alt}
          onClick={(event) => event.stopPropagation()}
        />
      ) : (
        <div
          className="photo-viewer-image photo-viewer-fallback-wrap"
          onClick={(event) => event.stopPropagation()}
        >
          {fallback}
        </div>
      )}
    </div>
  );
}
