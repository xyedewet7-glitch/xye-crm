-- Sales & Call Tracking for Northdesk CRM
-- Reuses customers (leads), deals, tasks. Adds one table: calls.

-- 1. Pipeline + service interest + industry on existing leads (customers)
alter table public.customers
  add column if not exists pipeline_stage text not null default 'new',
  add column if not exists service_interest text[] not null default '{}',
  add column if not exists industry text;

alter table public.customers
  add constraint customers_pipeline_stage_check check (pipeline_stage in
    ('new','contacted','interested','meeting_booked','proposal_sent','negotiation','won','lost','follow_up')),
  add constraint customers_service_interest_check check (service_interest <@ array
    ['google_ads','meta_ads','seo','google_reviews','ai_automation','crm_systems']::text[]);

-- 2. Recurring revenue + service on existing deals
alter table public.deals
  add column if not exists monthly_value numeric not null default 0,
  add column if not exists service text;

alter table public.deals
  add constraint deals_service_check check (service is null or service in
    ('google_ads','meta_ads','seo','google_reviews','ai_automation','crm_systems'));

-- 3. Calls (every call linked to an existing lead)
create table public.calls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  called_at timestamptz not null default now(),
  outcome text not null check (outcome in
    ('no_answer','answered','qualified','interested','not_interested','callback_requested','meeting_booked')),
  objection text,
  notes text,
  callback_at timestamptz,
  task_id uuid references public.tasks(id) on delete set null,
  created_at timestamptz not null default now()
);
create index calls_customer_idx on public.calls (customer_id);
create index calls_user_called_idx on public.calls (user_id, called_at desc);

alter table public.calls enable row level security;
create policy "calls viewable by owner or team" on public.calls for select
  using (((select auth.uid()) = user_id) or private.shares_team(user_id));
create policy "calls insertable by owner" on public.calls for insert
  with check ((select auth.uid()) = user_id);
create policy "calls updatable by owner or team" on public.calls for update
  using (((select auth.uid()) = user_id) or private.shares_team(user_id))
  with check (((select auth.uid()) = user_id) or private.shares_team(user_id));
create policy "calls deletable by owner or team" on public.calls for delete
  using (((select auth.uid()) = user_id) or private.shares_team(user_id));

-- 4. On call log: create follow-up task (existing tasks table) + advance pipeline
create or replace function public.handle_call_logged() returns trigger
language plpgsql security invoker set search_path = public as $$
declare v_name text; v_stage text;
begin
  select coalesce(company, name), pipeline_stage into v_name, v_stage
    from customers where id = new.customer_id;

  if new.callback_at is not null and new.task_id is null then
    insert into tasks (user_id, customer_id, title, due_date)
    values (new.user_id, new.customer_id, 'Call back: ' || coalesce(v_name, 'lead'),
            (new.callback_at at time zone 'Europe/Dublin')::date)
    returning id into new.task_id;
  end if;

  -- only move forward; never overwrite proposal/negotiation/won/lost
  if v_stage in ('new','contacted','interested','follow_up') then
    update customers set pipeline_stage = case new.outcome
        when 'meeting_booked' then 'meeting_booked'
        when 'interested' then 'interested'
        when 'qualified' then case when v_stage = 'interested' then v_stage else 'interested' end
        when 'callback_requested' then 'follow_up'
        when 'not_interested' then 'lost'
        else case when v_stage = 'new' then 'contacted' else v_stage end
      end
    where id = new.customer_id;
  end if;
  return new;
end $$;

create trigger calls_after_log before insert on public.calls
  for each row execute function public.handle_call_logged();

