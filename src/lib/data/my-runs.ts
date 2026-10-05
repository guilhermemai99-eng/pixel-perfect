import type { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth";
import { JOINABLE_RUN_COLUMNS, toJoinableRuns, type JoinableRun } from "@/lib/runs";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type MyRunsBundle = {
  upcomingHosted: JoinableRun[];
  upcomingGoing: JoinableRun[];
  upcoming: JoinableRun[];
};

export type MyRunsTab = "upcoming" | "created" | "joined";

export function parseMyRunsTab(raw: string | undefined): MyRunsTab {
  return raw === "created" || raw === "joined" ? raw : "upcoming";
}

export function runsForTab(bundle: MyRunsBundle, tab: MyRunsTab): JoinableRun[] {
  if (tab === "created") return bundle.upcomingHosted;
  if (tab === "joined") return bundle.upcomingGoing;
  return bundle.upcoming;
}

async function selectUpcomingByHost(supabase: Supabase, userId: string, now: string) {
  const { data, error } = await supabase
    .from("social_runs")
    .select(JOINABLE_RUN_COLUMNS)
    .eq("host_id", userId)
    .eq("status", "scheduled")
    .gt("starts_at", now)
    .order("starts_at", { ascending: true });
  if (error) {
    console.error("my hosted runs failed", error);
    return [];
  }
  return toJoinableRuns(data);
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
    const { data, error } = await supabase
      .from("social_runs")
      .select(JOINABLE_RUN_COLUMNS)
      .in("id", goingIds)
      .eq("status", "scheduled")
      .gt("starts_at", now)
      .order("starts_at", { ascending: true });
    if (error) console.error("my going runs failed", error);
    going = error ? [] : toJoinableRuns(data);
  }

  const byId = new Map<string, JoinableRun>();
  for (const run of [...hosted, ...going]) byId.set(run.id, run);
  const upcoming = [...byId.values()].sort(
    (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
  );

  return { upcomingHosted: hosted, upcomingGoing: going, upcoming };
}
