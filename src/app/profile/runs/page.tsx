import Link from "next/link";
import { EmptyState } from "@/app/components/empty-state";
import { PageHeader } from "@/app/components/page-header";
import { MyRunList } from "@/app/components/my-run-list";
import { requireUser } from "@/lib/auth";
import { loadMyRuns } from "@/lib/data/my-runs";
import { createCtaLabel } from "@/lib/voice";

export const dynamic = "force-dynamic";

export default async function ProfileRunsPage() {
  await requireUser("/profile/runs");
  const { upcomingHosted, upcomingGoing } = await loadMyRuns();

  return (
    <>
      <PageHeader variant="back" title="My runs" backHref="/profile" />
      <section className="page-section">
        <h1 className="home-headline">MY RUNS.</h1>
      </section>

      <section className="page-section">
        <div className="section-head">
          <h2>Created</h2>
          <span className="meta">{upcomingHosted.length}</span>
        </div>
        {upcomingHosted.length === 0 ? (
          <EmptyState
            title="NO CREATED RUNS."
            body="Set a pace and plant one."
            primaryHref="/runs/new"
            primaryLabel={createCtaLabel()}
          />
        ) : (
          <MyRunList runs={upcomingHosted} />
        )}
      </section>

      <section className="page-section">
        <div className="section-head">
          <h2>Joined</h2>
          <span className="meta">{upcomingGoing.length}</span>
        </div>
        {upcomingGoing.length === 0 ? (
          <p className="lede">Nothing joined yet.</p>
        ) : (
          <MyRunList runs={upcomingGoing} />
        )}
        <Link className="btn" href="/runs">
          Open Runs tab
        </Link>
      </section>
    </>
  );
}
