import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";
import { EditRunForm } from "./edit-form";

export const dynamic = "force-dynamic";

export default async function EditRunPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;

  if (!hasPublicSupabaseEnv()) {
    redirect(`/runs/${id}`);
  }

  const { supabase, user } = await requireUser(`/runs/${id}/edit`);
  const { data: run, error: loadError } = await supabase
    .from("social_runs")
    .select(
      "id, host_id, title, description, location_name, meeting_point, starts_at, distance_m, pace_min_seconds_per_km, pace_max_seconds_per_km, status, location_type, country, district, municipality, latitude, longitude",
    )
    .eq("id", id)
    .maybeSingle();

  if (loadError) console.error("edit run failed", loadError);

  if (!run) notFound();
  if (run.host_id !== user.id || run.status !== "scheduled") {
    redirect(`/runs/${id}`);
  }

  return (
    <>
      <PageHeader variant="back" title="Back" backHref={`/runs/${id}`} />
      <section className="hero">
        <h1>Edit run</h1>
      </section>
      <EditRunForm run={run} error={error} />
    </>
  );
}
