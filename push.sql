-- Push notifications. ALREADY APPLIED to the live home-hub project; kept here so the repo matches.
-- Keys are not stored in this file. To rebuild from scratch, generate a new key pair and insert it
-- into push_config (see the placeholders below), and put the matching public key in index.html (CONFIG.VAPID_PUBLIC).

create extension if not exists pg_net with schema extensions;

create table push_config (
  id int primary key default 1 check (id = 1),
  vapid_public text not null,
  vapid_private text not null,
  hook_secret text not null
);
alter table push_config enable row level security;   -- no policies: the API can never read it
revoke all on push_config from anon, authenticated;
-- insert into push_config values (1, '<VAPID public key>', '<VAPID private key>', '<long random secret>');

create table push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references profiles on delete cascade,
  p256dh text not null,
  auth_key text not null,
  created_at timestamptz not null default now()
);
alter table push_subscriptions enable row level security;
revoke all on push_subscriptions from anon, authenticated;
create index on push_subscriptions (user_id);

create function register_push(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_member() then raise exception 'not a household member'; end if;
  insert into push_subscriptions (endpoint, user_id, p256dh, auth_key)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = auth.uid(), p256dh = excluded.p256dh, auth_key = excluded.auth_key;
end $$;

create function unregister_push(p_endpoint text) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
end $$;

revoke execute on function register_push(text, text, text), unregister_push(text) from public, anon;
grant execute on function register_push(text, text, text), unregister_push(text) to authenticated;

create function notify_push() returns trigger
language plpgsql security definer set search_path = public as $$
declare secret text;
begin
  select hook_secret into secret from push_config where id = 1;
  perform net.http_post(
    url := 'https://himutblvibrjfigjmnzn.supabase.co/functions/v1/push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hub-secret', secret),
    body := jsonb_build_object('kind', tg_table_name, 'row', to_jsonb(new)));
  return new;
exception when others then
  return new; -- never block saving because a notification failed
end $$;
revoke execute on function notify_push() from public, anon, authenticated;

create trigger push_notes after insert on notes for each row execute function notify_push();
create trigger push_events after insert on events for each row execute function notify_push();
create trigger push_chores after insert on chores for each row execute function notify_push();
