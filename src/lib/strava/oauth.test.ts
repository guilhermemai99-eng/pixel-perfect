import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

process.env.STRAVA_CLIENT_ID = "123";
process.env.STRAVA_CLIENT_SECRET = "test-secret";

const {
  hasActivityScope,
  normalizeScopes,
  safeStravaReturn,
  signState,
  stravaCallbackOrigin,
  verifyState,
} = await import("./oauth");

assert.equal(hasActivityScope("read activity:read_all"), true);
assert.equal(hasActivityScope("read,activity:read"), true);
assert.equal(hasActivityScope("read"), false);
assert.equal(normalizeScopes("read activity:read_all"), "read,activity:read_all");

assert.equal(stravaCallbackOrigin("http://localhost:8080"), "http://localhost:8080");
assert.equal(
  stravaCallbackOrigin("https://preview.example"),
  "https://pixel-perfect-view-7937.lovable.app",
);

const userId = "11111111-1111-4111-8111-111111111111";
const state = signState(userId, "/onboarding?ignored=1");
assert.equal(state.startsWith("p1."), true);
assert.equal(state.includes("?"), false);
assert.deepEqual(verifyState(state), { userId, next: "/onboarding" });
assert.equal(safeStravaReturn("/profile"), "/profile/settings/strava");
assert.equal(verifyState("nope"), null);

const legacyId = "22222222-2222-4222-8222-222222222222";
const ts = String(Date.now());
const sig = createHmac("sha256", "test-secret").update(`${legacyId}.${ts}`).digest("hex");
assert.deepEqual(verifyState(`${legacyId}.${ts}.${sig}`), {
  userId: legacyId,
  next: "/profile/settings/strava",
});

console.log("strava oauth checks passed");
