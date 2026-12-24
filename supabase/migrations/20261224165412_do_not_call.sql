-- "Do not call": a call outcome and a customer stage that keep a company off
-- every call list, reminder and follow-up draft.

alter table public.calls drop constraint calls_outcome_check;
alter table public.calls add constraint calls_outcome_check check (outcome in
  ('no_answer','answered','qualified','interested','not_interested','callback_requested','meeting_booked','do_not_call'));

alter table public.customers drop constraint customers_pipeline_stage_check;
alter table public.customers add constraint customers_pipeline_stage_check check (pipeline_stage in
  ('new','contacted','interested','meeting_booked','proposal_sent','negotiation','won','lost','follow_up','do_not_call'));

-- Works the same whether the stage comes from a logged call or the customer form.
create or replace function public.close_tasks_on_do_not_call()
returns trigger language plpgsql set search_path to '' as $$
begin
  update public.tasks set completed = true where customer_id = new.id and not completed;
  return new;
end $$;
revoke all on function public.close_tasks_on_do_not_call() from public, anon, authenticated;

create trigger customers_do_not_call after update of pipeline_stage on public.customers
  for each row when (new.pipeline_stage = 'do_not_call' and old.pipeline_stage is distinct from 'do_not_call')
  execute function public.close_tasks_on_do_not_call();

create or replace function public.handle_call_logged() returns trigger
language plpgsql security invoker set search_path = public as $$
declare v_name text; v_stage text; v_tries int; v_day date; v_title text; v_kind text; v_due date;
begin
  select coalesce(company, name), pipeline_stage into v_name, v_stage from customers where id = new.customer_id;
  v_name := coalesce(v_name, 'lead');
  v_day := (new.called_at at time zone 'Europe/Dublin')::date;

  -- This call deals with whatever automatic reminder was waiting.
  update tasks set completed = true
   where customer_id = new.customer_id and not completed and kind in ('callback','call_retry','next_step');

  if new.task_id is null and new.outcome <> 'do_not_call' and coalesce(v_stage, '') <> 'do_not_call' then
    if new.callback_at is not null then
      v_kind := 'callback'; v_title := 'Call back: ' || v_name;
      v_due := (new.callback_at at time zone 'Europe/Dublin')::date;
    elsif new.outcome = 'no_answer' then
      select count(*) + 1 into v_tries from calls c
       where c.customer_id = new.customer_id and c.outcome = 'no_answer'
         and c.called_at > coalesce((select max(x.called_at) from calls x
              where x.customer_id = new.customer_id and x.outcome <> 'no_answer'), '-infinity');
      if v_tries < 4 and v_stage not in ('won','lost') then
        v_kind := 'call_retry'; v_title := format('Try again (%s of 4): %s', v_tries + 1, v_name);
        v_due := private.add_working_days(v_day, 2);
      end if;
    elsif new.outcome = 'callback_requested' then
      v_kind := 'callback'; v_title := 'Call back: ' || v_name; v_due := private.add_working_days(v_day, 1);
    elsif new.outcome in ('interested','qualified') then
      v_kind := 'next_step'; v_title := 'Agree the next step: ' || v_name; v_due := private.add_working_days(v_day, 1);
    end if;
    if v_kind is not null then
      insert into tasks (user_id, customer_id, title, due_date, kind)
      values (new.user_id, new.customer_id, v_title, v_due, v_kind) returning id into new.task_id;
    end if;
  end if;

  if new.outcome = 'do_not_call' then
    -- Wins from any stage. The trigger on customers closes their open tasks.
    update customers set pipeline_stage = 'do_not_call' where id = new.customer_id;
  elsif v_stage in ('new','contacted','interested','follow_up') then
    update customers set pipeline_stage = case new.outcome
        when 'meeting_booked' then 'meeting_booked'
        when 'interested' then 'interested'
        when 'qualified' then 'interested'
        when 'callback_requested' then 'follow_up'
        when 'not_interested' then 'lost'
        else case when v_stage = 'new' then 'contacted' else v_stage end end
    where id = new.customer_id;
  end if;
  return new;
end $$;

