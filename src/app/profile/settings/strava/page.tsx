import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";
import { getStravaStatus } from "@/lib/strava.functions";
import { StravaPanel } from "@/app/profile/profile-settings";

export const dynamic = "force-dynamic";

export default async function StravaSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; strava?: string }>;
}) {
  const params = await searchParams;
  await requireUser("/profile/settings/strava");
  const status = await getStravaStatus();
  const data = status.connection;

  return (
    <>
      <PageHeader variant="back" title="Strava" backHref="/profile/settings" />
      <StravaPanel
        connected={Boolean(data)}
        configured={status.configured}
        canReadActivities={data?.canReadActivities ?? false}
        notice={!params.error && params.strava === "connected" ? "Strava connected." : null}
        initialError={params.error ?? null}
      />
      {data ? (
        <section className="identity-panel">
          <p className="meta">Last sync touch</p>
          <p className="lede">
            {data.updated_at ? new Date(data.updated_at).toLocaleString() : "—"}
          </p>
          <p className="meta">Scopes</p>
          <p className="lede">{data.scopes || "read"}</p>
        </section>
      ) : null}
    </>
  );
}
