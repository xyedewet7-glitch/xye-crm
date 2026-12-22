alter table public.customers
  add column if not exists source text,
  add column if not exists website text,
  add column if not exists location text,
  add column if not exists source_url text,
  add column if not exists call_reason text;

alter table public.tasks add column if not exists kind text;
comment on column public.tasks.kind is 'Set on automatic tasks: callback, call_retry, next_step, booking. Empty for tasks people type.';

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  starts_at timestamptz not null,
  visitor_tz text not null,
  topic text,
  status text not null default 'booked' check (status in ('booked','cancelled')),
  owner_reminded_at timestamptz,
  visitor_day_reminded_at timestamptz,
  visitor_hour_reminded_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists bookings_one_per_slot on public.bookings (starts_at) where status = 'booked';
create index if not exists bookings_customer_idx on public.bookings (customer_id);
create index if not exists bookings_user_idx on public.bookings (user_id);
create index if not exists bookings_task_idx on public.bookings (task_id);
alter table public.bookings enable row level security;
create policy "bookings viewable by owner or team" on public.bookings for select to authenticated
  using (((select auth.uid()) = user_id) or private.shares_team(user_id));
create policy "bookings updatable by owner or team" on public.bookings for update to authenticated
  using (((select auth.uid()) = user_id) or private.shares_team(user_id))
  with check (((select auth.uid()) = user_id) or private.shares_team(user_id));

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  viewed_at timestamptz not null default now(),
  path text not null,
  referrer_host text,
  campaign text,
  country text,
  device text,
  is_entry boolean not null default false
);
create index if not exists page_views_at_idx on public.page_views (viewed_at);
alter table public.page_views enable row level security;
create policy "page views visible to team" on public.page_views for select to authenticated
  using (exists (select 1 from public.team_members m where m.user_id = (select auth.uid())));

create table if not exists private.settings (key text primary key, value text not null);
insert into private.settings values
  ('morning_email','you@example.com'),
  ('visitor_reminders','off')
on conflict (key) do nothing;

create table if not exists private.days_off (day date primary key, label text);
insert into private.days_off values
  ('2026-12-25','Christmas Day'),('2026-12-26','St Stephen''s Day'),('2027-01-01','New Year''s Day')
on conflict do nothing;

create table if not exists private.job_log (
  job text not null, run_key text not null, ran_at timestamptz not null default now(), primary key (job, run_key)
);
