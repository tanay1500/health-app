-- 1. HABITS: Reusable healthy activity presets
create table habits (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  points integer not null check (points > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. REWARDS: Redeemable rewards catalog
create table rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  cost integer not null check (cost > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. POINT LEDGER: Bank-statement history of every point earned or spent
create table point_ledger (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  points integer not null, -- positive (+25) for earn, negative (-100) for redeem
  type text not null check (type in ('earn', 'redeem')),
  created_at timestamptz not null default now()
);

-- 4. WEIGHT LOGS: Daily weigh-ins for your Weight vs. Time chart
create table weight_logs (
  id uuid primary key default gen_random_uuid(),
  weight_kg numeric(5, 2) not null check (weight_kg > 0),
  logged_date date not null unique default current_date,
  created_at timestamptz not null default now()
);

-- SEED DATA: Pre-populate your starter habits & rewards so the app is ready to use
insert into habits (title, points) values
  ('Workout Completed', 25),
  ('10,000 Steps', 15),
  ('Clean Eating Day', 20),
  ('Hit Protein Goal', 15),
  ('30 Min Cardio', 20);

insert into rewards (title, cost) values
  ('Guilt-Free Dessert', 60),
  ('Cheat Meal', 100),
  ('Skip Leg Day', 150),
  ('Full Rest & Couch Day', 200);

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on table
  public.habits,
  public.rewards,
  public.point_ledger,
  public.weight_logs
to anon, authenticated;
