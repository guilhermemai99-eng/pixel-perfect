import Link from "next/link";
import { EmptyState } from "@/app/components/empty-state";
import { PageHeader } from "@/app/components/page-header";
import { MyRunList } from "@/app/components/my-run-list";
import { requireUser } from "@/lib/auth";
import { loadMyRuns, parseMyRunsTab, runsForTab } from "@/lib/data/my-runs";
import { createCtaLabel } from "@/lib/voice";

export const dynamic = "force-dynamic";

export default async function AllMyRunsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireUser("/runs/all");
  const { tab: rawTab } = await searchParams;
  const tab = parseMyRunsTab(rawTab);
  const list = runsForTab(await loadMyRuns(), tab);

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
          <MyRunList runs={list} />
        )}
        <Link className="btn" href="/runs">
          Back
        </Link>
      </section>
    </>
  );
}