-- Someone who books a call themselves has asked to be called.
create or replace function public.website_booking(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_ret boolean; v_user uuid := (p->>'user_id')::uuid; v_at timestamptz := (p->>'starts_at')::timestamptz; v_task uuid; v_b uuid;
begin
  perform pg_advisory_xact_lock(hashtext('website_booking'));
  if not exists (select 1 from public.booking_slots() s where s = v_at) then
    return jsonb_build_object('error','slot_taken');
  end if;
  select w.cid, w.returning_customer into v_id, v_ret from private.website_customer(p) w;
  if exists (select 1 from public.bookings b where b.customer_id = v_id and b.status = 'booked' and b.starts_at > now()) then
    return jsonb_build_object('error','already_booked');
  end if;
  insert into public.tasks (user_id, customer_id, title, due_date, kind)
  values (v_user, v_id, format('Strategy call, %s Irish time: %s', to_char(v_at at time zone 'Europe/Dublin','HH24:MI'), coalesce(nullif(p->>'company',''), p->>'name')),
          (v_at at time zone 'Europe/Dublin')::date, 'booking') returning id into v_task;
  insert into public.bookings (user_id, customer_id, task_id, starts_at, visitor_tz, topic)
  values (v_user, v_id, v_task, v_at, p->>'visitor_tz', p->>'topic') returning id into v_b;
  insert into public.notes (user_id, customer_id, content) values (v_user, v_id, p->>'note');
  update public.customers set pipeline_stage = 'meeting_booked'
   where id = v_id and pipeline_stage in ('new','contacted','interested','follow_up','lost','do_not_call');
  return jsonb_build_object('customer_id', v_id, 'booking_id', v_b, 'returning', v_ret);
end $$;

create or replace function public.morning_brief(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
with t as (select (now() at time zone 'Europe/Dublin')::date as today),
team as (select b.user_id from public.team_members a join public.team_members b on b.team = a.team where a.user_id = p_user
         union select p_user),
cu as (select c.* from public.customers c where c.user_id in (select user_id from team)),
last_no as (
  select c.id, (select count(*) from public.calls k where k.customer_id = c.id and k.outcome='no_answer'
     and k.called_at > coalesce((select max(x.called_at) from public.calls x where x.customer_id=c.id and x.outcome<>'no_answer'),'-infinity')) as tries
  from cu c),
act as (
  select c.id, greatest(c.created_at,
    coalesce((select max(k.called_at) from public.calls k where k.customer_id=c.id), c.created_at),
    coalesce((select max(n.created_at) from public.notes n where n.customer_id=c.id and n.content not like '**Draft:%' and n.content not like '**AI draft:%'), c.created_at),
    coalesce((select max(b.starts_at) from public.bookings b where b.customer_id=c.id and b.status='booked'), c.created_at)) as last_at
  from cu c),
card as (
  select c.id, jsonb_build_object('id',c.id,'name',coalesce(c.company,c.name),'contact',case when c.company is not null and c.name<>c.company then c.name end,
    'phone',c.phone,'location',c.location,'reason',c.call_reason,'source_url',c.source_url,'stage',c.pipeline_stage) as j from cu c)
select jsonb_build_object(
 'today', (select today from t),
 'to', (select value from private.settings where key='morning_email'),
 'due', (select coalesce(jsonb_agg(x.j order by x.due_date),'[]') from (
     select k.due_date, coalesce((select card.j from card where card.id=k.customer_id),'{}') || jsonb_build_object('title',k.title,'due',k.due_date) as j
     from public.tasks k left join cu c on c.id=k.customer_id cross join t
     where k.user_id in (select user_id from team) and not k.completed and k.due_date <= t.today
       and coalesce(k.kind,'') <> 'booking' and coalesce(c.pipeline_stage,'') not in ('won','lost','do_not_call')
     order by k.due_date limit 25) x),
 'calls_booked', (select coalesce(jsonb_agg(jsonb_build_object('at',b.starts_at,'tz',b.visitor_tz,'topic',b.topic) || card.j order by b.starts_at),'[]')
     from public.bookings b join card on card.id=b.customer_id cross join t where b.status='booked' and card.j->>'stage' <> 'do_not_call' and (b.starts_at at time zone 'Europe/Dublin')::date = t.today),
 'website_leads', (select coalesce(jsonb_agg(x.j),'[]') from (select card.j from cu join card on card.id=cu.id
     where cu.source='website' and cu.pipeline_stage='new' and not exists (select 1 from public.calls k where k.customer_id=cu.id) order by cu.created_at limit 15) x),
 'prospects', (select coalesce(jsonb_agg(x.j),'[]') from (select card.j from cu join card on card.id=cu.id
     where cu.source='prospect research' and cu.pipeline_stage='new' and not exists (select 1 from public.calls k where k.customer_id=cu.id) order by cu.created_at, cu.id limit 10) x),
 'prospects_left', (select count(*) from cu where cu.source='prospect research' and cu.pipeline_stage='new'),
 'quiet', (select coalesce(jsonb_agg(x.j),'[]') from (
     select card.j || jsonb_build_object('last', (act.last_at at time zone 'Europe/Dublin')::date) as j
     from cu join card on card.id=cu.id join act on act.id=cu.id join last_no on last_no.id=cu.id
     where cu.pipeline_stage in ('contacted','interested','follow_up','meeting_booked','proposal_sent','negotiation')
       and act.last_at < now() - interval '7 days' and last_no.tries < 4
       and not exists (select 1 from public.tasks k where k.customer_id=cu.id and not k.completed and k.due_date is not null)
     order by act.last_at limit 10) x),
 'drafts', (select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',coalesce(c.company,c.name),'title',split_part(replace(n.content,'**',''),E'\n',1)) order by n.created_at),'[]')
     from public.notes n join cu c on c.id=n.customer_id where n.content like '**Draft:%' and n.created_at > now() - case when extract(isodow from now())=1 then interval '3 days' else interval '1 day' end),
 'visits', (select jsonb_build_object('entries',count(*) filter (where is_entry),'views',count(*),
     'top', (select coalesce(jsonb_agg(jsonb_build_object('path',a.path,'n',a.n)),'[]') from (select path,count(*) as n from public.page_views where viewed_at>now()-interval '7 days' group by 1 order by 2 desc limit 5) a),
     'from', (select coalesce(jsonb_agg(jsonb_build_object('host',a.h,'n',a.n)),'[]') from (select coalesce(campaign,referrer_host,'direct') as h,count(*) as n from public.page_views where viewed_at>now()-interval '7 days' and is_entry group by 1 order by 2 desc limit 5) a))
     from public.page_views where viewed_at > now() - interval '7 days')
)
$$;

create or replace function public.drafts_needed() returns table (customer_id uuid, kind text, customer text, contact text, email text, trade text, location text, website text, stage text, details text, since timestamptz)
language sql stable security definer set search_path = '' as $$
  with cu as (select * from public.customers c where c.user_id in (select user_id from public.team_members where team='northdesk')),
  has as (select n.customer_id as cid, n.content, n.created_at from public.notes n where n.content like '**Draft:%' or n.content like '**AI draft:%')
  select cu.id,'growth check',coalesce(cu.company,cu.name),cu.name,cu.email,cu.industry,cu.location,cu.website,cu.pipeline_stage,n.content,n.created_at
    from cu join public.notes n on n.customer_id=cu.id where n.content like '**Website lead**%Free Google check request%'
     and not exists (select 1 from has where has.cid=cu.id and has.content like '**Draft: growth check%' and has.created_at>n.created_at)
  union all
  select cu.id,'enquiry reply',coalesce(cu.company,cu.name),cu.name,cu.email,cu.industry,cu.location,cu.website,cu.pipeline_stage,n.content,n.created_at
    from cu join public.notes n on n.customer_id=cu.id where n.content like '**Website lead**%' and n.content not like '%Free Google check request%'
     and not exists (select 1 from has where has.cid=cu.id and (has.content like '**Draft: enquiry reply%' or has.content like '**AI draft: first reply%') and has.created_at>n.created_at)
  union all
  select cu.id,'after-call email',coalesce(cu.company,cu.name),cu.name,cu.email,cu.industry,cu.location,cu.website,cu.pipeline_stage,
         format('Outcome: %s. Objection: %s. Notes: %s',k.outcome,coalesce(k.objection,'none'),k.notes),k.created_at
    from cu join public.calls k on k.customer_id=cu.id where k.outcome not in ('no_answer','not_interested','do_not_call') and cu.pipeline_stage <> 'do_not_call' and coalesce(k.notes,'')<>'' and k.created_at>now()-interval '7 days'
     and not exists (select 1 from has where has.cid=cu.id and has.content like '**Draft: after-call email%' and has.created_at>k.created_at)
  union all
  select cu.id,'proposal',coalesce(cu.company,cu.name),cu.name,cu.email,cu.industry,cu.location,cu.website,cu.pipeline_stage,
         (select string_agg(format('%s (%s): %s',k.called_at::date,k.outcome,k.notes),E'\n' order by k.called_at) from public.calls k where k.customer_id=cu.id and k.notes is not null),
         (select max(k.created_at) from public.calls k where k.customer_id=cu.id)
    from cu where cu.pipeline_stage in ('interested','meeting_booked')
     and exists (select 1 from public.calls k where k.customer_id=cu.id and k.outcome in ('interested','qualified') and length(coalesce(k.notes,''))>=40)
     and not exists (select 1 from has where has.cid=cu.id and has.content like '**Draft: proposal%')
$$;
