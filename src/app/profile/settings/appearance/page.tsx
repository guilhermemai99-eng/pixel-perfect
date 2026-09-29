import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppearancePage() {
  await requireUser("/profile/settings/appearance");
  return (
    <>
      <PageHeader
        variant="back"
        title="Appearance"
        backHref="/profile/settings"
      />
      <section className="identity-panel">
        <h1 className="identity-panel-title">Appearance</h1>
        <p className="lede">
          PULSE ships light cream · black · acid lime. Theme switches later.
        </p>
      </section>
    </>
  );
}
