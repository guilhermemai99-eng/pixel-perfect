import assert from "node:assert/strict";
import { canViewAvatar, type AvatarRunFact } from "./avatar-access";

const now = new Date("2026-10-05T12:00:00.000Z");
const future = "2026-10-06T12:00:00.000Z";
const past = "2026-10-04T12:00:00.000Z";
const subject = "11111111-1111-4111-8111-111111111111";
const owner = subject;
const follower = "22222222-2222-4222-8222-222222222222";
const stranger = "33333333-3333-4333-8333-333333333333";

function run(
  partial: Partial<AvatarRunFact> & Pick<AvatarRunFact, "status" | "startsAt">,
): AvatarRunFact {
  return {
    hostId: subject,
    subjectIsHost: true,
    subjectGoing: true,
    viewerIsParticipant: false,
    ...partial,
  };
}

assert.equal(
  canViewAvatar({
    profile: { isPublic: true },
    viewerId: null,
    subjectId: subject,
    activeFollow: false,
    runs: [],
    now,
  }),
  true,
  "A public profile",
);

assert.equal(
  canViewAvatar({
    profile: { isPublic: false },
    viewerId: owner,
    subjectId: subject,
    activeFollow: false,
    runs: [],
    now,
  }),
  true,
  "B private owner",
);

assert.equal(
  canViewAvatar({
    profile: { isPublic: false },
    viewerId: follower,
    subjectId: subject,
    activeFollow: true,
    runs: [],
    now,
  }),
  true,
  "C private active follower",
);

assert.equal(
  canViewAvatar({
    profile: { isPublic: false },
    viewerId: stranger,
    subjectId: subject,
    activeFollow: false,
    runs: [],
    now,
  }),
  false,
  "D private non-follower",
);

assert.equal(
  canViewAvatar({
    profile: { isPublic: false },
    viewerId: null,
    subjectId: subject,
    activeFollow: false,
    runs: [
      run({
        status: "scheduled",
        startsAt: future,
        subjectIsHost: false,
        subjectGoing: true,
        hostId: stranger,
      }),
    ],
    now,
  }),
  true,
  "E anon can see a future scheduled run",
);

assert.equal(
  canViewAvatar({
    profile: { isPublic: false },
    viewerId: stranger,
    subjectId: subject,
    activeFollow: false,
    runs: [run({ status: "cancelled", startsAt: future, viewerIsParticipant: true })],
    now,
  }),
  true,
  "E participant can see a cancelled run",
);

assert.equal(
  canViewAvatar({
    profile: { isPublic: false },
    viewerId: null,
    subjectId: subject,
    activeFollow: false,
    runs: [run({ status: "scheduled", startsAt: past })],
    now,
  }),
  false,
  "E anon cannot see a past run",
);

assert.equal(
  canViewAvatar({
    profile: null,
    viewerId: owner,
    subjectId: subject,
    activeFollow: false,
    runs: [],
    now,
  }),
  false,
  "F unknown user",
);

console.log("avatar access checks passed");
