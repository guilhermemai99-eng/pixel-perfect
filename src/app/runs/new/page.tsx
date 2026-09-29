import { PageHeader } from "@/app/components/page-header";
import { CreateRunForm } from "./create-form";

export default async function NewRunPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <>
      <PageHeader variant="back" title="Back" backHref="/" />
      <section className="hero">
        <h1>Create run</h1>
      </section>
      <CreateRunForm error={error} />
    </>
  );
}
