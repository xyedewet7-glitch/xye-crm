create or replace function private.phone_key(p text) returns text
language sql immutable set search_path = '' as $$
  select case when length(regexp_replace(coalesce(p,''),'\D','','g')) >= 7
              then right(regexp_replace(p,'\D','','g'), 9) end
$$;

create or replace function private.host_key(p text) returns text
language sql immutable set search_path = '' as $$
  select nullif(regexp_replace(regexp_replace(lower(trim(coalesce(p,''))),'^https?://(www\.)?|^www\.',''),'[/?#].*$',''),'')
$$;

create or replace function private.add_working_days(p_from date, p_days int) returns date
language plpgsql stable security definer set search_path = '' as $$
declare d date := p_from; n int := 0;
begin
  while n < p_days loop
    d := d + 1;
    if extract(isodow from d) < 6 and not exists (select 1 from private.days_off o where o.day = d) then n := n + 1; end if;
  end loop;
  return d;
end $$;

-- Follow-up rules. Retry a no-answer after 2 working days, stop after 4 tries.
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

  if new.task_id is null then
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

  if v_stage in ('new','contacted','interested','follow_up') then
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

-- Website forms: one customer per person, matched on email and then phone.
create or replace function private.website_customer(p jsonb) returns table (cid uuid, returning_customer boolean)
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (p->>'user_id')::uuid; v_email text := lower(trim(p->>'email')); v_id uuid; v_team uuid[];
begin
  perform pg_advisory_xact_lock(hashtext('website_customer'));
  select array_agg(b.user_id) into v_team from public.team_members a join public.team_members b on b.team = a.team where a.user_id = v_user;
  v_team := coalesce(v_team, array[v_user]);
  select c.id into v_id from public.customers c where c.user_id = any(v_team) and lower(trim(c.email)) = v_email
   order by c.created_at limit 1;
  if v_id is null and private.phone_key(p->>'phone') is not null then
    select c.id into v_id from public.customers c
     where c.user_id = any(v_team) and private.phone_key(c.phone) = private.phone_key(p->>'phone')
     order by c.created_at limit 1;
  end if;
  if v_id is not null then
    -- Only fill gaps. A form must never overwrite what was typed in the CRM.
    update public.customers c set
      email = coalesce(nullif(c.email,''), v_email),
      phone = coalesce(nullif(c.phone,''), nullif(p->>'phone','')),
      company = coalesce(nullif(c.company,''), nullif(p->>'company','')),
      industry = coalesce(nullif(c.industry,''), nullif(p->>'trade','')),
      location = coalesce(nullif(c.location,''), nullif(p->>'location','')),
      website = coalesce(nullif(c.website,''), nullif(p->>'website','')),
      pipeline_stage = case when c.pipeline_stage = 'lost' then 'follow_up' else c.pipeline_stage end
    where c.id = v_id;
    return query select v_id, true; return;
  end if;
  insert into public.customers (user_id,name,email,phone,company,status,pipeline_stage,industry,location,website,source)
  values (v_user, p->>'name', v_email, nullif(p->>'phone',''), nullif(p->>'company',''), 'lead', 'new',
          nullif(p->>'trade',''), nullif(p->>'location',''), nullif(p->>'website',''), 'website')
  returning id into v_id;
  return query select v_id, false;
end $$;

create or replace function public.website_lead(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_ret boolean; v_user uuid := (p->>'user_id')::uuid;
begin
  select w.cid, w.returning_customer into v_id, v_ret from private.website_customer(p) w;
  if exists (select 1 from public.notes n where n.customer_id = v_id and n.content = p->>'note' and n.created_at > now() - interval '1 day') then
    return jsonb_build_object('customer_id', v_id, 'returning', true, 'repeat', true);
  end if;
  insert into public.notes (user_id, customer_id, content) values (v_user, v_id, p->>'note');
  if not exists (select 1 from public.deals d where d.customer_id = v_id and d.stage not in ('won','lost')) then
    insert into public.deals (user_id, customer_id, title, value, monthly_value, service, stage)
    values (v_user, v_id, p->>'deal_title', coalesce((p->>'monthly_value')::numeric,0) * 12,
            coalesce((p->>'monthly_value')::numeric,0), p->>'service', 'lead');
  end if;
  if p->>'service' is not null then
    update public.customers set service_interest = array_append(service_interest, p->>'service')
     where id = v_id and not (p->>'service' = any(service_interest));
  end if;
  return jsonb_build_object('customer_id', v_id, 'returning', v_ret, 'repeat', false);
end $$;

-- Weekdays, 5pm to 9pm Irish time, every half hour, 3 hours notice, two weeks ahead.
create or replace function public.booking_slots() returns setof timestamptz
language sql stable security definer set search_path = '' as $$
  select s from (
    select ((d::date + time '17:00') + make_interval(mins => 30 * k)) at time zone 'Europe/Dublin' as s, d::date as dd
    from generate_series((now() at time zone 'Europe/Dublin')::date, (now() at time zone 'Europe/Dublin')::date + 14, interval '1 day') d,
         generate_series(0,7) k) x
  where extract(isodow from dd) < 6
    and s > now() + interval '3 hours'
    and not exists (select 1 from private.days_off o where o.day = dd)
    and not exists (select 1 from public.bookings b where b.starts_at = s and b.status = 'booked')
  order by s
$$;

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
   where id = v_id and pipeline_stage in ('new','contacted','interested','follow_up','lost');
  return jsonb_build_object('customer_id', v_id, 'booking_id', v_b, 'returning', v_ret);
end $$;

create or replace function public.log_visit(p jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.page_views (path, referrer_host, campaign, country, device, is_entry)
  values (left(p->>'path',200), left(nullif(p->>'referrer_host',''),120), left(nullif(p->>'campaign',''),80),
          left(nullif(p->>'country',''),2), left(p->>'device',10), coalesce((p->>'is_entry')::boolean,false))
$$;

do $$ declare f text; begin
  foreach f in array array['website_lead(jsonb)','booking_slots()','website_booking(jsonb)','log_visit(jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
revoke all on function private.website_customer(jsonb) from public, anon, authenticated;
grant execute on function private.add_working_days(date,int) to authenticated, service_role;
