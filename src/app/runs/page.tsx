import Link from "next/link";
import { EmptyState } from "@/app/components/empty-state";
import { PageHeader } from "@/app/components/page-header";
import { RunRow } from "@/app/components/run-row";
import { SectionHeader } from "@/app/components/section-header";
import { requireUser } from "@/lib/auth";
import { loadMyRuns } from "@/lib/data/my-runs";
import { createCtaLabel } from "@/lib/voice";

export const dynamic = "force-dynamic";

export default async function MyRunsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireUser("/runs");
  const { tab: rawTab } = await searchParams;
  const tab = rawTab === "created" || rawTab === "joined" ? rawTab : "upcoming";
  const { upcoming, upcomingHosted, upcomingGoing } = await loadMyRuns();

  const list =
    tab === "created"
      ? upcomingHosted
      : tab === "joined"
        ? upcomingGoing
        : upcoming;
  const preview = list.slice(0, 5);

  return (
    <>
      <PageHeader variant="title" title="Runs" />
      <section className="home-compact">
        <p className="home-kicker">My running</p>
        <h1 className="home-headline">MY RUNS.</h1>
        <p className="home-support">What you created and what you joined.</p>
      </section>

      <nav className="segmented" aria-label="Run filter">
        <Link
          className={tab === "upcoming" ? "segment active" : "segment"}
          href="/runs"
        >
          Upcoming
        </Link>
        <Link
          className={tab === "created" ? "segment active" : "segment"}
          href="/runs?tab=created"
        >
          Created
        </Link>
        <Link
          className={tab === "joined" ? "segment active" : "segment"}
          href="/runs?tab=joined"
        >
          Joined
        </Link>
      </nav>

      <section className="page-section">
        <SectionHeader
          title={
            tab === "created"
              ? "Created"
              : tab === "joined"
                ? "Joined"
                : "Upcoming"
          }
          meta={list.length ? String(list.length) : undefined}
        />

        {preview.length === 0 ? (
          <EmptyState
            title="NO RUNS YET."
            body="Let's change that."
            primaryHref="/runs/new"
            primaryLabel={createCtaLabel()}
            secondaryHref="/discover"
            secondaryLabel="Discover"
          />
        ) : (
          <div className="run-list">
            {preview.map((run) => (
              <RunRow key={run.id} run={run} ctaLabel="Open" />
            ))}
          </div>
        )}

        {list.length > 5 ? (
          <Link className="btn" href={`/runs/all?tab=${tab}`}>
            View all →
          </Link>
        ) : null}
      </section>
    </>
  );
}
