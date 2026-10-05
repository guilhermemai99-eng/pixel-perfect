import { RunRow } from "@/app/components/run-row";
import type { JoinableRun } from "@/lib/runs";

export function MyRunList({ runs }: { runs: JoinableRun[] }) {
  return (
    <div className="run-list">
      {runs.map((run) => (
        <RunRow key={run.id} run={run} ctaLabel="Open" />
      ))}
    </div>
  );
}
