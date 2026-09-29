import Link from "next/link";
import { AvatarStack } from "@/app/components/avatar-stack";
import type { AvatarFace } from "@/lib/avatar";
import { formatRunDateTime } from "@/lib/format";
import { formatPaceBand } from "@/lib/pace";
import { publicRunPlace, type JoinableRun } from "@/lib/runs";
import { goingLine, joinCtaLabel } from "@/lib/voice";

function distanceParts(distanceM: number) {
  const km = distanceM / 1000;
  if (Number.isInteger(km)) {
    return { value: String(km), unit: "KM" };
  }
  return { value: km.toFixed(1), unit: "KM" };
}

export function RunCard({
  run,
  faces,
  vibe,
  ctaLabel,
  href,
  demo = false,
  index = 0,
  compact = false,
  joined = false,
}: {
  run: JoinableRun;
  faces?: AvatarFace[];
  vibe?: string;
  ctaLabel?: string;
  href?: string;
  demo?: boolean;
  index?: number;
  /** Compact card for progressive lists — less copy, still tappable. */
  compact?: boolean;
  /** The signed-in user is already going. */
  joined?: boolean;
}) {
  const place = publicRunPlace(run);
  const stackFaces = faces ?? [];
  const going = run.going_count;
  const social = goingLine(going);
  const { value, unit } = distanceParts(run.distance_m);
  const target = href ?? `/runs/${run.id}`;
  const label = ctaLabel ?? joinCtaLabel();

  return (
    <article
      className={`${compact ? "run-card run-card-compact" : "run-card"}${joined ? " is-joined" : ""}`}
      style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
    >
      <div className="run-card-body">
        <div className="run-card-top">
          <p className="run-card-when">{formatRunDateTime(run.starts_at)}</p>
          {joined ? <span className="run-chip run-chip-joined">You&apos;re in ✓</span> : null}
          {vibe ? <span className="run-chip">{vibe}</span> : null}
          {demo ? <span className="run-chip run-chip-demo">Demo</span> : null}
        </div>

        <div className="run-card-main">
          <Link href={target} className="run-card-distance">
            <span className="run-card-km" style={{ viewTransitionName: `run-km-${run.id}` }}>{value}</span>
            <span className="run-card-unit">{unit}</span>
          </Link>
          <div className="run-card-copy">
            <Link href={target} className="run-card-title">
              <h2>{run.title}</h2>
            </Link>
            <p className="run-card-pace">
              {formatPaceBand(
                run.pace_min_seconds_per_km,
                run.pace_max_seconds_per_km,
              )}
              <span className="run-card-pace-unit"> /km</span>
            </p>
            {!compact ? (
              <>
                <p className="run-card-place">
                  <span className="run-card-place-primary">{place.primary}</span>
                  {place.secondary ? (
                    <span className="run-card-place-secondary">
                      {place.secondary}
                    </span>
                  ) : null}
                </p>
                <p className="run-card-host">Host · {run.organizer_name}</p>
              </>
            ) : (
              <p className="run-card-place">
                <span className="run-card-place-primary">{place.primary}</span>
              </p>
            )}
          </div>
        </div>

        {!compact ? (
          <dl className="run-card-stats">
            <div>
              <dt>Pace</dt>
              <dd>{formatPaceBand(run.pace_min_seconds_per_km, run.pace_max_seconds_per_km)}</dd>
            </div>
            <div>
              <dt>{new Date(run.starts_at).toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase()}</dt>
              <dd>
                {new Date(run.starts_at).toLocaleTimeString("en-GB", {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                })}
              </dd>
            </div>
            <div>
              <dt>Runners</dt>
              <dd>{typeof going === "number" ? going : stackFaces.length}</dd>
            </div>
          </dl>
        ) : null}

        <div className="run-card-foot">
          <div className="run-card-social">
            {stackFaces.length > 0 ? (
              <AvatarStack
                faces={stackFaces}
                total={typeof going === "number" ? going : stackFaces.length}
              />
            ) : null}
            {social ? <p className="run-card-going">{social}</p> : null}
          </div>
          <Link className="btn primary run-card-cta" href={target}>
            {joined ? "View" : label}
          </Link>
        </div>
      </div>
    </article>
  );
}
