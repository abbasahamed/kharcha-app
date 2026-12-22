-- Personal data for people who signed up. Each person can reach only their own rows,
-- and guests (anonymous users) can store nothing: without an account, data stays on the phone.

create table public.profiles (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null default 'me' check (id = 'me'),
  name text not null check (char_length(name) between 1 and 80),
  photo_path text,
  avatar_color text not null check (char_length(avatar_color) <= 16),
  dob date,
  monthly_budget numeric not null check (monthly_budget >= 0),
  payday text not null check (payday in ('1', '5', '10', 'varies')),
  watched_categories text[] not null default '{}' check (cardinality(watched_categories) <= 20),
  currency text not null default 'INR' check (char_length(currency) <= 8),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.expenses (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) <= 64),
  amount numeric not null check (amount > 0),
  category text not null check (char_length(category) <= 32),
  note text check (char_length(note) <= 500),
  date date not null,
  trip_id text check (char_length(trip_id) <= 64),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

-- id is the category
create table public.category_limits (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) <= 32),
  amount numeric not null check (amount >= 0),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.bills (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) <= 64),
  name text not null check (char_length(name) <= 80),
  amount numeric not null check (amount >= 0),
  due_date date not null,
  icon text not null check (char_length(icon) <= 32),
  color text not null check (char_length(color) <= 16),
  autopay boolean not null default false,
  paid_at date,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

-- The latest change wins: an older copy arriving late is ignored.
create function public.keep_latest() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  -- a phone with a wrong clock can't win forever
  new.updated_at := least(new.updated_at, now());
  new.synced_at := clock_timestamp();
  return new;
end $$;
revoke execute on function public.keep_latest() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'expenses', 'category_limits', 'bills'] loop
    execute format('create index on public.%I (user_id, synced_at)', t);
    execute format('create trigger keep_latest before insert or update on public.%I for each row execute function public.keep_latest()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
    execute format('create policy "read own" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "add own" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "change own" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "accounts only" on public.%I as restrictive for all to authenticated using ((select (auth.jwt() ->> ''is_anonymous'')::boolean) is false) with check ((select (auth.jwt() ->> ''is_anonymous'')::boolean) is false)', t);
  end loop;
end $$;

-- Profile photos: a private bucket with one folder per person.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic']);

create policy "own photos" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text and (select (auth.jwt() ->> 'is_anonymous')::boolean) is false)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text and (select (auth.jwt() ->> 'is_anonymous')::boolean) is false);
