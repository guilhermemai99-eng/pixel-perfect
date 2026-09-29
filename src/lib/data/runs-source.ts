import type { AvatarFace } from "@/lib/avatar";
import { DEMO_RUNS } from "@/lib/data/mock-runs";
import { loadGoingFacesByRun } from "@/lib/going-faces";
import { listJoinableRuns, type JoinableRun } from "@/lib/runs";
import { hasPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type HomeRunItem = {
  run: JoinableRun;
  faces: AvatarFace[];
  vibe?: string;
};

export type HomeRunsResult = {
  items: HomeRunItem[];
  source: "live" | "demo";
  error: string | null;
};

/**
 * Live Supabase first. If unavailable or empty, fall back to demo runs
 * so the Home hero stays visually alive without Railway.
 */
export async function loadHomeRuns(): Promise<HomeRunsResult> {
  if (!hasPublicSupabaseEnv()) {
    return {
      items: DEMO_RUNS.map((run) => ({
        run,
        faces: run.faces,
        vibe: run.vibe,
      })),
      source: "demo",
      error: null,
    };
  }

  const { runs, error } = await listJoinableRuns();

  if (error) {
    return {
      items: DEMO_RUNS.map((run) => ({
        run,
        faces: run.faces,
        vibe: run.vibe,
      })),
      source: "demo",
      error,
    };
  }

  if (runs.length === 0) {
    return {
      items: DEMO_RUNS.map((run) => ({
        run,
        faces: run.faces,
        vibe: run.vibe,
      })),
      source: "demo",
      error: null,
    };
  }

  let facesByRun = new Map<string, AvatarFace[]>();
  try {
    const supabase = await createClient();
    facesByRun = await loadGoingFacesByRun(
      supabase,
      runs.map((run) => run.id),
      3,
    );
  } catch (facesError) {
    console.error("home faces failed", facesError);
  }

  return {
    items: runs.map((run) => ({
      run,
      faces: facesByRun.get(run.id) ?? [],
    })),
    source: "live",
    error: null,
  };
}
