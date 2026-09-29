import { Avatar } from "@/app/components/avatar";
import { ProfileLink } from "@/app/components/profile-link";
import type { MatchResult } from "@/lib/runner-match";

export function RunnerMatches({ matches }: { matches: MatchResult[] }) {
  if (matches.length === 0) return null;

  return (
    <section className="match-board page-section">
      <div className="section-head">
        <h2>Run with people like you</h2>
      </div>
      <p className="lede">
        Pace, distance habits, identity, and area — partners, not a swipe deck.
      </p>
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
                <p className="meta">{match.reasons.join(" · ")}</p>
              </div>
            </ProfileLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
