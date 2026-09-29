create extension if not exists "pgcrypto";

create type public.social_run_status as enum ('scheduled', 'cancelled', 'completed');
create type public.rsvp_status as enum ('going', 'not_going');
create type public.social_run_location_type as enum ('gps', 'selected');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null,
  display_name text not null,
  bio text,
  avatar_path text,
  location_name text,
  onboarding_completed_at timestamptz,
  is_public boolean not null default true,
  onboarding_step text,
  experience_band text,
  typical_distance text,
  typical_pace_seconds integer,
  running_tags text[] not null default '{}',
  athlete_score integer check (athlete_score is null or (athlete_score >= 0 and athlete_score <= 100)),
  athlete_score_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_handle_format check (handle ~ '^[a-z0-9_]{3,30}$'),
  constraint profiles_handle_unique unique (handle)
);

create table public.social_runs (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete restrict,
  title text not null,
  description text,
  starts_at timestamptz not null,
  location_name text not null,
  meeting_point text not null,
  distance_m integer not null check (distance_m > 0),
  pace_min_seconds_per_km integer not null check (pace_min_seconds_per_km > 0),
  pace_max_seconds_per_km integer not null check (pace_max_seconds_per_km > 0),
  status public.social_run_status not null default 'scheduled',
  organizer_name text not null default 'Organizer',
  going_count integer not null default 0,
  location_type public.social_run_location_type,
  country text,
  district text,
  municipality text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint social_runs_pace_band check (pace_min_seconds_per_km <= pace_max_seconds_per_km),
  constraint social_runs_title_len check (char_length(title) between 1 and 80),
  constraint social_runs_location_len check (char_length(location_name) between 1 and 160),
  constraint social_runs_meeting_len check (char_length(meeting_point) between 1 and 120),
  constraint social_runs_country_len check (country is null or char_length(country) between 1 and 80),
  constraint social_runs_district_len check (district is null or char_length(district) between 1 and 80),
  constraint social_runs_municipality_len check (municipality is null or char_length(municipality) between 1 and 80),
  constraint social_runs_latitude_range check (latitude is null or (latitude >= -90 and latitude <= 90)),
  constraint social_runs_longitude_range check (longitude is null or (longitude >= -180 and longitude <= 180)),
  constraint social_runs_location_pair check ((latitude is null and longitude is null) or (latitude is not null and longitude is not null)),
  constraint social_runs_structured_location check (location_type is null or (country is not null and district is not null and municipality is not null and latitude is not null and longitude is not null))
);

create table public.social_run_participants (
  social_run_id uuid not null references public.social_runs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rsvp_status public.rsvp_status not null,
  responded_at timestamptz not null default now(),
  primary key (social_run_id, user_id)
);

create table public.running_prs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  distance_key text not null check (distance_key in ('5k', '10k', 'half', 'marathon')),
  time_seconds integer not null check (time_seconds > 0),
  recorded_at date,
  source text not null check (source in ('manual', 'strava')),
  strava_activity_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint running_prs_user_distance unique (user_id, distance_key)
);

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('active', 'pending', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  primary key (follower_id, followee_id),
  constraint follows_no_self check (follower_id <> followee_id)
);

