-- Google Calendar import. ALREADY APPLIED to the live home-hub project; kept here so the repo matches.
-- Credentials are not in this file. After the OAuth client exists in Google Cloud, set them once in the
-- Supabase SQL editor (never commit them):
--   update google_config set client_id = '<client id>', client_secret = '<client secret>',
--     app_url = 'https://<you>.github.io/<repo>/' where id = 1;

alter table events
  add column source text not null default 'hub',
  add column ext_id text,
  add column owner_id uuid references profiles on delete set null,
  add column cal_id uuid;

create table google_config (
  id int primary key default 1 check (id = 1),
  client_id text not null default '',
  client_secret text not null default '',
  app_url text not null default ''
);
alter table google_config enable row level security;   -- no policies: the API can never read it
revoke all on google_config from anon, authenticated;
insert into google_config (id) values (1);

create table google_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  email text not null,
  refresh_token text not null,
  tz text not null default 'UTC',
  last_sync timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (user_id, email)
);
alter table google_accounts enable row level security;
revoke all on google_accounts from anon, authenticated;
grant select (id, user_id, email, last_sync, last_error, created_at) on google_accounts to authenticated;  -- never the token
create policy "own accounts" on google_accounts for select to authenticated
  using (user_id = auth.uid() and is_member());

create table google_calendars (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references google_accounts on delete cascade,
  cal_id text not null,
  name text not null,
  color text,
  enabled boolean not null default false,
  unique (account_id, cal_id)
);
alter table google_calendars enable row level security;
revoke all on google_calendars from anon, authenticated;
grant select on google_calendars to authenticated;
grant update (enabled) on google_calendars to authenticated;
create policy "own calendars read" on google_calendars for select to authenticated
  using (account_id in (select id from google_accounts where user_id = auth.uid()));
create policy "own calendars toggle" on google_calendars for update to authenticated
  using (account_id in (select id from google_accounts where user_id = auth.uid()))
  with check (account_id in (select id from google_accounts where user_id = auth.uid()));

alter table events add constraint events_cal_fk foreign key (cal_id) references google_calendars on delete cascade;
alter table events add constraint events_cal_ext unique (cal_id, ext_id);
create index on events (cal_id);

create table google_oauth_state (
  nonce text primary key,
  user_id uuid not null references profiles on delete cascade,
  tz text not null default 'UTC',
  created_at timestamptz not null default now()
);
alter table google_oauth_state enable row level security;
revoke all on google_oauth_state from anon, authenticated;

-- Server-side writes (no logged-in user) keep the timestamps and author they are given.
create or replace function touch() returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null then new.updated_at = now(); new.updated_by = auth.uid(); end if;
  return new;
end $$;

-- People can only change events made in the hub; imported ones are read-only through the API.
drop policy "household" on events;
create policy "events read" on events for select to authenticated using (is_member());
create policy "events insert" on events for insert to authenticated with check (is_member() and source = 'hub');
create policy "events update" on events for update to authenticated
  using (is_member() and source = 'hub') with check (is_member() and source = 'hub');
create policy "events delete" on events for delete to authenticated using (is_member() and source = 'hub');

-- Imported events should not send "added an event" notifications.
drop trigger push_events on events;
create trigger push_events after insert on events for each row
  when (new.source = 'hub') execute function notify_push();

-- Sync every connected account every 15 minutes.
create extension if not exists pg_cron;
select cron.schedule('google-sync', '*/15 * * * *', $cron$
  select net.http_post(
    url := 'https://himutblvibrjfigjmnzn.supabase.co/functions/v1/google/sync',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-hub-secret', (select hook_secret from push_config where id = 1)),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$cron$);

-- ===== Sending hub events to Google Calendar (second migration, also already applied) =====
alter table google_accounts add column can_push boolean not null default false;
grant select (can_push) on google_accounts to authenticated;

alter table google_calendars
  add column can_write boolean not null default false,
  add column write_target boolean not null default false,
  add column write_since timestamptz;
grant update (write_target) on google_calendars to authenticated;
create unique index google_one_target on google_calendars (account_id) where write_target;

-- Remember when sending was switched on, so older events are not backfilled.
create function stamp_write_since() returns trigger language plpgsql set search_path = public as $$
begin
  if new.write_target and not old.write_target then new.write_since = now(); end if;
  return new;
end $$;
revoke execute on function stamp_write_since() from public, anon, authenticated;
create trigger google_cal_stamp before update on google_calendars
  for each row execute function stamp_write_since();

-- Links a hub event to its copy in Google. No foreign key on purpose: the link must outlive
-- the event row long enough for the delete to reach Google.
create table google_pushed (
  event_id uuid not null,
  gcal text not null,
  g_id text not null,
  primary key (event_id, gcal)
);
alter table google_pushed enable row level security;
revoke all on google_pushed from anon, authenticated;
create index on google_pushed (gcal);

create function notify_google() returns trigger
language plpgsql security definer set search_path = public as $$
declare secret text; r jsonb;
begin
  select hook_secret into secret from push_config where id = 1;
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  perform net.http_post(
    url := 'https://himutblvibrjfigjmnzn.supabase.co/functions/v1/google/push-event',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hub-secret', secret),
    body := jsonb_build_object('op', tg_op, 'row', r),
    timeout_milliseconds := 30000);
  if tg_op = 'DELETE' then return old; else return new; end if;
exception when others then
  if tg_op = 'DELETE' then return old; else return new; end if; -- never block saving
end $$;
revoke execute on function notify_google() from public, anon, authenticated;

create trigger google_ins after insert on events for each row when (new.source = 'hub') execute function notify_google();
create trigger google_upd after update on events for each row when (new.source = 'hub') execute function notify_google();
create trigger google_del after delete on events for each row when (old.source = 'hub') execute function notify_google();

-- ===== Editing imported events from the hub (third migration, also already applied) =====
-- Imported events the hub is allowed to edit in Google (needs write access and a single-day event).
alter table events add column editable boolean not null default false;
