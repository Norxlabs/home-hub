-- Home Hub schema. Run once: Supabase dashboard -> SQL Editor -> New query -> paste -> Run.
-- Already applied to the live home-hub project. Kept here so the repo matches the database.
-- Nobody is approved automatically. A household member is approved by an explicit update (see add-user.sql);
-- anyone else who somehow signs up can sign in but sees nothing.

-- ===== People =====
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default 'Me',
  last_seen timestamptz not null default now(),
  approved boolean not null default false
);

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name, approved)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)), false);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

create function is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and approved)
$$;
revoke execute on function is_member() from public, anon;
grant execute on function is_member() to authenticated;
revoke execute on function handle_new_user() from public, anon, authenticated;

-- Covers any user created before this script ran
insert into profiles (id, name)
select id, split_part(email, '@', 1) from auth.users on conflict do nothing;

-- Stamps who changed a row and when
create function touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); new.updated_by = auth.uid(); return new; end $$;

-- ===== Shared household data =====
create table events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date not null,
  time text not null default '',
  created_by uuid default auth.uid(), created_at timestamptz not null default now(),
  updated_by uuid default auth.uid(), updated_at timestamptz not null default now()
);

create table chores (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  who text not null default '',
  col int not null default 0 check (col between 0 and 2),
  created_by uuid default auth.uid(), created_at timestamptz not null default now(),
  updated_by uuid default auth.uid(), updated_at timestamptz not null default now()
);

create table lists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid default auth.uid(), created_at timestamptz not null default now(),
  updated_by uuid default auth.uid(), updated_at timestamptz not null default now()
);

create table list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references lists on delete cascade,
  text text not null,
  done boolean not null default false,
  created_by uuid default auth.uid(), created_at timestamptz not null default now(),
  updated_by uuid default auth.uid(), updated_at timestamptz not null default now()
);

create table recipes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  ing jsonb not null default '[]',
  steps jsonb not null default '[]',
  src text not null default 'Mine',
  url text not null default '',
  img text not null default '',
  time int not null default 0,
  fav boolean not null default false,
  created_by uuid default auth.uid(), created_at timestamptz not null default now(),
  updated_by uuid default auth.uid(), updated_at timestamptz not null default now()
);

-- Notes you send each other
create table notes (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null default auth.uid() references profiles,
  to_user uuid not null references profiles,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

-- ===== Security (row level security) =====
alter table profiles enable row level security;
create policy "read profiles" on profiles for select to authenticated using (is_member());
create policy "update own profile" on profiles for update to authenticated
  using (id = auth.uid() and is_member()) with check (id = auth.uid() and is_member());
revoke update on profiles from authenticated, anon;
grant update (name, last_seen) on profiles to authenticated;

do $$
declare t text;
begin
  foreach t in array array['events','chores','lists','list_items','recipes'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "household" on %I for all to authenticated using (is_member()) with check (is_member())', t);
    execute format('create trigger touch before update on %I for each row execute function touch()', t);
  end loop;
end $$;

alter table notes enable row level security;
create policy "read my notes" on notes for select to authenticated
  using (is_member() and (from_user = auth.uid() or to_user = auth.uid()));
create policy "send notes" on notes for insert to authenticated
  with check (is_member() and from_user = auth.uid());
create policy "mark my notes read" on notes for update to authenticated
  using (is_member() and to_user = auth.uid()) with check (is_member() and to_user = auth.uid());

-- ===== Live updates =====
alter publication supabase_realtime add table events, chores, lists, list_items, recipes, notes, profiles;

-- Starter list
insert into lists (name) values ('Groceries');

create index on list_items (list_id);
create index on notes (to_user);
create index on notes (from_user);
