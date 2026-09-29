import { PageHeader } from "@/app/components/page-header";
import { ensureProfile, requireUser } from "@/lib/auth";
import { ProfilePerson } from "@/app/profile/profile-person";

export const dynamic = "force-dynamic";

export default async function ProfileSettingsPage() {
  const { supabase, user } = await requireUser("/profile/settings/profile");
  const profile = await ensureProfile(supabase, user);
  const { data } = await supabase
    .from("profiles")
    .select("id, handle, display_name, bio, location_name, avatar_path")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <>
      <PageHeader
        variant="back"
        title="Profile"
        backHref="/profile/settings"
      />
      <ProfilePerson
        profile={{
          id: data?.id ?? profile.id,
          handle: data?.handle ?? profile.handle,
          display_name: data?.display_name ?? profile.display_name,
          bio: data?.bio ?? profile.bio,
          location_name: data?.location_name ?? profile.location_name,
          avatar_path: data?.avatar_path ?? profile.avatar_path,
        }}
      />
    </>
  );
}
