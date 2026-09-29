import Link from "next/link";
import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";
import {
  DISTANCE_LABEL,
  computeAthleteScore,
  formatPrTime,
  type PrDistance,
} from "@/lib/athlete-score";

export const dynamic = "force-dynamic";

export default async function AthleteScorePage() {
  const { supabase, user } = await requireUser("/profile/score");
  const { data: prRows } = await supabase
    .from("running_prs")
    .select("distance_key, time_seconds")
    .eq("user_id", user.id);
  const result = computeAthleteScore(
    (prRows ?? []).map((row) => ({
      distanceKey: row.distance_key as PrDistance,
      timeSeconds: Number(row.time_seconds),
    })),
  );

  return (
    <>
      <PageHeader variant="back" title="Athlete score" backHref="/profile" />
      <section className="score-block">
        <p className="meta">Athlete score</p>
        <p className="score-value">
          {result.score === null
            ? "—"
            : String(result.score).padStart(3, "0")}
          {result.score !== null ? (
            <span className="score-denom"> / 100</span>
          ) : null}
        </p>
        <p className="lede">
          Based on verified running performances — not a judgment of worth.
        </p>
      </section>
      <section className="identity-panel">
        <h2 className="identity-panel-title">How it&apos;s calculated</h2>
        <p className="lede">{result.method}</p>
        {result.contributions.length === 0 ? (
          <p className="meta">Add a PR or connect Strava to unlock a score.</p>
        ) : (
          <ul className="pr-list">
            {result.contributions.map((row) => (
              <li key={row.distanceKey}>
                <span>{DISTANCE_LABEL[row.distanceKey]}</span>
                <strong>{row.score}</strong>
                <em>{formatPrTime(row.timeSeconds)}</em>
              </li>
            ))}
          </ul>
        )}
        <Link className="btn" href="/profile/prs">
          Edit PRs
        </Link>
      </section>
    </>
  );
}
