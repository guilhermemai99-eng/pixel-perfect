import type { AvatarFace } from "@/lib/avatar";
import { getUser } from "@/lib/auth";
import { loadGoingFacesByRun } from "@/lib/going-faces";
import {
  JOINABLE_RUN_COLUMNS,
  JOINABLE_RUN_COLUMNS_MIN,
  JOINABLE_RUN_COLUMNS_WITH_COUNTS,
  toJoinableRuns,
  type JoinableRun,
} from "@/lib/runs";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";

export type FriendRunItem = {
  run: JoinableRun;
  faces: AvatarFace[];
  friendNames: string[];
};

export type FriendRunsResult = {
  items: FriendRunItem[];
  friendCount: number;
  signedIn: boolean;
};

const WITH_HOST = `${JOINABLE_RUN_COLUMNS}, host_id`;
const WITH_HOST_COUNTS = `${JOINABLE_RUN_COLUMNS_WITH_COUNTS}, host_id`;
const WITH_HOST_MIN = `${JOINABLE_RUN_COLUMNS_MIN}, host_id`;

/**
 * HOME social world: upcoming runs that people I follow are hosting or going to.
 * Distinct from Discover. Dedupes by run id when merging host + RSVP sources.
 */
export async function loadFriendRuns(limit = 12): Promise<FriendRunsResult> {
  if (!hasPublicSupabaseEnv()) {
    return { items: [], friendCount: 0, signedIn: false };
  }

  const { supabase, user } = await getUser();
  if (!user) return { items: [], friendCount: 0, signedIn: false };

  const { data: follows } = await supabase
    .from("follows")
    .select("followee_id")
    .eq("follower_id", user.id)
    .eq("status", "active");

  const friendIds = (follows ?? []).map((row) => row.followee_id as string);
  if (friendIds.length === 0) {
    return { items: [], friendCount: 0, signedIn: true };
  }

  const { data: friends } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", friendIds);

  const nameById = new Map(
    (friends ?? []).map((row) => [row.id as string, row.display_name as string]),
  );

  const now = new Date().toISOString();
  const friendsOnRun = new Map<string, string[]>();

  function remember(runId: string, userId: string) {
    const name = nameById.get(userId);
    if (!name) return;
    const list = friendsOnRun.get(runId) ?? [];
    if (!list.includes(name)) list.push(name);
    friendsOnRun.set(runId, list);
  }

  const hosted = await supabase
    .from("social_runs")
    .select(WITH_HOST)
    .in("host_id", friendIds)
    .eq("status", "scheduled")
    .gt("starts_at", now)
    .order("starts_at", { ascending: true })
    .limit(limit);

  let hostedRows = hosted.data as Record<string, unknown>[] | null;
  if (hosted.error) {
    const fallback = await supabase
      .from("social_runs")
      .select(WITH_HOST_COUNTS)
      .in("host_id", friendIds)
      .eq("status", "scheduled")
      .gt("starts_at", now)
      .order("starts_at", { ascending: true })
      .limit(limit);
    hostedRows = (
      fallback.error
        ? (
            await supabase
              .from("social_runs")
              .select(WITH_HOST_MIN)
              .in("host_id", friendIds)
              .eq("status", "scheduled")
              .gt("starts_at", now)
              .order("starts_at", { ascending: true })
              .limit(limit)
          ).data
        : fallback.data
    ) as Record<string, unknown>[] | null;
  }

  for (const row of hostedRows ?? []) {
    remember(String(row.id), String(row.host_id));
  }

  const { data: rsvps } = await supabase
    .from("social_run_participants")
    .select("social_run_id, user_id")
    .in("user_id", friendIds)
    .eq("rsvp_status", "going");

  for (const row of rsvps ?? []) {
    remember(row.social_run_id as string, row.user_id as string);
  }

  const goingRunIds = [
    ...new Set((rsvps ?? []).map((row) => row.social_run_id as string)),
  ];

  let goingRows: unknown = [];
  if (goingRunIds.length > 0) {
    const going = await supabase
      .from("social_runs")
      .select(JOINABLE_RUN_COLUMNS)
      .in("id", goingRunIds)
      .eq("status", "scheduled")
      .gt("starts_at", now)
      .order("starts_at", { ascending: true })
      .limit(limit);
    goingRows = going.error
      ? (
          await supabase
            .from("social_runs")
            .select(JOINABLE_RUN_COLUMNS_MIN)
            .in("id", goingRunIds)
            .eq("status", "scheduled")
            .gt("starts_at", now)
            .order("starts_at", { ascending: true })
            .limit(limit)
        ).data
      : going.data;
  }

  const byId = new Map<string, JoinableRun>();
  for (const run of [
    ...toJoinableRuns(hostedRows),
    ...toJoinableRuns(goingRows),
  ]) {
    byId.set(run.id, run);
  }

  const runs = [...byId.values()]
    .sort(
      (a, b) =>
        new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
    )
    .slice(0, limit);

  let facesByRun = new Map<string, AvatarFace[]>();
  try {
    facesByRun = await loadGoingFacesByRun(
      supabase,
      runs.map((run) => run.id),
      3,
    );
  } catch (error) {
    console.error("friend faces failed", error);
  }

  return {
    signedIn: true,
    friendCount: friendIds.length,
    items: runs.map((run) => ({
      run,
      faces: facesByRun.get(run.id) ?? [],
      friendNames: friendsOnRun.get(run.id) ?? [],
    })),
  };
}
