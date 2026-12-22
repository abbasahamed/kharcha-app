-- How often a bill comes back. due_day keeps "the 31st" through shorter months.
alter table public.bills
  add column every text not null default 'month' check (every in ('week', 'month', 'quarter', 'year')),
  add column due_day smallint check (due_day between 1 and 31);

-- Expenses and income that log themselves.
create table public.repeats (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) <= 40),
  kind text not null check (kind in ('expense', 'income')),
  amount numeric not null check (amount > 0),
  category text not null check (char_length(category) <= 32),
  note text check (char_length(note) <= 500),
  every text not null check (every in ('week', 'month')),
  next_date date not null,
  day smallint not null check (day between 1 and 31),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.incomes (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) <= 64),
  amount numeric not null check (amount > 0),
  note text check (char_length(note) <= 500),
  date date not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.goals (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) <= 64),
  name text not null check (char_length(name) between 1 and 80),
  target numeric not null check (target > 0),
  saved numeric not null default 0 check (saved >= 0),
  color text not null check (char_length(color) <= 16),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

-- The same privacy rules as the other personal tables.
do $$
declare t text;
begin
  foreach t in array array['repeats', 'incomes', 'goals'] loop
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
