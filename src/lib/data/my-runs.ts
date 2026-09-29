import type { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth";
import {
  JOINABLE_RUN_COLUMNS,
  JOINABLE_RUN_COLUMNS_MIN,
  JOINABLE_RUN_COLUMNS_WITH_COUNTS,
  toJoinableRuns,
  type JoinableRun,
} from "@/lib/runs";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type MyRunsBundle = {
  upcomingHosted: JoinableRun[];
  upcomingGoing: JoinableRun[];
  upcoming: JoinableRun[];
};

async function selectUpcomingByHost(
  supabase: Supabase,
  userId: string,
  now: string,
) {
  const full = await supabase
    .from("social_runs")
    .select(JOINABLE_RUN_COLUMNS)
    .eq("host_id", userId)
    .eq("status", "scheduled")
    .gt("starts_at", now)
    .order("starts_at", { ascending: true });
  if (!full.error) return toJoinableRuns(full.data);
  const counts = await supabase
    .from("social_runs")
    .select(JOINABLE_RUN_COLUMNS_WITH_COUNTS)
    .eq("host_id", userId)
    .eq("status", "scheduled")
    .gt("starts_at", now)
    .order("starts_at", { ascending: true });
  if (!counts.error) return toJoinableRuns(counts.data);
  const min = await supabase
    .from("social_runs")
    .select(JOINABLE_RUN_COLUMNS_MIN)
    .eq("host_id", userId)
    .eq("status", "scheduled")
    .gt("starts_at", now)
    .order("starts_at", { ascending: true });
  return toJoinableRuns(min.data);
}

export async function loadMyRuns(): Promise<MyRunsBundle> {
  const empty: MyRunsBundle = {
    upcomingHosted: [],
    upcomingGoing: [],
    upcoming: [],
  };
  if (!hasPublicSupabaseEnv()) return empty;

  const { supabase, user } = await getUser();
  if (!user) return empty;

  const now = new Date().toISOString();
  const hosted = await selectUpcomingByHost(supabase, user.id, now);
  const hostedIds = new Set(hosted.map((run) => run.id));

  const { data: rsvps } = await supabase
    .from("social_run_participants")
    .select("social_run_id")
    .eq("user_id", user.id)
    .eq("rsvp_status", "going");

  const goingIds = (rsvps ?? [])
    .map((row) => row.social_run_id as string)
    .filter((id) => !hostedIds.has(id));

  let going: JoinableRun[] = [];
  if (goingIds.length > 0) {
    const full = await supabase
      .from("social_runs")
      .select(JOINABLE_RUN_COLUMNS)
      .in("id", goingIds)
      .eq("status", "scheduled")
      .gt("starts_at", now)
      .order("starts_at", { ascending: true });
    if (!full.error) {
      going = toJoinableRuns(full.data);
    } else {
      const min = await supabase
        .from("social_runs")
        .select(JOINABLE_RUN_COLUMNS_MIN)
        .in("id", goingIds)
        .eq("status", "scheduled")
        .gt("starts_at", now)
        .order("starts_at", { ascending: true });
      going = toJoinableRuns(min.data);
    }
  }

  const byId = new Map<string, JoinableRun>();
  for (const run of [...hosted, ...going]) byId.set(run.id, run);
  const upcoming = [...byId.values()].sort(
    (a, b) =>
      new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
  );

  return { upcomingHosted: hosted, upcomingGoing: going, upcoming };
}
