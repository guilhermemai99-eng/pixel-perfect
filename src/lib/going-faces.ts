import { asAvatarFace, type AvatarFace } from "@/lib/avatar";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

type GoingFaceRow = {
  social_run_id: string;
  user_id: string;
  display_name: string;
  avatar_path: string | null;
  handle?: string | null;
};

type DetailFaceRow = {
  user_id: string;
  display_name: string;
  avatar_path: string | null;
  handle?: string | null;
  is_host: boolean;
};

export async function loadGoingFacesByRun(
  supabase: Supabase,
  runIds: string[],
  faceLimit = 3,
): Promise<Map<string, AvatarFace[]>> {
  const map = new Map<string, AvatarFace[]>();
  if (runIds.length === 0) return map;

  const { data, error } = await supabase.rpc("going_faces_for_runs", {
    run_ids: runIds,
    face_limit: faceLimit,
  });

  if (error) {
    console.error("going_faces_for_runs failed", error);
    return map;
  }

  for (const row of (data ?? []) as GoingFaceRow[]) {
    const face = asAvatarFace(row);
    if (!face) continue;
    const list = map.get(row.social_run_id) ?? [];
    list.push(face);
    map.set(row.social_run_id, list);
  }

  return map;
}

export async function loadGoingFacesForRun(
  supabase: Supabase,
  runId: string,
): Promise<{ host: AvatarFace | null; participants: AvatarFace[] }> {
  const { data, error } = await supabase.rpc("going_faces_for_run", {
    run_id: runId,
  });

  if (error) {
    console.error("going_faces_for_run failed", error);
    return { host: null, participants: [] };
  }

  const participants: AvatarFace[] = [];
  let host: AvatarFace | null = null;

  for (const row of (data ?? []) as DetailFaceRow[]) {
    const face = asAvatarFace(row);
    if (!face) continue;
    if (row.is_host) host = face;
    participants.push(face);
  }

  return { host, participants };
}
