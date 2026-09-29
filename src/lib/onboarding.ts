/** Paths that may be used while onboarding is incomplete. */
const ONBOARDING_ALLOWLIST = [
  "/onboarding",
  "/login",
  "/signup",
  "/auth",
  "/api/auth",
  "/api/health",
  "/api/strava",
  "/api/locations",
];

export function isOnboardingAllowlisted(path: string) {
  return ONBOARDING_ALLOWLIST.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

export function onboardingIncomplete(
  row: { onboarding_completed_at?: string | null } | null | undefined,
) {
  return !row?.onboarding_completed_at;
}