create table public.strava_connections (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  athlete_id bigint not null unique,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  scopes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.strava_activities (
  id bigint primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text,
  distance_m numeric,
  moving_time_s integer,
  sport_type text,
  start_date timestamptz,
  private boolean not null default false,
  raw_summary jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.profiles, public.social_runs, public.social_run_participants, public.running_prs, public.follows to authenticated;
grant select on public.strava_activities to authenticated;
grant all on public.profiles, public.social_runs, public.social_run_participants, public.running_prs, public.follows, public.strava_connections, public.strava_activities to service_role;
grant select on public.social_runs, public.profiles, public.running_prs to anon;

create index social_runs_discover_idx on public.social_runs (starts_at) where status = 'scheduled';
create index social_run_participants_user_idx on public.social_run_participants (user_id);
create index social_runs_geo_idx on public.social_runs (latitude, longitude) where latitude is not null and longitude is not null;
create index social_runs_municipality_idx on public.social_runs (country, district, municipality) where municipality is not null;
create index running_prs_user_idx on public.running_prs (user_id);
create index follows_followee_idx on public.follows (followee_id, status);
create index strava_activities_user_idx on public.strava_activities (user_id, start_date desc);

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

create trigger profiles_touch_updated_at before update on public.profiles for each row execute procedure public.touch_updated_at();
create trigger social_runs_touch_updated_at before update on public.social_runs for each row execute procedure public.touch_updated_at();
create trigger running_prs_touch_updated_at before update on public.running_prs for each row execute procedure public.touch_updated_at();
create trigger strava_connections_touch_updated_at before update on public.strava_connections for each row execute procedure public.touch_updated_at();

create or replace function public.social_runs_insert_host_rsvp() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.social_run_participants (social_run_id, user_id, rsvp_status)
  values (new.id, new.host_id, 'going')
  on conflict (social_run_id, user_id) do update set rsvp_status = 'going', responded_at = now();
  return new;
end; $$;
create trigger social_runs_host_going after insert on public.social_runs for each row execute procedure public.social_runs_insert_host_rsvp();

create or replace function public.social_runs_set_organizer_name() returns trigger language plpgsql security definer set search_path = public as $$
declare label text;
begin
  select display_name into label from public.profiles where id = new.host_id;
  new.organizer_name := coalesce(nullif(trim(label), ''), 'Organizer');
  return new;
end; $$;
create trigger social_runs_organizer_name before insert or update on public.social_runs for each row execute procedure public.social_runs_set_organizer_name();

create or replace function public.sync_organizer_name_from_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.display_name is not distinct from old.display_name then return new; end if;
  update public.social_runs set organizer_name = coalesce(nullif(trim(new.display_name), ''), 'Organizer') where host_id = new.id;
  return new;
end; $$;
create trigger profiles_sync_organizer_name after update of display_name on public.profiles for each row execute procedure public.sync_organizer_name_from_profile();

create or replace function public.refresh_social_run_going_count() returns trigger language plpgsql security definer set search_path = public as $$
declare run_id uuid;
begin
  run_id := coalesce(new.social_run_id, old.social_run_id);
  update public.social_runs set going_count = (
    select count(*)::integer from public.social_run_participants where social_run_id = run_id and rsvp_status = 'going'
  ) where id = run_id;
  return coalesce(new, old);
end; $$;
create trigger social_run_participants_going_count after insert or update or delete on public.social_run_participants for each row execute procedure public.refresh_social_run_going_count();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, handle, display_name)
  values (new.id, 'r' || substr(replace(new.id::text, '-', ''), 1, 12),
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Runner'))
  on conflict (id) do nothing;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.can_join_social_run(run public.social_runs) returns boolean language sql stable set search_path = public as $$
  select run.status = 'scheduled' and run.starts_at > now();
$$;
grant execute on function public.can_join_social_run(public.social_runs) to authenticated;

create or replace function public.is_run_participant(run_id uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.social_run_participants where social_run_id = run_id and user_id = auth.uid());
$$;
create or replace function public.is_run_host(run_id uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.social_runs where id = run_id and host_id = auth.uid());
$$;
create or replace function public.is_following(target uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.followee_id = target and f.status = 'active');
$$;
revoke all on function public.is_run_participant(uuid) from public;
revoke all on function public.is_run_host(uuid) from public;
revoke all on function public.is_following(uuid) from public;
grant execute on function public.is_run_participant(uuid) to authenticated;
grant execute on function public.is_run_host(uuid) to authenticated;
grant execute on function public.is_following(uuid) to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.social_runs enable row level security;
alter table public.social_run_participants enable row level security;
alter table public.running_prs enable row level security;
alter table public.follows enable row level security;
alter table public.strava_connections enable row level security;
alter table public.strava_activities enable row level security;

create policy "profiles readable by privacy" on public.profiles for select to authenticated
  using (id = auth.uid() or is_public = true or public.is_following(id));
create policy "anon read public profiles" on public.profiles for select to anon using (is_public = true);
create policy "users insert own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "users update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "scheduled future runs are listed" on public.social_runs for select to authenticated
  using (status = 'scheduled' or host_id = auth.uid() or public.is_run_participant(id));
create policy "anon can view joinable scheduled runs" on public.social_runs for select to anon
  using (status = 'scheduled' and starts_at > now());
create policy "hosts create runs" on public.social_runs for insert to authenticated with check (host_id = auth.uid());
create policy "hosts update own runs" on public.social_runs for update to authenticated
  using (host_id = auth.uid()) with check (host_id = auth.uid() and status in ('scheduled', 'cancelled'));

create policy "users read own rsvp" on public.social_run_participants for select to authenticated using (user_id = auth.uid());
create policy "hosts read rsvps on own runs" on public.social_run_participants for select to authenticated using (public.is_run_host(social_run_id));
create policy "users rsvp themselves when joinable" on public.social_run_participants for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.social_runs r where r.id = social_run_id and public.can_join_social_run(r)));
create policy "users update own rsvp" on public.social_run_participants for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and (rsvp_status = 'not_going' or exists (select 1 from public.social_runs r where r.id = social_run_id and public.can_join_social_run(r))));

