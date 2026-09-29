import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";
import { hasStravaConfig } from "@/lib/strava/env";
import { StravaPanel } from "@/app/profile/profile-settings";

export const dynamic = "force-dynamic";

export default async function StravaSettingsPage() {
  const { supabase, user } = await requireUser("/profile/settings/strava");
  const { data } = await supabase
    .from("strava_connections")
    .select("athlete_id, updated_at, scopes")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <>
      <PageHeader
        variant="back"
        title="Strava"
        backHref="/profile/settings"
      />
      <StravaPanel
        connected={Boolean(data)}
        configured={hasStravaConfig()}
      />
      {data ? (
        <section className="identity-panel">
          <p className="meta">Last sync touch</p>
          <p className="lede">
            {data.updated_at
              ? new Date(data.updated_at).toLocaleString()
              : "—"}
          </p>
          <p className="meta">Scopes</p>
          <p className="lede">{data.scopes || "read"}</p>
        </section>
      ) : null}
    </>
  );
}
