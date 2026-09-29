"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function LocationPickerBar({
  current,
}: {
  current: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(current);
  const [pending, startTransition] = useTransition();

  function apply(next: string) {
    const q = next.trim();
    startTransition(() => {
      router.push(q ? `/discover?q=${encodeURIComponent(q)}` : "/discover");
      setOpen(false);
    });
  }

  return (
    <div className="discover-where">
      <p className="meta">Where?</p>
      <button
        type="button"
        className="discover-where-btn"
        onClick={() => setOpen((v) => !v)}
      >
        <span>{current || "Near me / choose place"}</span>
        <span aria-hidden>↓</span>
      </button>
      {open ? (
        <div className="discover-where-panel">
          <label>
            <span className="meta">City or area</span>
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Search a place"
              autoFocus
            />
          </label>
          <div className="form-actions">
            <button
              className="btn"
              type="button"
              disabled={pending}
              onClick={() => apply("")}
            >
              Clear
            </button>
            <button
              className="btn primary"
              type="button"
              disabled={pending}
              onClick={() => apply(value)}
            >
              Update
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
