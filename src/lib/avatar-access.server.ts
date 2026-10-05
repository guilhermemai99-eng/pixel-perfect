import { createClient } from "@supabase/supabase-js";
import type { AvatarRunFact } from "@/lib/avatar-access";
import { canViewAvatar } from "@/lib/avatar-access";

type RunRow = {
  id: string;
  status: string;
  starts_at: string;
  host_id: string;
};

async function viewerIdFromRequest(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  if (!token || token.split(".").length !== 3) return null;

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims?.sub) return null;
  return String(data.claims.sub);
}

/** Missing profiles return null. Denied viewers return allowed: false. */
export async function avatarVisibleToRequest(request: Request, subjectId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id, is_public")
    .eq("id", subjectId)
    .maybeSingle();

  if (!profile) return null;
  if (profile.is_public) return { allowed: true, isPublic: true };

  const viewerId = await viewerIdFromRequest(request);
  if (viewerId === subjectId) return { allowed: true, isPublic: false };

  let activeFollow = false;
  if (viewerId) {
    const { data: follow } = await supabaseAdmin
      .from("follows")
      .select("follower_id")
      .eq("follower_id", viewerId)
      .eq("followee_id", subjectId)
      .eq("status", "active")
      .maybeSingle();
    activeFollow = Boolean(follow);
  }
  if (activeFollow && viewerId) {
    return { allowed: true, isPublic: false };
  }

  const { data: hosted } = await supabaseAdmin
    .from("social_runs")
    .select("id, status, starts_at, host_id")
    .eq("host_id", subjectId);
  const { data: going } = await supabaseAdmin
    .from("social_run_participants")
    .select("social_run_id")
    .eq("user_id", subjectId)
    .eq("rsvp_status", "going");

  const byId = new Map<string, RunRow>();
  for (const row of hosted ?? []) byId.set(row.id, row);

  const extraIds = (going ?? []).map((row) => row.social_run_id).filter((id) => !byId.has(id));
  if (extraIds.length > 0) {
    const { data: extra } = await supabaseAdmin
      .from("social_runs")
      .select("id, status, starts_at, host_id")
      .in("id", extraIds);
    for (const row of extra ?? []) byId.set(row.id, row);
  }

  const goingIds = new Set((going ?? []).map((row) => row.social_run_id));
  let viewerRunIds = new Set<string>();
  const runIds = [...byId.keys()];
  if (viewerId && runIds.length > 0) {
    const { data: mine } = await supabaseAdmin
      .from("social_run_participants")
      .select("social_run_id")
      .eq("user_id", viewerId)
      .in("social_run_id", runIds);
    viewerRunIds = new Set((mine ?? []).map((row) => row.social_run_id));
  }

  const runs: AvatarRunFact[] = [...byId.values()].map((row) => ({
    status: row.status,
    startsAt: row.starts_at,
    hostId: row.host_id,
    subjectIsHost: row.host_id === subjectId,
    subjectGoing: goingIds.has(row.id) || row.host_id === subjectId,
    viewerIsParticipant: viewerRunIds.has(row.id),
  }));

  return {
    allowed: canViewAvatar({
      profile: { isPublic: false },
      viewerId,
      subjectId,
      activeFollow,
      runs,
    }),
    isPublic: false,
  };
}
