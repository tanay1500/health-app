-- 1. Block all anonymous (logged-out) API access to your 4 tables
revoke all on table
  public.habits,
  public.rewards,
  public.point_ledger,
  public.weight_logs
from anon;

-- Ensure logged-in users keep table privileges
grant usage on schema public to authenticated;
grant select, insert, update, delete on table
  public.habits,
  public.rewards,
  public.point_ledger,
  public.weight_logs
to authenticated;

-- 2. Add a user_id column that auto-fills with your logged-in ID on new inserts
alter table public.habits
  add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();

alter table public.rewards
  add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();

alter table public.point_ledger
  add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();

alter table public.weight_logs
  add column if not exists user_id uuid references auth.users(id) on delete cascade default auth.uid();

-- 3. Assign all existing habits, rewards, and logs to your newly created account
update public.habits
  set user_id = (select id from auth.users order by created_at asc limit 1)
  where user_id is null;

update public.rewards
  set user_id = (select id from auth.users order by created_at asc limit 1)
  where user_id is null;

update public.point_ledger
  set user_id = (select id from auth.users order by created_at asc limit 1)
  where user_id is null;

update public.weight_logs
  set user_id = (select id from auth.users order by created_at asc limit 1)
  where user_id is null;

-- 4. Require user_id on every row going forward
alter table public.habits alter column user_id set not null;
alter table public.rewards alter column user_id set not null;
alter table public.point_ledger alter column user_id set not null;
alter table public.weight_logs alter column user_id set not null;

-- 5. Turn on Row Level Security (RLS) on all 4 tables
alter table public.habits enable row level security;
alter table public.rewards enable row level security;
alter table public.point_ledger enable row level security;
alter table public.weight_logs enable row level security;

-- 6. Allow access ONLY when the logged-in user owns the row
drop policy if exists "Users manage own habits" on public.habits;
create policy "Users manage own habits"
  on public.habits for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own rewards" on public.rewards;
create policy "Users manage own rewards"
  on public.rewards for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own point_ledger" on public.point_ledger;
create policy "Users manage own point_ledger"
  on public.point_ledger for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own weight_logs" on public.weight_logs;
create policy "Users manage own weight_logs"
  on public.weight_logs for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
