"use client";

import { useState, useTransition } from "react";
import { followUser, unfollowUser } from "@/app/actions/follow";

export function FollowButton({
  followeeId,
  initialStatus,
}: {
  followeeId: string;
  initialStatus: string | null;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function act() {
    startTransition(async () => {
      setError(null);
      if (status === "active" || status === "pending") {
        const result = await unfollowUser(followeeId);
        if (result.error) {
          setError(result.error);
          return;
        }
        setStatus(null);
        return;
      }
      const result = await followUser(followeeId);
      if (result.error) {
        setError(result.error);
        return;
      }
      setStatus(result.status ?? "active");
    });
  }

  const label =
    status === "active"
      ? "Following ✓"
      : status === "pending"
        ? "Requested"
        : "Follow";

  return (
    <div className="follow-actions">
      <button
        className={status ? "btn" : "btn primary"}
        type="button"
        disabled={pending}
        onClick={act}
      >
        {label}
      </button>
      {error ? <p className="form-error">{error}</p> : null}
    </div>
  );
}
