import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/app/components/avatar";
import { ProfileLink } from "@/app/components/profile-link";
import { PageHeader } from "@/app/components/page-header";
import { getUser } from "@/lib/auth";
import type { AvatarFace } from "@/lib/avatar";
import { DEMO_RUNS } from "@/lib/data/mock-runs";
import { formatRunDateTime } from "@/lib/format";
import { loadGoingFacesForRun } from "@/lib/going-faces";
import { formatPaceBand } from "@/lib/pace";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";
import {
  publicRunPlace,
  readLocationFields,
  runIsJoinable,
  SOCIAL_RUN_LOCATION_COLUMNS,
} from "@/lib/runs";
import { createCtaLabel, demoBannerCopy, goingLine } from "@/lib/voice";
import { HostControls } from "./host-controls";
import { RsvpControls } from "./rsvp-controls";

export const dynamic = "force-dynamic";

function distanceParts(distanceM: number) {
  const km = distanceM / 1000;
  if (Number.isInteger(km)) return { value: String(km), unit: "KM" };
  return { value: km.toFixed(1), unit: "KM" };
}

export default async function RunDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; created?: string }>;
}) {
  const { id } = await params;
  const { error: queryError, created } = await searchParams;

  const demoRun = DEMO_RUNS.find((item) => item.id === id) ?? null;
  const isDemo = Boolean(demoRun);

  if (!hasPublicSupabaseEnv() && !demoRun) {
    return (
      <>
        <PageHeader variant="back" title="Back" backHref="/" />
        <div className="empty-state">
          <h2>Well. That didn&apos;t run.</h2>
          <p className="lede">Try again in a moment.</p>
          <Link className="btn primary btn-xl" href="/runs/new">
            {createCtaLabel()}
          </Link>
        </div>
      </>
    );
  }

  type DetailRun = {
    id: string;
    host_id: string;
    title: string;
    description: string | null;
    location_name: string;
    meeting_point: string;
    starts_at: string;
    distance_m: number;
    pace_min_seconds_per_km: number;
    pace_max_seconds_per_km: number;
    status: string;
    organizer_name: string;
    going_count: number | null;
    location_type: string | null;
    country: string | null;
    district: string | null;
    municipality: string | null;
    latitude: number | null;
    longitude: number | null;
  };

  let run: DetailRun | null = demoRun
    ? {
        id: demoRun.id,
        host_id: demoRun.faces[0]?.userId ?? "demo-host",
        title: demoRun.title,
        description: null,
        location_name: demoRun.location_name,
        meeting_point: demoRun.meeting_point,
        starts_at: demoRun.starts_at,
        distance_m: demoRun.distance_m,
        pace_min_seconds_per_km: demoRun.pace_min_seconds_per_km,
        pace_max_seconds_per_km: demoRun.pace_max_seconds_per_km,
        status: "scheduled",
        organizer_name: demoRun.organizer_name,
        going_count: demoRun.going_count,
        location_type: demoRun.location_type,
        country: demoRun.country,
        district: demoRun.district,
        municipality: demoRun.municipality,
        latitude: demoRun.latitude,
        longitude: demoRun.longitude,
      }
    : null;

  const { supabase, user } = hasPublicSupabaseEnv()
    ? await getUser()
    : { supabase: null, user: null };

  if (!run && supabase) {
    const fullSelect =
      `id, host_id, title, description, location_name, meeting_point, starts_at, distance_m, pace_min_seconds_per_km, pace_max_seconds_per_km, status, organizer_name, going_count, ${SOCIAL_RUN_LOCATION_COLUMNS}`;
    const withCountsSelect =
      "id, host_id, title, description, location_name, meeting_point, starts_at, distance_m, pace_min_seconds_per_km, pace_max_seconds_per_km, status, organizer_name, going_count";
    const minSelect =
      "id, host_id, title, description, location_name, meeting_point, starts_at, distance_m, pace_min_seconds_per_km, pace_max_seconds_per_km, status, organizer_name";

    const emptyLocation = {
      location_type: null,
      country: null,
      district: null,
      municipality: null,
      latitude: null,
      longitude: null,
    };

    let { data } = await supabase
      .from("social_runs")
      .select(fullSelect)
      .eq("id", id)
      .maybeSingle();

    if (!data) {
      const withCounts = await supabase
        .from("social_runs")
        .select(withCountsSelect)
        .eq("id", id)
        .maybeSingle();
      data = withCounts.data
        ? { ...withCounts.data, ...emptyLocation }
        : null;
    }

    if (!data) {
      const fallback = await supabase
        .from("social_runs")
        .select(minSelect)
        .eq("id", id)
        .maybeSingle();
      data = fallback.data
        ? { ...fallback.data, going_count: null, ...emptyLocation }
        : null;
    }

    run = data as DetailRun | null;
  }

  if (!run) notFound();

  const joinable = runIsJoinable(run);
  const location = readLocationFields(run as unknown as Record<string, unknown>);
  const place = publicRunPlace({
    location_name: run.location_name,
    municipality: location.municipality,
    district: location.district,
    country: location.country,
  });
  const isHost = Boolean(user && run.host_id === user.id);
  let going = false;
  if (user && supabase && !isDemo) {
    const { data: participation } = await supabase
      .from("social_run_participants")
      .select("rsvp_status")
      .eq("social_run_id", id)
      .eq("user_id", user.id)
      .maybeSingle();
    going = participation?.rsvp_status === "going";
  }

  let goingCount =
    typeof run.going_count === "number" ? run.going_count : null;
  if (goingCount === null && isHost && supabase) {
    const { count, error } = await supabase
      .from("social_run_participants")
      .select("user_id", { count: "exact", head: true })
      .eq("social_run_id", id)
      .eq("rsvp_status", "going");
    if (!error && typeof count === "number") goingCount = count;
  }

  let host: AvatarFace | null = null;
  let participants: AvatarFace[] = [];
  if (isDemo && demoRun) {
    participants = demoRun.faces;
    host = demoRun.faces[0] ?? null;
  } else if (supabase) {
    const faces = await loadGoingFacesForRun(supabase, id);
    host = faces.host;
    participants = faces.participants;
  }

  const loginHref = `/login?next=${encodeURIComponent(`/runs/${id}`)}`;
  const hostFace =
    host ??
    (run.host_id
      ? {
          userId: String(run.host_id),
          displayName: run.organizer_name || "Organizer",
          avatarPath: null as string | null,
        }
      : null);
  const { value, unit } = distanceParts(run.distance_m);
  const social = goingLine(goingCount);

  return (
    <>
      <PageHeader variant="back" title="Back" backHref="/" />

      {isDemo ? (
        <p className="home-demo-banner" role="status">
          {demoBannerCopy()}
        </p>
      ) : null}

      {created ? (
        <p className="run-ready" role="status">RUN READY. ✓</p>
      ) : null}

      <article className={going ? "run-event is-going" : "run-event"}>
        {run.status === "cancelled" ? <p className="meta">Cancelled</p> : null}

        <div className="run-event-hero">
          {going ? <p className="run-going-tag" role="status">YOU&apos;RE GOING ✓</p> : null}
          <p className="run-card-when">{formatRunDateTime(run.starts_at)}</p>
          <div className="run-event-distance">
            <span className="run-card-km" style={{ viewTransitionName: `run-km-${id}` }}>{value}</span>
            <span className="run-card-unit">{unit}</span>
          </div>
          <h1 className="run-event-title">{run.title}</h1>
        </div>

        <dl className="run-card-stats run-event-stats">
          <div>
            <dt>
              {new Date(run.starts_at)
                .toLocaleDateString("en-GB", { weekday: "long" })
                .toUpperCase()}
            </dt>
            <dd>
              {new Date(run.starts_at).toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              })}
            </dd>
          </div>
          <div>
            <dt>Expected pace</dt>
            <dd>
              {formatPaceBand(run.pace_min_seconds_per_km, run.pace_max_seconds_per_km)}
            </dd>
          </div>
          <div>
            <dt>Runners</dt>
            <dd>{goingCount ?? participants.length}</dd>
          </div>
        </dl>

        <div className="run-event-meta">
          <div>
            <p className="meta">Meet</p>
            <p className="run-event-value">{run.meeting_point}</p>
            <p className="run-card-place">
              <span className="run-card-place-primary">{place.primary}</span>
              {place.secondary ? (
                <span className="run-card-place-secondary">{place.secondary}</span>
              ) : null}
            </p>
          </div>
          {hostFace ? (
            <ProfileLink handle={hostFace.handle} className="run-host-row">
              <Avatar
                name={hostFace.displayName}
                userId={hostFace.userId}
                avatarPath={hostFace.avatarPath}
                size="md"
                alt={hostFace.displayName}
                expandable
              />
              <div>
                <p className="meta">Host</p>
                <p className="run-event-value">{hostFace.displayName}</p>
              </div>
            </ProfileLink>
          ) : null}
        </div>

        {run.description ? <p className="lede">{run.description}</p> : null}

        <section className="run-event-people">
          <div className="home-board-head" style={{ borderTop: "none", paddingLeft: 0, paddingRight: 0 }}>
            <h2>{social ?? "Participants"}</h2>
          </div>
          {participants.length > 0 ? (
            <ul className="run-participant-list">
              {participants.map((face) => (
                <li key={face.userId} className="run-participant">
                  <ProfileLink handle={face.handle} className="run-participant-link">
                    <Avatar
                      name={face.displayName}
                      userId={face.userId}
                      avatarPath={face.avatarPath}
                      size="sm"
                      alt={face.displayName}
                      expandable
                    />
                    <span>
                      {face.displayName}
                      {host && face.userId === host.userId ? (
                        <span className="meta"> · Host</span>
                      ) : null}
                    </span>
                  </ProfileLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="lede">Nobody in yet. Be first.</p>
          )}
        </section>

        {queryError ? <p className="form-error">{queryError}</p> : null}

        <div className="run-event-actions">
          {isDemo ? (
            <Link className="btn primary btn-xl run-join-cta" href="/runs/new">
              {createCtaLabel()}
            </Link>
          ) : null}

          {!isDemo && joinable && !user ? (
            <Link className="btn primary btn-xl run-join-cta" href={loginHref}>
              I&apos;M IN
            </Link>
          ) : null}

          {!isDemo && user && run.status === "scheduled" && (joinable || going) ? (
            <RsvpControls runId={id} going={going} />
          ) : null}

          {!isDemo && isHost && run.status === "scheduled" ? (
            <HostControls runId={id} />
          ) : null}
        </div>

        {run.status === "cancelled" ? (
          <p className="lede">This run is cancelled.</p>
        ) : null}

        {!isDemo && !joinable && !going && run.status === "scheduled" ? (
          <p className="lede">This run is no longer joinable.</p>
        ) : null}
      </article>
    </>
  );
}
