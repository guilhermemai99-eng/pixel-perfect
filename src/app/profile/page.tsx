import Link from "next/link";
import { EmptyState } from "@/app/components/empty-state";
import { PageHeader } from "@/app/components/page-header";
import { ensureProfile, requireUser } from "@/lib/auth";
import {
  computeAthleteScore,
  DISTANCE_LABEL,
  formatPrTime,
  type PrDistance,
} from "@/lib/athlete-score";
import { loadMyRuns } from "@/lib/data/my-runs";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";
import { ProfilePerson } from "./profile-person";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; strava?: string }>;
}) {
  const params = await searchParams;
  if (!hasPublicSupabaseEnv()) {
    return (
      <>
        <PageHeader variant="title" title="Profile" />
        <EmptyState
          title="Profile unavailable"
          body="Try again in a moment."
          primaryHref="/"
          primaryLabel="Home"
        />
      </>
    );
  }

  const { supabase, user } = await requireUser("/profile");
  const profile = await ensureProfile(supabase, user);

  const { data: identity } = await supabase
    .from("profiles")
    .select(
      "id, handle, display_name, bio, location_name, avatar_path, is_public, running_tags, athlete_score, experience_band, typical_distance",
    )
    .eq("id", user.id)
    .maybeSingle();

  const { data: prRows } = await supabase
    .from("running_prs")
    .select("distance_key, time_seconds, source")
    .eq("user_id", user.id);

  const prs = prRows ?? [];
  const scoreResult = computeAthleteScore(
    prs.map((row) => ({
      distanceKey: row.distance_key as PrDistance,
      timeSeconds: Number(row.time_seconds),
    })),
  );
  const score =
    typeof identity?.athlete_score === "number"
      ? identity.athlete_score
      : scoreResult.score;

  const { upcoming } = await loadMyRuns();
  const tags = (identity?.running_tags as string[] | null) ?? [];

  const person = {
    id: profile.id,
    display_name: identity?.display_name ?? profile.display_name,
    handle: identity?.handle ?? profile.handle,
    bio: identity?.bio ?? profile.bio,
    location_name: identity?.location_name ?? profile.location_name,
    avatar_path: identity?.avatar_path ?? profile.avatar_path,
  };

  return (
    <>
      <PageHeader
        variant="title"
        title="Profile"
        action={
          <Link className="btn" href="/profile/settings">
            Settings
          </Link>
        }
      />

      {params.error ? (
        <p className="form-error banner-error">{params.error}</p>
      ) : null}
      {params.strava === "connected" ? (
        <p className="meta banner-ok">Strava connected.</p>
      ) : null}

      <ProfilePerson profile={person} compact />

      <nav className="profile-entry-list" aria-label="Profile sections">
        <Link className="profile-entry" href="/profile/score">
          <div>
            <p className="meta">Athlete score</p>
            <p className="profile-entry-value">
              {score === null ? "—" : String(score).padStart(3, "0")}
            </p>
          </div>
          <span className="meta">Open →</span>
        </Link>

        <Link className="profile-entry" href="/profile/prs">
          <div>
            <p className="meta">Personal records</p>
            <p className="profile-entry-value">
              {prs.length === 0
                ? "Add marks"
                : prs
                    .slice(0, 2)
                    .map(
                      (pr) =>
                        `${DISTANCE_LABEL[pr.distance_key as PrDistance]} ${formatPrTime(pr.time_seconds)}`,
                    )
                    .join(" · ")}
            </p>
          </div>
          <span className="meta">Open →</span>
        </Link>

        <Link className="profile-entry" href="/profile/identity">
          <div>
            <p className="meta">Running identity</p>
            <p className="profile-entry-value">
              {tags.length ? tags.slice(0, 2).join(" · ") : "Set your vibe"}
            </p>
          </div>
          <span className="meta">Open →</span>
        </Link>

        <Link className="profile-entry" href="/profile/runs">
          <div>
            <p className="meta">My runs</p>
            <p className="profile-entry-value">
              {upcoming.length
                ? `${upcoming.length} upcoming`
                : "YOUR RUNNING STORY STARTS HERE."}
            </p>
          </div>
          <span className="meta">Open →</span>
        </Link>

        <Link className="profile-entry" href={`/u/${person.handle}`}>
          <div>
            <p className="meta">Public profile</p>
            <p className="profile-entry-value">@{person.handle}</p>
          </div>
          <span className="meta">View →</span>
        </Link>
      </nav>
    </>
  );
}
