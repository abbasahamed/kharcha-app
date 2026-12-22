-- Shared trips. Guests can take part, but a person reaches only the trips they belong to.
-- People change the trip and its members only through the functions below; expenses and
-- settlements are written directly, checked by row-level security and triggers.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.trips (
  id text primary key check (char_length(id) between 8 and 64),
  name text not null check (char_length(name) between 1 and 40),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  currency text not null check (currency in ('INR', 'USD', 'EUR', 'THB')),
  join_code text not null unique check (join_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  locked boolean not null default false,
  organiser_id text not null,
  created_by uuid references auth.users on delete set null,
  -- moves on every change to the trip or anything in it, so phones know to look again
  changed_at timestamptz not null default clock_timestamp()
);
create index on public.trips (created_by);

create table public.trip_members (
  trip_id text not null references public.trips on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  name text not null check (char_length(name) between 1 and 40),
  color text not null check (char_length(color) <= 16),
  claimed_at timestamptz,
  left_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  primary key (trip_id, id)
);

-- Which login is which member. One person can use several phones.
create table public.trip_access (
  trip_id text not null,
  user_id uuid not null references auth.users on delete cascade,
  member_id text not null,
  primary key (trip_id, user_id),
  foreign key (trip_id, member_id) references public.trip_members (trip_id, id) on delete cascade
);
create index on public.trip_access (user_id);
create index on public.trip_access (trip_id, member_id);

create table public.trip_expenses (
  trip_id text not null references public.trips on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  title text not null check (char_length(title) between 1 and 80),
  amount numeric not null check (amount > 0 and amount < 1000000000),
  kind text not null check (char_length(kind) <= 16),
  paid_by text not null,
  split_among text[] not null,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (trip_id, id),
  foreign key (trip_id, paid_by) references public.trip_members (trip_id, id)
);

create table public.trip_settlements (
  trip_id text not null references public.trips on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  from_id text not null,
  to_id text not null check (to_id <> from_id),
  amount numeric not null check (amount > 0 and amount < 1000000000),
  settled_at timestamptz not null default now(),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (trip_id, id),
  foreign key (trip_id, from_id) references public.trip_members (trip_id, id),
  foreign key (trip_id, to_id) references public.trip_members (trip_id, id)
);

-- Lets a phone get back to its trips after logging in or out. Only a fingerprint of each key is kept.
create table private.trip_keys (
  trip_id text not null,
  member_id text not null,
  hash text not null,
  primary key (trip_id, member_id, hash),
  foreign key (trip_id, member_id) references public.trip_members (trip_id, id) on delete cascade
);
create table private.trip_tries (
  user_id uuid not null references auth.users on delete cascade,
  at timestamptz not null default clock_timestamp()
);
create index on private.trip_tries (user_id, at);
revoke all on all tables in schema private from public, anon, authenticated;

create function private.my_trips() returns setof text
language sql stable security definer set search_path = '' as $$
  select trip_id from public.trip_access where user_id = (select auth.uid())
$$;
create function private.my_member(p_trip text) returns text
language sql stable security definer set search_path = '' as $$
  select member_id from public.trip_access where trip_id = p_trip and user_id = (select auth.uid())
$$;

do $$
declare t text;
begin
  foreach t in array array['trips', 'trip_members', 'trip_access', 'trip_expenses', 'trip_settlements'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
  foreach t in array array['trip_members', 'trip_expenses', 'trip_settlements'] loop
    execute format('create policy "members read" on public.%I for select to authenticated using (trip_id in (select private.my_trips()))', t);
  end loop;
  foreach t in array array['trip_expenses', 'trip_settlements'] loop
    execute format('grant insert, update on public.%I to authenticated', t);
    execute format('create policy "members add" on public.%I for insert to authenticated with check (trip_id in (select private.my_trips()))', t);
    execute format('create policy "members change" on public.%I for update to authenticated using (trip_id in (select private.my_trips())) with check (trip_id in (select private.my_trips()))', t);
  end loop;
end $$;
create policy "members read" on public.trips for select to authenticated using (id in (select private.my_trips()));
create policy "read own" on public.trip_access for select to authenticated using (user_id = (select auth.uid()));

-- An expense can only involve people on that trip, and who added it can't be faked.
create function private.check_trip_expense() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := private.my_member(new.trip_id);
    if not exists (select 1 from public.trip_expenses where trip_id = new.trip_id and id = new.id)
      and (select count(*) from public.trip_expenses where trip_id = new.trip_id) >= 2000 then
      raise exception 'trip_full' using errcode = 'check_violation';
    end if;
  else
    new.trip_id := old.trip_id;
    new.id := old.id;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  if coalesce(cardinality(new.split_among), 0) not between 1 and 50
    or (select count(distinct m.id) from public.trip_members m where m.trip_id = new.trip_id and m.id = any (new.split_among)) <> cardinality(new.split_among) then
    raise exception 'split_people' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create function private.check_trip_settlement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    new.trip_id := old.trip_id;
    new.id := old.id;
  elsif not exists (select 1 from public.trip_settlements where trip_id = new.trip_id and id = new.id)
    and (select count(*) from public.trip_settlements where trip_id = new.trip_id) >= 2000 then
    raise exception 'trip_full' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create function private.touch_trip() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.trips set changed_at = clock_timestamp() where id = new.trip_id;
  return null;
end $$;

create trigger a_check before insert or update on public.trip_expenses for each row execute function private.check_trip_expense();
create trigger b_keep_latest before insert or update on public.trip_expenses for each row execute function public.keep_latest();
create trigger a_check before insert or update on public.trip_settlements for each row execute function private.check_trip_settlement();
create trigger b_keep_latest before insert or update on public.trip_settlements for each row execute function public.keep_latest();
create trigger touch after insert or update on public.trip_expenses for each row execute function private.touch_trip();
create trigger touch after insert or update on public.trip_settlements for each row execute function private.touch_trip();
create trigger touch after insert or update on public.trip_members for each row execute function private.touch_trip();

-- 6 characters, none that look alike.
create function private.new_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  b bytea;
  c text;
begin
  loop
    b := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    c := '';
    for i in 0..5 loop
      c := c || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(b, i) % 32 + 1, 1);
    end loop;
    exit when not exists (select 1 from public.trips where join_code = c);
  end loop;
  return c;
end $$;

-- False once someone has tried 10 codes within a minute.
create function private.may_try() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  delete from private.trip_tries where user_id = auth.uid() and at < clock_timestamp() - interval '1 minute';
  if (select count(*) from private.trip_tries where user_id = auth.uid()) >= 10 then
    return false;
  end if;
  insert into private.trip_tries (user_id) values (auth.uid());
  return true;
end $$;

-- Puts a trip made on this phone online. Safe to repeat. Returns the join code.
create function public.trip_create(p jsonb) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  tid text := p ->> 'id';
  mine text := p ->> 'my_member';
  code text;
begin
  if me is null then raise exception 'no_user'; end if;
  if private.my_member(tid) is not null then
    return (select join_code from public.trips where id = tid);
  end if;
  if jsonb_typeof(p -> 'members') is distinct from 'array' or jsonb_array_length(p -> 'members') not between 1 and 50 then
    raise exception 'members';
  end if;
  if (select count(*) from public.trips where created_by = me) >= 100 then raise exception 'too_many'; end if;
  code := private.new_code();
  insert into public.trips (id, name, start_date, end_date, currency, join_code, organiser_id, created_by)
    values (tid, p ->> 'name', (p ->> 'start_date')::date, (p ->> 'end_date')::date, p ->> 'currency', code, mine, me);
  insert into public.trip_members (trip_id, id, name, color, claimed_at)
    select tid, m ->> 'id', m ->> 'name', m ->> 'color', case when m ->> 'id' = mine then now() end
    from jsonb_array_elements(p -> 'members') m;
  insert into public.trip_access (trip_id, user_id, member_id) values (tid, me, mine);
  return code;
end $$;

-- What someone holding a code sees before joining: the trip and its people, never the money.
create function public.trip_find(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare t public.trips;
begin
  if auth.uid() is null then raise exception 'no_user'; end if;
  if not private.may_try() then return jsonb_build_object('status', 'rate_limited'); end if;
  select * into t from public.trips where join_code = upper(p_code);
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if t.locked and private.my_member(t.id) is null then return jsonb_build_object('status', 'locked'); end if;
  return jsonb_build_object(
    'status', 'ok',
    'my_member', private.my_member(t.id),
    'trip', to_jsonb(t) - 'created_by',
    'members', (select jsonb_agg(to_jsonb(m) order by m.created_at, m.id) from public.trip_members m where m.trip_id = t.id)
  );
end $$;

-- Joins with a code, taking a saved spot (p_member) or as someone new (p_name).
create function public.trip_join(p_code text, p_member text, p_name text, p_color text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  t public.trips;
  mine text;
begin
  if auth.uid() is null then raise exception 'no_user'; end if;
  if not private.may_try() then return jsonb_build_object('status', 'rate_limited'); end if;
  select * into t from public.trips where join_code = upper(p_code) for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  mine := private.my_member(t.id);
  if mine is null then
    if t.locked then return jsonb_build_object('status', 'locked'); end if;
    if p_member is not null then
      update public.trip_members set claimed_at = now(), color = p_color
        where trip_id = t.id and id = p_member and claimed_at is null and left_at is null returning id into mine;
      if mine is null then return jsonb_build_object('status', 'claimed'); end if;
    else
      if (select count(*) from public.trip_members where trip_id = t.id) >= 50 then return jsonb_build_object('status', 'full'); end if;
      mine := gen_random_uuid()::text;
      insert into public.trip_members (trip_id, id, name, color, claimed_at) values (t.id, mine, btrim(p_name), p_color, now());
    end if;
    insert into public.trip_access (trip_id, user_id, member_id) values (t.id, auth.uid(), mine);
  end if;
  return jsonb_build_object('status', 'ok', 'trip_id', t.id, 'member_id', mine);
end $$;

create function private.organiser_only(p_trip text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.trips where id = p_trip and organiser_id = private.my_member(p_trip)) then
    raise exception 'organiser_only' using errcode = 'insufficient_privilege';
  end if;
end $$;

create function public.trip_lock(p_trip text, p_locked boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform private.organiser_only(p_trip);
  update public.trips set locked = p_locked, changed_at = clock_timestamp() where id = p_trip;
end $$;

create function public.trip_new_code(p_trip text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare code text := private.new_code();
begin
  perform private.organiser_only(p_trip);
  update public.trips set join_code = code, changed_at = clock_timestamp() where id = p_trip;
  return code;
end $$;

create function public.trip_add_spot(p_trip text, p_id text, p_name text, p_color text) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform private.organiser_only(p_trip);
  if (select count(*) from public.trip_members where trip_id = p_trip) >= 50 then raise exception 'full'; end if;
  insert into public.trip_members (trip_id, id, name, color) values (p_trip, p_id, btrim(p_name), p_color) on conflict do nothing;
end $$;

-- What a person added stays for the others. The last one out removes the trip.
create function public.trip_leave(p_trip text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  mine text := private.my_member(p_trip);
  heir text;
begin
  if mine is null then return; end if;
  perform 1 from public.trips where id = p_trip for update;
  delete from public.trip_access where trip_id = p_trip and member_id = mine;
  delete from private.trip_keys where trip_id = p_trip and member_id = mine;
  update public.trip_members set left_at = now() where trip_id = p_trip and id = mine;
  select id into heir from public.trip_members
    where trip_id = p_trip and claimed_at is not null and left_at is null order by claimed_at, id limit 1;
  if heir is null then
    delete from public.trips where id = p_trip;
  else
    update public.trips set organiser_id = heir where id = p_trip and organiser_id = mine;
  end if;
end $$;

-- A private key for this phone, used only to get back in after the login changes.
create function public.trip_key(p_trip text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  mine text := private.my_member(p_trip);
  k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if mine is null then return null; end if;
  if (select count(*) from private.trip_keys where trip_id = p_trip and member_id = mine) >= 50 then return null; end if;
  insert into private.trip_keys (trip_id, member_id, hash) values (p_trip, mine, encode(sha256(convert_to(k, 'UTF8')), 'hex'));
  return k;
end $$;

create function public.trip_reconnect(p_trip text, p_key text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare mine text;
begin
  if auth.uid() is null then raise exception 'no_user'; end if;
  select member_id into mine from private.trip_keys
    where trip_id = p_trip and hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex');
  if mine is null then return null; end if;
  insert into public.trip_access (trip_id, user_id, member_id) values (p_trip, auth.uid(), mine) on conflict do nothing;
  return private.my_member(p_trip);
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.my_trips() to authenticated;
do $$
declare f text;
begin
  foreach f in array array['trip_create(jsonb)', 'trip_find(text)', 'trip_join(text, text, text, text)', 'trip_lock(text, boolean)',
    'trip_new_code(text)', 'trip_add_spot(text, text, text, text)', 'trip_leave(text)', 'trip_key(text)', 'trip_reconnect(text, text)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;

alter publication supabase_realtime add table public.trips;
