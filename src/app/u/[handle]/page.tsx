import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/app/components/avatar";
import { PageHeader } from "@/app/components/page-header";
import { FollowButton } from "@/app/components/follow-button";
import { getUser } from "@/lib/auth";
import {
  DISTANCE_LABEL,
  computeAthleteScore,
  formatPrTime,
  type PrDistance,
} from "@/lib/athlete-score";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle: raw } = await params;
  const handle = raw.trim().toLowerCase();
  if (!hasPublicSupabaseEnv()) notFound();

  const { supabase, user } = await getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id, handle, display_name, bio, avatar_path, location_name, is_public, running_tags, athlete_score, experience_band, typical_distance",
    )
    .eq("handle", handle)
    .maybeSingle();

  if (!profile) notFound();

  const isSelf = user?.id === profile.id;
  let followStatus: string | null = null;
  if (user && !isSelf) {
    const { data: follow } = await supabase
      .from("follows")
      .select("status")
      .eq("follower_id", user.id)
      .eq("followee_id", profile.id)
      .maybeSingle();
    followStatus = follow?.status ?? null;
  }

  const canSeePrivate =
    profile.is_public ||
    isSelf ||
    followStatus === "active";

  let prs: { distance_key: string; time_seconds: number; source: string }[] = [];
  if (canSeePrivate) {
    const { data } = await supabase
      .from("running_prs")
      .select("distance_key, time_seconds, source")
      .eq("user_id", profile.id);
    prs = data ?? [];
  }

  const score =
    typeof profile.athlete_score === "number"
      ? profile.athlete_score
      : computeAthleteScore(
          prs.map((row) => ({
            distanceKey: row.distance_key as PrDistance,
            timeSeconds: row.time_seconds,
          })),
        ).score;

  return (
    <>
      <PageHeader variant="back" title="Back" backHref="/discover" />
      <article className="identity-profile">
        <Avatar
          name={profile.display_name}
          userId={profile.id}
          avatarPath={profile.avatar_path}
          size="xl"
          expandable
          alt={profile.display_name}
        />
        <h1 className="profile-name">{profile.display_name}</h1>
        <p className="profile-handle">@{profile.handle}</p>
        {!profile.is_public ? <p className="meta">Private profile</p> : null}

        {canSeePrivate ? (
          <>
            {profile.bio ? <p className="lede">{profile.bio}</p> : null}
            {profile.location_name ? (
              <p className="lede">{profile.location_name}</p>
            ) : null}

            <section className="score-block">
              <p className="meta">Athlete score</p>
              <p className="score-value">
                {score === null ? "—" : String(score).padStart(3, "0")}
              </p>
              <p className="lede">
                Based on verified running performances — not a judgment of worth.
              </p>
            </section>

            {prs.length > 0 ? (
              <section className="pr-grid">
                <p className="meta">Personal records</p>
                <ul>
                  {prs.map((pr) => (
                    <li key={pr.distance_key}>
                      <span>{DISTANCE_LABEL[pr.distance_key as PrDistance]}</span>
                      <strong>{formatPrTime(pr.time_seconds)}</strong>
                      <em>{pr.source === "strava" ? "Strava" : "Manual"}</em>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {(profile.running_tags ?? []).length > 0 ? (
              <div className="tag-row">
                {(profile.running_tags as string[]).map((tag) => (
                  <span key={tag} className="run-chip">
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <section className="private-gate">
            <h2>THIS PROFILE IS PRIVATE.</h2>
            <p className="lede">Follow to see their running world.</p>
          </section>
        )}

        {!isSelf && user ? (
          <FollowButton
            followeeId={profile.id}
            initialStatus={followStatus}
          />
        ) : null}
        {!user ? (
          <Link
            className="btn primary"
            href={`/login?next=${encodeURIComponent(`/u/${profile.handle}`)}`}
          >
            Log in to follow
          </Link>
        ) : null}
        {isSelf ? (
          <Link className="btn" href="/profile">
            Edit your profile
          </Link>
        ) : null}
      </article>
    </>
  );
}
