import { EmptyState } from "@/app/components/empty-state";
import { PageHeader } from "@/app/components/page-header";
import { RunCard } from "@/app/components/run-card";
import { DEMO_RUNS } from "@/lib/data/mock-runs";
import { loadGoingFacesByRun } from "@/lib/going-faces";
import { loadJoinedRunIds } from "@/lib/joined-runs";
import { listJoinableRuns, normalizeLocationQuery } from "@/lib/runs";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { createCtaLabel } from "@/lib/voice";

export const dynamic = "force-dynamic";

export default async function DiscoverRunsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q: rawQuery } = await searchParams;
  const query = normalizeLocationQuery(rawQuery);
  const { runs, error } = await listJoinableRuns(query || undefined);
  const useDemo = Boolean(error) || runs.length === 0;

  let facesByRun = new Map();
  if (!useDemo && hasPublicSupabaseEnv()) {
    const supabase = await createClient();
    facesByRun = await loadGoingFacesByRun(
      supabase,
      runs.map((run) => run.id),
      3,
    );
  }

  const items = useDemo
    ? DEMO_RUNS.filter((run) => {
        if (!query) return true;
        return `${run.location_name} ${run.title}`
          .toLowerCase()
          .includes(query.toLowerCase());
      }).map((run) => ({ run, faces: run.faces, vibe: run.vibe }))
    : runs.map((run) => ({
        run,
        faces: facesByRun.get(run.id) ?? [],
        vibe: undefined as string | undefined,
      }));

  const joinedIds = await loadJoinedRunIds(items.map((i) => i.run.id));

  return (
    <>
      <PageHeader
        variant="back"
        title="Runs"
        backHref={query ? `/discover?q=${encodeURIComponent(query)}` : "/discover"}
      />
      <section className="page-section">
        <h1 className="home-headline">
          {query ? query.toUpperCase() : "ALL DISCOVER RUNS."}
        </h1>
        {items.length === 0 ? (
          <EmptyState
            title="NOTHING HERE YET."
            body="Try another location."
            primaryHref="/discover"
            primaryLabel="Back"
            secondaryHref="/runs/new"
            secondaryLabel={createCtaLabel()}
          />
        ) : (
          <div className="run-board">
            {items.map((item, index) => (
              <RunCard
                key={item.run.id}
                run={item.run}
                faces={item.faces}
                vibe={item.vibe}
                demo={useDemo}
                index={index}
                joined={joinedIds.has(item.run.id)}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
