import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  await requireUser("/profile/settings/security");
  return (
    <>
      <PageHeader
        variant="back"
        title="Security"
        backHref="/profile/settings"
      />
      <section className="identity-panel">
        <h1 className="identity-panel-title">Security</h1>
        <p className="lede">
          Password reset and session management ship with account security.
        </p>
      </section>
    </>
  );
}
