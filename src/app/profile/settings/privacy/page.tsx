import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";
import { PrivacyToggle, FollowRequests } from "@/app/profile/profile-settings";

export const dynamic = "force-dynamic";

export default async function PrivacySettingsPage() {
  const { supabase, user } = await requireUser("/profile/settings/privacy");
  const { data } = await supabase
    .from("profiles")
    .select("is_public")
    .eq("id", user.id)
    .maybeSingle();

  const { data: pendingFollows } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("followee_id", user.id)
    .eq("status", "pending");

  let followRequests: {
    follower_id: string;
    display_name: string;
    handle: string;
  }[] = [];
  const ids = (pendingFollows ?? []).map((row) => row.follower_id);
  if (ids.length > 0) {
    const { data: people } = await supabase
      .from("profiles")
      .select("id, display_name, handle")
      .in("id", ids);
    followRequests = (people ?? []).map((row) => ({
      follower_id: row.id,
      display_name: row.display_name,
      handle: row.handle,
    }));
  }

  return (
    <>
      <PageHeader
        variant="back"
        title="Privacy"
        backHref="/profile/settings"
      />
      <PrivacyToggle isPublic={data?.is_public ?? true} />
      <section className="identity-panel">
        <h2 className="identity-panel-title">Who can see what</h2>
        <p className="lede">
          Public: photo, name, bio, PRs, score, and public runs are visible.
          Private: non-followers see only basic identity until they follow.
        </p>
      </section>
      <FollowRequests requests={followRequests} />
    </>
  );
}
