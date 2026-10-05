import { PageHeader } from "@/app/components/page-header";
import { getUser } from "@/lib/auth";
import { CreateRunForm } from "./create-form";

export default async function NewRunPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  let boardEmpty = false;
  try {
    const { supabase } = await getUser();
    const { count } = await supabase
      .from("social_runs")
      .select("id", { count: "exact", head: true })
      .eq("status", "scheduled")
      .gt("starts_at", new Date().toISOString());
    boardEmpty = (count ?? 0) === 0;
  } catch {
    boardEmpty = false;
  }

  return (
    <>
      <PageHeader variant="back" title="Back" backHref="/" />
      <section className="hero">
        <h1>Create run</h1>
      </section>
      {boardEmpty ? (
        <section className="create-empty" aria-label="No runs yet">
          <p className="empty-mark" aria-hidden>
            PULSE
          </p>
          <h2>NO RUNS ON THE BOARD YET.</h2>
          <p className="lede">Be the first. Pick a time and a pace — people will find it.</p>
        </section>
      ) : null}
      <CreateRunForm error={error} />
    </>
  );
}
