import Link from "next/link";
import { EmptyState } from "@/app/components/empty-state";
import { PageHeader } from "@/app/components/page-header";
import { RunCard } from "@/app/components/run-card";
import { SectionHeader } from "@/app/components/section-header";
import { Avatar } from "@/app/components/avatar";
import { ProfileLink } from "@/app/components/profile-link";
import type { AvatarFace } from "@/lib/avatar";
import { getUser } from "@/lib/auth";
import { DEMO_RUNS } from "@/lib/data/mock-runs";
import { loadGoingFacesByRun } from "@/lib/going-faces";
import {
  rankRunnerMatches,
  type MatchCandidate,
} from "@/lib/runner-match";
import {
  listJoinableRuns,
  normalizeLocationQuery,
  type JoinableRun,
} from "@/lib/runs";
import { loadJoinedRunIds } from "@/lib/joined-runs";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { createCtaLabel } from "@/lib/voice";
import { LocationPickerBar } from "./location-picker-bar";

export const dynamic = "force-dynamic";

type DiscoverItem = {
  run: JoinableRun;
  faces: AvatarFace[];
  vibe?: string;
};

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q: rawQuery } = await searchParams;
  const query = normalizeLocationQuery(rawQuery);
  const { runs, error } = await listJoinableRuns(query || undefined);

  let facesByRun = new Map<string, AvatarFace[]>();
  if (!error && runs.length > 0 && hasPublicSupabaseEnv()) {
    try {
      const supabase = await createClient();
      facesByRun = await loadGoingFacesByRun(
        supabase,
        runs.map((run) => run.id),
        3,
      );
    } catch (facesError) {
      console.error("discover faces failed", facesError);
    }
  }

  const useDemo = Boolean(error) || runs.length === 0;
  let items: DiscoverItem[];

  if (useDemo) {
    items = DEMO_RUNS.filter((run) => {
      if (!query) return true;
      const hay =
        `${run.location_name} ${run.municipality ?? ""} ${run.title}`.toLowerCase();
      return hay.includes(query.toLowerCase());
    }).map((run) => ({
      run,
      faces: run.faces,
      vibe: run.vibe,
    }));
  } else {
    items = runs.map((run) => ({
      run,
      faces: facesByRun.get(run.id) ?? [],
    }));
  }

  // Progressive: few on Discover; full list on /discover/runs
  const runPreview = items.slice(0, 3);

  let matches: ReturnType<typeof rankRunnerMatches> = [];
  if (hasPublicSupabaseEnv()) {
    try {
      const { supabase, user } = await getUser();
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
            .limit(40);
          matches = rankRunnerMatches(
            self as MatchCandidate,
            (others ?? []) as MatchCandidate[],
            6,
          );
        }
      }
    } catch (matchError) {
      console.error("runner match failed", matchError);
    }
  }
  const peoplePreview = matches.slice(0, 3);

  const joinedIds = await loadJoinedRunIds(runPreview.map((i) => i.run.id));

  return (
    <>
      <PageHeader variant="title" title="Discover" />
      <section className="home-compact">
        <p className="home-kicker">What&apos;s out there</p>
        <h1 className="home-headline">WHERE DO YOU WANT TO RUN?</h1>
        <p className="home-support">
          New opportunities near a place you choose — not your social feed.
        </p>
      </section>

      <div className="page-section">
        <LocationPickerBar current={query} />
      </div>

      {useDemo && items.length > 0 ? (
        <p className="home-demo-banner" role="status">
          Live list quiet — showing demo runs.
        </p>
      ) : null}

      <section className="page-section">
        <SectionHeader
          title="Runs near you"
          meta={
            items.length
              ? `${items.length}`
              : undefined
          }
          href={items.length > 3 ? `/discover/runs${query ? `?q=${encodeURIComponent(query)}` : ""}` : undefined}
        />
        {runPreview.length === 0 ? (
          <EmptyState
            title="NOTHING HERE YET."
            body="Try another location — or plant the first run."
            primaryHref="/runs/new"
            primaryLabel={createCtaLabel()}
            secondaryHref={query ? "/discover" : undefined}
            secondaryLabel={query ? "Clear place" : undefined}
          />
        ) : (
          <div className="run-board">
            {runPreview.map((item, index) => (
              <RunCard
                key={item.run.id}
                run={item.run}
                faces={item.faces}
                vibe={item.vibe}
                demo={useDemo}
                index={index}
                compact
                joined={joinedIds.has(item.run.id)}
              />
            ))}
          </div>
        )}
      </section>

      <section className="page-section">
        <SectionHeader
          title="People you'd actually run with"
          href={peoplePreview.length ? "/discover/people" : undefined}
        />
        {peoplePreview.length === 0 ? (
          <p className="lede">
            Follow public runners after you set pace and place on your profile.
          </p>
        ) : (
          <ul className="match-list">
            {peoplePreview.map((match) => (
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
                    <ul className="match-chips">
                      {match.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </ProfileLink>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="page-section identity-panel">
        <SectionHeader title="Run clubs" />
        <p className="lede">Clubs come later. For now — people and runs.</p>
        <Link className="btn" href="/runs/new">
          Create a social run
        </Link>
      </section>
    </>
  );
}