create policy "prs readable when profile visible" on public.running_prs for select to authenticated, anon
  using (user_id = auth.uid() or exists (select 1 from public.profiles p where p.id = running_prs.user_id and (p.is_public = true or p.id = auth.uid() or public.is_following(p.id))));
create policy "users manage own prs" on public.running_prs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "follows readable by parties" on public.follows for select to authenticated using (follower_id = auth.uid() or followee_id = auth.uid());
create policy "users create follow rows" on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy "users update follow rows they own or receive" on public.follows for update to authenticated
  using (follower_id = auth.uid() or followee_id = auth.uid()) with check (follower_id = auth.uid() or followee_id = auth.uid());
create policy "users delete follow rows they own or receive" on public.follows for delete to authenticated using (follower_id = auth.uid() or followee_id = auth.uid());

create policy "users read own strava activities" on public.strava_activities for select to authenticated using (user_id = auth.uid() and private = false);

create or replace function public.strava_status() returns table (connected boolean, athlete_id bigint, scopes text, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select true, c.athlete_id, c.scopes, c.updated_at from public.strava_connections c where c.user_id = auth.uid();
$$;
revoke all on function public.strava_status() from public;
grant execute on function public.strava_status() to authenticated;

create or replace function public.going_faces_for_runs(run_ids uuid[], face_limit integer default 3)
returns table (social_run_id uuid, user_id uuid, display_name text, avatar_path text, handle text)
language sql stable security definer set search_path = public as $$
  with visible as (
    select r.id, r.host_id from public.social_runs r
    where r.id = any(run_ids) and ((r.status = 'scheduled' and r.starts_at > now()) or r.host_id = auth.uid() or (auth.uid() is not null and public.is_run_participant(r.id)))
  ),
  ranked as (
    select p.social_run_id, p.user_id,
      coalesce(nullif(trim(pr.display_name), ''), 'Runner') as display_name,
      nullif(trim(pr.avatar_path), '') as avatar_path, pr.handle,
      row_number() over (partition by p.social_run_id order by case when p.user_id = v.host_id then 0 else 1 end, p.responded_at asc, p.user_id asc) as rn
    from public.social_run_participants p
    join visible v on v.id = p.social_run_id
    join public.profiles pr on pr.id = p.user_id
    where p.rsvp_status = 'going'
  )
  select social_run_id, user_id, display_name, avatar_path, handle from ranked where rn <= greatest(coalesce(face_limit, 3), 1);
$$;
revoke all on function public.going_faces_for_runs(uuid[], integer) from public;
grant execute on function public.going_faces_for_runs(uuid[], integer) to anon, authenticated;

create or replace function public.going_faces_for_run(run_id uuid)
returns table (user_id uuid, display_name text, avatar_path text, handle text, is_host boolean)
language sql stable security definer set search_path = public as $$
  select p.user_id, coalesce(nullif(trim(pr.display_name), ''), 'Runner'), nullif(trim(pr.avatar_path), ''), pr.handle, (p.user_id = r.host_id)
  from public.social_runs r
  join public.social_run_participants p on p.social_run_id = r.id and p.rsvp_status = 'going'
  join public.profiles pr on pr.id = p.user_id
  where r.id = run_id and ((r.status = 'scheduled' and (auth.uid() is not null or r.starts_at > now())) or r.host_id = auth.uid() or (auth.uid() is not null and public.is_run_participant(r.id)))
  order by case when p.user_id = r.host_id then 0 else 1 end, p.responded_at asc, p.user_id asc;
$$;
revoke all on function public.going_faces_for_run(uuid) from public;
grant execute on function public.going_faces_for_run(uuid) to anon, authenticated;

create policy "Avatar objects are publicly readable" on storage.objects for select to public using (bucket_id = 'avatars');
create policy "Users upload own avatar objects" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update own avatar objects" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete own avatar objects" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);