-- 5. Dashboard + analytics in one call (RLS applies: security invoker)
create or replace function public.sales_dashboard(tz text default 'Europe/Dublin')
returns jsonb language sql stable security invoker set search_path = public as $$
with now_l as (select (now() at time zone tz) n),
b as (
  select date_trunc('day', n) d0, date_trunc('week', n) w0, date_trunc('month', n) m0, n::date today from now_l
),
c as (
  select c.*, (c.called_at at time zone tz) lt, cu.industry,
         c.outcome <> 'no_answer' picked,
         c.outcome in ('qualified','interested','meeting_booked') qual,
         c.outcome = 'meeting_booked' meet
  from calls c join customers cu on cu.id = c.customer_id
),
k as (
  select
    count(*) filter (where lt >= b.d0) calls_today,
    count(*) filter (where lt >= b.w0) calls_week,
    count(*) filter (where lt >= b.w0 and picked) pickups_week,
    count(*) filter (where lt >= b.w0 and qual) qualified_week,
    count(*) filter (where lt >= b.w0 and meet) meetings_week,
    count(*) total_calls, count(*) filter (where picked) pickups,
    count(*) filter (where qual) qualified, count(*) filter (where meet) meetings
  from c, b
),
d as (
  select count(*) filter (where stage='won') deals_won,
         coalesce(sum(monthly_value) filter (where stage='won'),0) mrr,
         coalesce(sum(value) filter (where stage='won'),0) won_value
  from deals
),
f as (
  select count(*) filter (where due_date < b.today) overdue,
         count(*) filter (where due_date >= b.today and due_date <= b.today + 7) upcoming,
         count(*) filter (where due_date <= b.today) due
  from tasks, b where not completed and due_date is not null
)
select jsonb_build_object(
  'calls_today', k.calls_today,
  'calls_this_week', k.calls_week,
  'pickups', k.pickups,
  'pickup_rate', round(100.0 * k.pickups / nullif(k.total_calls,0), 1),
  'qualified_conversations', k.qualified,
  'meetings_booked', k.meetings,
  'meeting_conversion_rate', round(100.0 * k.meetings / nullif(k.pickups,0), 1),
  'calls_to_meetings_rate', round(100.0 * k.meetings / nullif(k.total_calls,0), 1),
  'follow_ups_due', f.due, 'follow_ups_overdue', f.overdue, 'follow_ups_upcoming', f.upcoming,
  'deals_won', d.deals_won, 'mrr', d.mrr, 'won_revenue', d.won_value,
  'this_week', jsonb_build_object('calls', k.calls_week, 'pickups', k.pickups_week,
                                  'qualified', k.qualified_week, 'meetings', k.meetings_week),
  'weekly', (select coalesce(jsonb_agg(x order by x->>'period'),'[]') from (
      select jsonb_build_object('period', to_char(date_trunc('week', lt),'YYYY-MM-DD'),
        'calls', count(*), 'pickups', count(*) filter (where picked),
        'qualified', count(*) filter (where qual), 'meetings', count(*) filter (where meet)) x
      from c, b where lt >= b.w0 - interval '7 weeks' group by date_trunc('week', lt)) s),
  'monthly', (select coalesce(jsonb_agg(x order by x->>'period'),'[]') from (
      select jsonb_build_object('period', to_char(date_trunc('month', lt),'YYYY-MM'),
        'calls', count(*), 'pickups', count(*) filter (where picked),
        'qualified', count(*) filter (where qual), 'meetings', count(*) filter (where meet)) x
      from c, b where lt >= b.m0 - interval '5 months' group by date_trunc('month', lt)) s),
  'top_objections', (select coalesce(jsonb_agg(x),'[]') from (
      select jsonb_build_object('objection', min(trim(objection)), 'count', count(*)) x
      from c where nullif(trim(objection),'') is not null
      group by lower(trim(objection)) order by count(*) desc limit 5) s),
  'industries', (select coalesce(jsonb_agg(x),'[]') from (
      select jsonb_build_object('industry', coalesce(industry,'Unknown'), 'calls', count(*),
        'meetings', count(*) filter (where meet),
        'meeting_rate', round(100.0 * count(*) filter (where meet) / count(*), 1)) x
      from c group by industry
      order by count(*) filter (where meet) desc, count(*) desc) s)
) from k, d, f;
$$;
