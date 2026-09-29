import { PageHeader } from "@/app/components/page-header";
import { requireUser } from "@/lib/auth";
import { PrEditor } from "@/app/profile/profile-settings";

export const dynamic = "force-dynamic";

export default async function ProfilePrsPage() {
  const { supabase, user } = await requireUser("/profile/prs");
  const { data } = await supabase
    .from("running_prs")
    .select("distance_key, time_seconds, source")
    .eq("user_id", user.id);

  return (
    <>
      <PageHeader variant="back" title="Personal records" backHref="/profile" />
      <PrEditor prs={data ?? []} />
    </>
  );
}
