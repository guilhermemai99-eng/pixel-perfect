import { createHmac, timingSafeEqual } from "node:crypto";
import { stravaEnv } from "@/lib/strava/env";

const STATE_TTL_MS = 15 * 60_000;
const CANONICAL_ORIGIN = "https://pixel-perfect-view-7937.lovable.app";

/** Where Strava may send the browser. Query strings stay off this URL. */
export function stravaCallbackOrigin(origin: string) {
  const url = new URL(origin);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return url.origin;
  return CANONICAL_ORIGIN;
}

/** Only these pages may receive the browser after Strava. */
export function safeStravaReturn(next: string | undefined) {
  const path = (next ?? "").split("?")[0]?.split("#")[0] ?? "";
  if (path === "/onboarding" || path === "/profile/settings/strava") return path;
  return "/profile/settings/strava";
}

export function hasActivityScope(scopes: string | null | undefined) {
  if (!scopes) return false;
  return scopes
    .split(/[\s,]+/)
    .some((scope) => scope === "activity:read" || scope === "activity:read_all");
}

/** Store scopes as a comma list whether Strava used spaces or commas. */
export function normalizeScopes(scopes: string | null | undefined) {
  if (!scopes) return null;
  const parts = scopes
    .split(/[\s,]+/)
    .map((scope) => scope.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts.join(",") : null;
}

type StateBody = { u: string; t: number; n: string };

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function signaturesMatch(actual: string, expected: string) {
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Signed OAuth state: user, expiry, and the page to open afterwards. */
export function signState(userId: string, next: string) {
  const { clientSecret } = stravaEnv();
  const body: StateBody = { u: userId, t: Date.now(), n: safeStravaReturn(next) };
  const payload = Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
  return `p1.${payload}.${sign(payload, clientSecret)}`;
}

export function verifyState(state: string): { userId: string; next: string } | null {
  const { clientSecret } = stravaEnv();
  const parts = state.split(".");
  if (parts[0] === "p1" && parts.length === 3) {
    const payload = parts[1] ?? "";
    const sig = parts[2] ?? "";
    if (!signaturesMatch(sig, sign(payload, clientSecret))) return null;
    let body: StateBody;
    try {
      body = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as StateBody;
    } catch {
      return null;
    }
    if (!body.u || typeof body.t !== "number") return null;
    if (Date.now() - body.t > STATE_TTL_MS) return null;
    return { userId: body.u, next: safeStravaReturn(body.n) };
  }

  // In-flight authorizations started before the return path lived in state.
  if (parts.length !== 3) return null;
  const [userId, ts, sig] = parts as [string, string, string];
  if (!signaturesMatch(sig, sign(`${userId}.${ts}`, clientSecret))) return null;
  if (Date.now() - Number(ts) > STATE_TTL_MS) return null;
  return { userId, next: "/profile/settings/strava" };
}
