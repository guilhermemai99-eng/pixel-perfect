import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PreferencesPage() {
  await requireUser("/profile/settings/preferences");
  return (
    <>
      <PageHeader
        variant="back"
        title="Preferences"
        backHref="/profile/settings"
      />
      <section className="identity-panel">
        <h1 className="identity-panel-title">Preferences</h1>
        <p className="lede">Notification and pace defaults arrive next.</p>
      </section>
    </>
  );
}
