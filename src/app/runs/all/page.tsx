import Link from "next/link";
import { EmptyState } from "@/app/components/empty-state";
import { PageHeader } from "@/app/components/page-header";
import { RunRow } from "@/app/components/run-row";
import { requireUser } from "@/lib/auth";
import { loadMyRuns } from "@/lib/data/my-runs";
import { createCtaLabel } from "@/lib/voice";

export const dynamic = "force-dynamic";

export default async function AllMyRunsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireUser("/runs/all");
  const { tab: rawTab } = await searchParams;
  const tab = rawTab === "created" || rawTab === "joined" ? rawTab : "upcoming";
  const { upcoming, upcomingHosted, upcomingGoing } = await loadMyRuns();
  const list =
    tab === "created"
      ? upcomingHosted
      : tab === "joined"
        ? upcomingGoing
        : upcoming;

  return (
    <>
      <PageHeader variant="back" title="All runs" backHref="/runs" />
      <section className="page-section">
        <h1 className="home-headline">ALL MY RUNS.</h1>
        {list.length === 0 ? (
          <EmptyState
            title="NO RUNS YET."
            body="Create one or join from Discover."
            primaryHref="/runs/new"
            primaryLabel={createCtaLabel()}
          />
        ) : (
          <div className="run-list">
            {list.map((run) => (
              <RunRow key={run.id} run={run} ctaLabel="Open" />
            ))}
          </div>
        )}
        <Link className="btn" href="/runs">
          Back
        </Link>
      </section>
    </>
  );
}
