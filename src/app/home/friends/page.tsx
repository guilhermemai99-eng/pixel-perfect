import Link from "next/link";
import { EmptyState } from "@/app/components/empty-state";
import { PageHeader } from "@/app/components/page-header";
import { RunCard } from "@/app/components/run-card";
import { loadFriendRuns } from "@/lib/data/friend-runs";
import { loadJoinedRunIds } from "@/lib/joined-runs";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function FriendsRunningPage() {
  await requireUser("/home/friends");
  const { items } = await loadFriendRuns(40);

  const joinedIds = await loadJoinedRunIds(items.map((i) => i.run.id));

  return (
    <>
      <PageHeader variant="back" title="Friends running" backHref="/" />
      <section className="page-section">
        <p className="home-kicker">Your people</p>
        <h1 className="home-headline">FRIENDS RUNNING.</h1>
        <p className="home-support">
          Upcoming runs from people you follow.
        </p>
      </section>

      {items.length === 0 ? (
        <EmptyState
          title="YOUR CREW HASN'T ARRIVED YET."
          body="When they join or host, they land here."
          primaryHref="/discover/people"
          primaryLabel="Discover runners"
        />
      ) : (
        <div className="run-board">
          {items.map((item, index) => (
            <article key={item.run.id} className="home-friend-item">
              {item.friendNames.length > 0 ? (
                <p className="meta home-friend-line">
                  {item.friendNames.join(" · ").toUpperCase()}
                </p>
              ) : null}
              <RunCard
                run={item.run}
                faces={item.faces}
                index={index}
                joined={joinedIds.has(item.run.id)}
              />
            </article>
          ))}
        </div>
      )}

      <div className="page-section">
        <Link className="btn" href="/">
          Back to Home
        </Link>
      </div>
    </>
  );
}
