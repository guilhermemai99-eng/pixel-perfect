import { EmptyState } from "@/app/components/empty-state";
import { PageHeader } from "@/app/components/page-header";
import { Avatar } from "@/app/components/avatar";
import { ProfileLink } from "@/app/components/profile-link";
import { getUser, requireUser } from "@/lib/auth";
import {
  rankRunnerMatches,
  type MatchCandidate,
} from "@/lib/runner-match";

export const dynamic = "force-dynamic";

export default async function DiscoverPeoplePage() {
  await requireUser("/discover/people");
  const { supabase, user } = await getUser();
  let matches: ReturnType<typeof rankRunnerMatches> = [];

  if (user) {
    const { data: self } = await supabase
      .from("profiles")
      .select(
        "id, handle, display_name, avatar_path, location_name, typical_distance, typical_pace_seconds, running_tags, athlete_score",
      )
      .eq("id", user.id)
      .maybeSingle();
    if (self) {
      const { data: others } = await supabase
        .from("profiles")
        .select(
          "id, handle, display_name, avatar_path, location_name, typical_distance, typical_pace_seconds, running_tags, athlete_score",
        )
        .eq("is_public", true)
        .neq("id", user.id)
        .limit(60);
      matches = rankRunnerMatches(
        self as MatchCandidate,
        (others ?? []) as MatchCandidate[],
        24,
      );
    }
  }

  return (
    <>
      <PageHeader variant="back" title="People" backHref="/discover" />
      <section className="page-section">
        <h1 className="home-headline">PEOPLE TO RUN WITH.</h1>
        <p className="lede">Pace, distance habits, identity, area.</p>
        {matches.length === 0 ? (
          <EmptyState
            title="NO MATCHES YET."
            body="Finish your running identity, then come back."
            primaryHref="/profile"
            primaryLabel="Profile"
          />
        ) : (
          <ul className="match-list">
            {matches.map((match) => (
              <li key={match.id} className="match-row">
                <ProfileLink handle={match.handle} className="match-link">
                  <Avatar
                    name={match.display_name}
                    userId={match.id}
                    avatarPath={match.avatar_path}
                    size="md"
                    alt={match.display_name}
                    expandable
                  />
                  <div>
                    <strong>{match.display_name}</strong>
                    <p className="meta">@{match.handle}</p>
                    <ul className="match-chips">{match.reasons.map((r) => (<li key={r}>{r}</li>))}</ul>
                  </div>
                </ProfileLink>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
