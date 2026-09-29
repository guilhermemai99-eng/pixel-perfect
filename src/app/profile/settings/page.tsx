import Link from "next/link";
import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ROWS = [
  { href: "/profile/settings/account", label: "Account", hint: "Email, name, security" },
  { href: "/profile/settings/profile", label: "Profile", hint: "Photo, bio, place" },
  { href: "/profile/settings/privacy", label: "Privacy", hint: "Public or private" },
  { href: "/profile/settings/strava", label: "Strava", hint: "Connect and sync" },
  { href: "/profile/settings/preferences", label: "Preferences", hint: "Coming soon" },
  { href: "/profile/settings/appearance", label: "Appearance", hint: "Coming soon" },
  { href: "/profile/settings/security", label: "Security", hint: "Coming soon" },
] as const;

export default async function SettingsPage() {
  await requireUser("/profile/settings");

  return (
    <>
      <PageHeader variant="back" title="Settings" backHref="/profile" />
      <section className="page-section">
        <h1 className="home-headline">CONTROL.</h1>
        <p className="lede">Account settings live here — not on your identity page.</p>
      </section>
      <nav className="settings-list" aria-label="Settings">
        {ROWS.map((row) => (
          <Link key={row.href} className="settings-row" href={row.href}>
            <div>
              <strong>{row.label}</strong>
              <p className="meta">{row.hint}</p>
            </div>
            <span aria-hidden>→</span>
          </Link>
        ))}
      </nav>
      <form className="profile-actions" action="/api/auth/sign-out" method="post">
        <button className="btn" type="submit">
          Log out
        </button>
      </form>
    </>
  );
}
