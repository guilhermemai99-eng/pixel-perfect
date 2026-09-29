import { PageHeader } from "@/app/components/page-header";
import { ensureProfile, requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  const { supabase, user } = await requireUser("/profile/settings/account");
  const profile = await ensureProfile(supabase, user);

  return (
    <>
      <PageHeader
        variant="back"
        title="Account"
        backHref="/profile/settings"
      />
      <section className="identity-panel">
        <h1 className="identity-panel-title">Account</h1>
        <p className="meta">Email</p>
        <p className="lede">{user.email ?? "—"}</p>
        <p className="meta">Username</p>
        <p className="lede">@{profile.handle}</p>
        <p className="meta">Name</p>
        <p className="lede">{profile.display_name}</p>
        <p className="lede">
          Password and delete-account flows ship next. Sign out from Settings.
        </p>
      </section>
    </>
  );
}
