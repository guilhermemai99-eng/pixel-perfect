import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";
import { PrEditor } from "@/app/profile/profile-settings";
import {
  DISTANCE_LABEL,
  formatPrTime,
  type PrDistance,
} from "@/lib/athlete-score";

const PR_KM: Record<string, number> = {
  "5k": 5,
  "10k": 10,
  half: 21.0975,
  marathon: 42.195,
};

export const dynamic = "force-dynamic";

export default async function ProfilePrsPage() {
  const { supabase, user } = await requireUser("/profile/prs");
  const { data } = await supabase
    .from("running_prs")
    .select("distance_key, time_seconds, source")
    .eq("user_id", user.id);

  const order: PrDistance[] = ["5k", "10k", "half", "marathon"] as PrDistance[];
  const rows = data ?? [];

  return (
    <>
      <PageHeader variant="back" title="Personal records" backHref="/profile" />
      {rows.length > 0 ? (
        <section className="pr-collection" aria-label="Your PRs">
          {order.map((key) => {
            const row = rows.find((r) => r.distance_key === key);
            if (!row) return null;
            const km = PR_KM[key as string];
            const secs = Number(row.time_seconds);
            const pace = km ? Math.round(secs / km) : null;
            return (
              <details key={key} className="pr-tile">
                <summary>
                  <span className="pr-tile-dist">{DISTANCE_LABEL[key]}</span>
                  <strong className="pr-tile-time">{formatPrTime(secs)}</strong>
                </summary>
                <dl className="pr-tile-detail">
                  {pace ? (
                    <>
                      <dt>Pace</dt>
                      <dd>{`${Math.floor(pace / 60)}:${String(pace % 60).padStart(2, "0")} /km`}</dd>
                    </>
                  ) : null}
                  <dt>Source</dt>
                  <dd>{row.source === "strava" ? "Powered by Strava" : "Added by you"}</dd>
                </dl>
              </details>
            );
          })}
        </section>
      ) : null}
      <PrEditor prs={rows} />
    </>
  );
}
