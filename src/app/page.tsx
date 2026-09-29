import Link from "next/link";
import { EmptyState } from "@/app/components/empty-state";
import { PageHeader } from "@/app/components/page-header";
import { RunCard } from "@/app/components/run-card";
import { SectionHeader } from "@/app/components/section-header";
import { loadFriendRuns } from "@/lib/data/friend-runs";
import { createCtaLabel } from "@/lib/voice";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { items, friendCount, signedIn } = await loadFriendRuns(8);
  const preview = items.slice(0, 3);
  const peopleLine =
    items.length === 0
      ? null
      : items.length === 1
        ? `${items[0]!.friendNames[0] ?? "Someone you follow"} is running soon.`
        : `${items.length} runs from people you follow.`;

  return (
    <>
      <PageHeader variant="brand" />

      <section className="home-compact">
        <p className="home-kicker">Your people</p>
        <h1 className="home-headline">MY SOCIAL WORLD.</h1>
        <p className="home-support">
          Runs from people you follow — not every run on the planet.
        </p>
      </section>

      <section className="page-section">
        <SectionHeader
          title="Upcoming"
          meta={peopleLine ?? undefined}
          href={items.length > 3 ? "/home/friends" : undefined}
          actionLabel="Friends running"
        />

        {!signedIn ? (
          <EmptyState
            title="YOUR PEOPLE ARE QUIET."
            body="Log in to see who you follow is running."
            primaryHref="/login?next=/"
            primaryLabel="Log in"
            secondaryHref="/discover"
            secondaryLabel="Discover"
          />
        ) : friendCount === 0 ? (
          <EmptyState
            title="YOUR PEOPLE ARE QUIET."
            body="Follow runners to fill Home. Discover is where you find them."
            primaryHref="/discover"
            primaryLabel="Find runners"
            secondaryHref="/runs/new"
            secondaryLabel={createCtaLabel()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            title="NO FRIEND RUNS YET."
            body="When people you follow create or join a run, it shows up here."
            primaryHref="/discover"
            primaryLabel="Discover"
          />
        ) : (
          <div className="run-board">
            {preview.map((item, index) => (
              <article key={item.run.id} className="home-friend-item">
                {item.friendNames.length > 0 ? (
                  <p className="meta home-friend-line">
                    {item.friendNames.slice(0, 2).join(" · ").toUpperCase()}
                    {item.friendNames.length > 2
                      ? ` +${item.friendNames.length - 2}`
                      : ""}
                  </p>
                ) : null}
                <RunCard
                  run={item.run}
                  faces={item.faces}
                  index={index}
                  compact
                />
              </article>
            ))}
            {items.length > 3 ? (
              <Link className="btn btn-xl" href="/home/friends">
                See all friends running
              </Link>
            ) : null}
          </div>
        )}
      </section>
    </>
  );
}
