-- Owner-only read of private Strava activities.
-- Replaces "users read own strava activities", which required private = false
-- and therefore hid the owner's own private rows from the user client.
-- Other users still cannot select these rows. No client policy is added for
-- strava_connections. This file is not applied by this change.

drop policy if exists "users read own strava activities" on public.strava_activities;

create policy "users read own strava activities"
  on public.strava_activities
  for select
  to authenticated
  using (user_id = auth.uid());
