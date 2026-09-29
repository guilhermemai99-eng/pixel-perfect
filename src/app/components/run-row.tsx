import { formatGoingCount, formatOrganizer, formatRunDateTime } from "@/lib/format";
import { formatDistanceKm, formatPaceBand } from "@/lib/pace";
import { publicRunPlace, type JoinableRun } from "@/lib/runs";
import type { AvatarFace } from "@/lib/avatar";
import { AvatarStack } from "@/app/components/avatar-stack";
import Link from "next/link";

export function RunRow({
  run,
  ctaLabel,
  faces,
}: {
  run: JoinableRun;
  ctaLabel?: string;
  faces?: AvatarFace[];
}) {
  const href = `/runs/${run.id}`;
  const place = publicRunPlace(run);
  const stackFaces = faces ?? [];
  const going = run.going_count;

  return (
    <article className="run-row">
      <p className="run-when">{formatRunDateTime(run.starts_at)}</p>
      <div className="run-row-title">
        <Link href={href} className="run-row-main">
          <h2>{run.title}</h2>
        </Link>
        {ctaLabel ? (
          <Link className="btn primary run-row-cta" href={href}>
            {ctaLabel}
          </Link>
        ) : null}
      </div>
      <p className="run-stats">
        {formatDistanceKm(run.distance_m)} ·{" "}
        {formatPaceBand(
          run.pace_min_seconds_per_km,
          run.pace_max_seconds_per_km,
        )}
      </p>
      <p className="run-place">
        <span className="run-place-primary">
          <span aria-hidden>📍</span> {place.primary}
        </span>
        {place.secondary ? (
          <span className="run-place-secondary">{place.secondary}</span>
        ) : null}
        <span className="run-row-sub">{formatOrganizer(run.organizer_name)}</span>
        {typeof going === "number" ? (
          <span className="run-row-sub">{formatGoingCount(going)}</span>
        ) : null}
      </p>
      {stackFaces.length > 0 ? (
        <div className="run-row-faces">
          <AvatarStack
            faces={stackFaces}
            total={typeof going === "number" ? going : stackFaces.length}
          />
        </div>
      ) : null}
    </article>
  );
}
