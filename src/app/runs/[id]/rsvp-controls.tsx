"use client";

import { useState, useTransition } from "react";
import { joinRun, leaveRun } from "@/app/actions/rsvp";

export function RsvpControls({
  runId,
  going,
}: {
  runId: string;
  going: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function act(kind: "join" | "leave") {
    startTransition(async () => {
      const result = kind === "join" ? await joinRun(runId) : await leaveRun(runId);
      setError(result.error);
    });
  }

  if (going) {
    return (
      <div className="rsvp">
        <p className="rsvp-in rsvp-in-pop">
          <span className="rsvp-check" aria-hidden="true">✓</span>
          YOU&apos;RE IN.
        </p>
        <button
          className="btn"
          type="button"
          disabled={pending}
          onClick={() => act("leave")}
        >
          Leave run
        </button>
        {error ? <p className="form-error">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="rsvp">
      <button
        className={`btn primary btn-xl run-join-cta${pending ? " is-pending" : ""}`}
        type="button"
        disabled={pending}
        onClick={() => act("join")}
      >
        {pending ? "YOU'RE IN…" : "I'M IN"}
      </button>
      {error ? <p className="form-error">{error}</p> : null}
    </div>
  );
}
