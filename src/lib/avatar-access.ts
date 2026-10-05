export type AvatarRunFact = {
  status: string;
  startsAt: string;
  hostId: string;
  subjectIsHost: boolean;
  subjectGoing: boolean;
  viewerIsParticipant: boolean;
};

export type AvatarAccessFacts = {
  profile: { isPublic: boolean } | null;
  viewerId: string | null;
  subjectId: string;
  activeFollow: boolean;
  runs: AvatarRunFact[];
  now?: Date;
};

function viewerCanSeeRun(run: AvatarRunFact, viewerId: string | null, now: Date) {
  if (!viewerId) {
    return run.status === "scheduled" && new Date(run.startsAt).getTime() > now.getTime();
  }
  return run.status === "scheduled" || run.hostId === viewerId || run.viewerIsParticipant;
}

/** Mirrors profile privacy plus the social_runs select policies. */
export function canViewAvatar(facts: AvatarAccessFacts) {
  if (!facts.profile) return false;
  if (facts.profile.isPublic) return true;
  if (facts.viewerId && facts.viewerId === facts.subjectId) return true;
  if (facts.viewerId && facts.activeFollow) return true;

  const now = facts.now ?? new Date();
  return facts.runs.some(
    (run) => (run.subjectIsHost || run.subjectGoing) && viewerCanSeeRun(run, facts.viewerId, now),
  );
}
