import { PageHeader } from "@/app/components/page-header";
import { requireUser, ensureProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function RunningIdentityPage() {
  const { supabase, user } = await requireUser("/profile/identity");
  await ensureProfile(supabase, user);
  const { data } = await supabase
    .from("profiles")
    .select(
      "running_tags, experience_band, typical_distance, typical_pace_seconds, location_name",
    )
    .eq("id", user.id)
    .maybeSingle();

  const tags = (data?.running_tags as string[] | null) ?? [];

  return (
    <>
      <PageHeader variant="back" title="Running identity" backHref="/profile" />
      <section className="identity-panel">
        <h1 className="identity-panel-title">Who you are on the road</h1>
        <p className="lede">
          {data?.location_name?.trim() || "Place not set"} ·{" "}
          {data?.experience_band || "Experience open"} ·{" "}
          {data?.typical_distance || "Distance open"}
        </p>
        {tags.length ? (
          <div className="tag-row">
            {tags.map((tag) => (
              <span key={tag} className="run-chip">
                {tag}
              </span>
            ))}
          </div>
        ) : (
          <p className="meta">No tags yet — edit via onboarding or settings.</p>
        )}
      </section>
    </>
  );
}
