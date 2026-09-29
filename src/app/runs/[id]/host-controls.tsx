"use client";

import Link from "next/link";
import { cancelRun } from "@/app/actions/runs";

export function HostControls({ runId }: { runId: string }) {
  return (
    <div className="host-actions">
      <Link className="btn" href={`/runs/${runId}/edit`}>
        Edit run
      </Link>
      <form
        action={cancelRun}
        onSubmit={(event) => {
          if (!window.confirm("Cancel this run? It will leave Home and Discover.")) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="run_id" value={runId} />
        <button className="btn" type="submit">
          Cancel run
        </button>
      </form>
    </div>
  );
}
