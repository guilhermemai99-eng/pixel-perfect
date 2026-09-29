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
  const fullSelect =
    "id, host_id, title, description, location_name, meeting_point, starts_at, distance_m, pace_min_seconds_per_km, pace_max_seconds_per_km, status, location_type, country, district, municipality, latitude, longitude";
  const minSelect =
    "id, host_id, title, description, location_name, meeting_point, starts_at, distance_m, pace_min_seconds_per_km, pace_max_seconds_per_km, status";

  let { data: run } = await supabase
    .from("social_runs")
    .select(fullSelect)
    .eq("id", id)
    .maybeSingle();

  if (!run) {
    const fallback = await supabase
      .from("social_runs")
      .select(minSelect)
      .eq("id", id)
      .maybeSingle();
    run = fallback.data
      ? {
          ...fallback.data,
          location_type: null,
          country: null,
          district: null,
          municipality: null,
          latitude: null,
          longitude: null,
        }
      : null;
  }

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
