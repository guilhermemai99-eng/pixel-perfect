import type { AvatarFace } from "@/lib/avatar";
import { loadGoingFacesByRun } from "@/lib/going-faces";
import { listJoinableRuns, type JoinableRun } from "@/lib/runs";
import { createClient } from "@/lib/supabase/server";

export type DiscoverLiveRuns = {
  runs: JoinableRun[];
  facesByRun: Map<string, AvatarFace[]>;
  error: string | null;
};

/** Upcoming public runs plus the faces shown on Discover cards. */
export async function loadDiscoverLiveRuns(locationQuery?: string): Promise<DiscoverLiveRuns> {
  const { runs, error } = await listJoinableRuns(locationQuery);
  if (error || runs.length === 0) {
    return { runs: [], facesByRun: new Map(), error };
  }

  try {
    const supabase = await createClient();
    const facesByRun = await loadGoingFacesByRun(
      supabase,
      runs.map((run) => run.id),
      3,
    );
    return { runs, facesByRun, error: null };
  } catch (facesError) {
    console.error("discover faces failed", facesError);
    return { runs, facesByRun: new Map(), error: null };
  }
}
