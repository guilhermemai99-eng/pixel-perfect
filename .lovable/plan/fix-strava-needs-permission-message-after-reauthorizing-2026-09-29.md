# Fix "Strava needs permission" message after reauthorizing

## What I found
- Your Strava reauthorization worked: at 22:31 the app saved the new access with activity permission (`read,activity:read_all`).
- So the message now is either left over from the previous attempt, or Strava is refusing for a different reason (e.g. app athlete limit or a token that wasn't refreshed). The app currently shows the same "needs permission" text for every refusal, which hides the real cause.

## Changes
1. When Strava refuses, save and show Strava's actual reason instead of always saying "needs permission".
2. Only show "Reauthorize Strava" when the saved access really lacks activity permission; otherwise show the real reason plus a "Try again" button.
3. After a successful reauthorization, clear any old error on the Strava settings page and run a sync automatically.
4. If a sync is refused once, retry once with a freshly refreshed access before giving up.
5. Test sync against your saved connection and confirm your runs are imported.

## Technical details
- `src/lib/strava/import.ts`: include Strava's response body (`message`, `errors`) in the thrown error.
- `src/lib/strava.functions.ts` (`syncStravaFn`): on 403, force token refresh via `getValidStravaAccessToken(..., { force: true })` and retry; only return the reauthorize message if stored scopes lack `activity:read`/`activity:read_all`; otherwise return Strava's message.
- `src/lib/strava/tokens.ts`: add `force` option to skip the expiry check.
- `profile-settings.tsx` StravaPanel: clear error on `?strava=connected` and trigger sync.
