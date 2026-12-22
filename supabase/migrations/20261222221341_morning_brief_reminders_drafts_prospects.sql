create or replace function public.job_token_ok(p_token text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets s where s.name = 'northdesk_job_token' and s.decrypted_secret = p_token and length(p_token) > 30)
$$;
create or replace function public.claim_job(p_job text, p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.job_log (job, run_key) values (p_job, p_key) on conflict do nothing;
  return found;
end $$;
create or replace function public.release_job(p_job text, p_key text) returns void
language sql security definer set search_path = '' as $$ delete from private.job_log where job = p_job and run_key = p_key $$;

create or replace function public.due_booking_reminders() returns jsonb
language sql stable security definer set search_path = '' as $$
  with b as (
    select b.*, c.name, c.company, c.phone, c.email, (select value from private.settings where key='visitor_reminders') = 'on' as visitors_on
    from public.bookings b join public.customers c on c.id = b.customer_id
    where b.status = 'booked' and b.starts_at > now() and b.starts_at < now() + interval '25 hours')
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'kind',k,'starts_at',starts_at,'visitor_tz',visitor_tz,'topic',topic,
           'name',name,'company',company,'phone',phone,'email',email)),'[]')
  from (
    select b.*, 'owner' as k from b where owner_reminded_at is null and starts_at < now() + interval '70 minutes'
    union all select b.*, 'visitor_day' from b where visitors_on and visitor_day_reminded_at is null and email is not null and created_at < starts_at - interval '26 hours' and starts_at > now() + interval '3 hours'
    union all select b.*, 'visitor_hour' from b where visitors_on and visitor_hour_reminded_at is null and email is not null and starts_at < now() + interval '70 minutes'
  ) r
$$;
create or replace function public.mark_booking_reminder(p_id uuid, p_kind text) returns void
language sql security definer set search_path = '' as $$
  update public.bookings set
    owner_reminded_at = case when p_kind='owner' then now() else owner_reminded_at end,
    visitor_day_reminded_at = case when p_kind='visitor_day' then now() else visitor_day_reminded_at end,
    visitor_hour_reminded_at = case when p_kind='visitor_hour' then now() else visitor_hour_reminded_at end
  where id = p_id
$$;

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
       and coalesce(k.kind,'') <> 'booking' and coalesce(c.pipeline_stage,'') not in ('won','lost')
     order by k.due_date limit 25) x),
 'calls_booked', (select coalesce(jsonb_agg(jsonb_build_object('at',b.starts_at,'tz',b.visitor_tz,'topic',b.topic) || card.j order by b.starts_at),'[]')
     from public.bookings b join card on card.id=b.customer_id cross join t where b.status='booked' and (b.starts_at at time zone 'Europe/Dublin')::date = t.today),
 'website_leads', (select coalesce(jsonb_agg(x.j),'[]') from (select card.j from cu join card on card.id=cu.id
     where cu.source='website' and cu.pipeline_stage='new' and not exists (select 1 from public.calls k where k.customer_id=cu.id) order by cu.created_at limit 15) x),
 'prospects', (select coalesce(jsonb_agg(x.j),'[]') from (select card.j from cu join card on card.id=cu.id
     where cu.source='prospect research' and cu.pipeline_stage='new' and not exists (select 1 from public.calls k where k.customer_id=cu.id) order by cu.created_at, cu.id limit 5) x),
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

create or replace function public.add_prospect(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select t.user_id from public.team_members t join auth.users u on u.id=t.user_id
                         where t.team='northdesk' and lower(u.email)=(select lower(value) from private.settings where key='morning_email'));
        v_id uuid; v_team uuid[];
begin
  if coalesce(trim(p->>'company'),'')='' or private.phone_key(p->>'phone') is null or coalesce(p->>'source_url','') !~ '^https?://'
     or length(coalesce(p->>'call_reason','')) < 15 or coalesce(p->>'location','')='' then
    return 'rejected: needs company, phone, location, source_url and call_reason';
  end if;
  select array_agg(user_id) into v_team from public.team_members where team='northdesk';
  select c.id into v_id from public.customers c where c.user_id = any(v_team) and (
       private.phone_key(c.phone)=private.phone_key(p->>'phone')
    or private.host_key(c.website)=private.host_key(p->>'website')
    or regexp_replace(lower(c.company),'[^a-z0-9]','','g')=regexp_replace(lower(p->>'company'),'[^a-z0-9]','','g')) limit 1;
  if v_id is not null then return 'duplicate: already in the CRM'; end if;
  insert into public.customers (user_id,name,company,phone,email,status,pipeline_stage,industry,source,website,location,source_url,call_reason)
  values (v_user,p->>'company',p->>'company',p->>'phone',nullif(p->>'email',''),'lead','new',coalesce(p->>'trade','Septic or excavation'),
          'prospect research',nullif(p->>'website',''),p->>'location',p->>'source_url',p->>'call_reason') returning id into v_id;
  insert into public.notes (user_id,customer_id,content) values (v_user,v_id,
    format(E'**Prospect research**\n\n- Reason to call: %s\n- Source: %s\n- Checked: %s%s', p->>'call_reason', p->>'source_url', current_date,
      case when coalesce(p->>'extra','')<>'' then E'\n- '||(p->>'extra') else '' end));
  return 'added';
end $$;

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
    from cu join public.calls k on k.customer_id=cu.id where k.outcome not in ('no_answer','not_interested') and coalesce(k.notes,'')<>'' and k.created_at>now()-interval '7 days'
     and not exists (select 1 from has where has.cid=cu.id and has.content like '**Draft: after-call email%' and has.created_at>k.created_at)
  union all
  select cu.id,'proposal',coalesce(cu.company,cu.name),cu.name,cu.email,cu.industry,cu.location,cu.website,cu.pipeline_stage,
         (select string_agg(format('%s (%s): %s',k.called_at::date,k.outcome,k.notes),E'\n' order by k.called_at) from public.calls k where k.customer_id=cu.id and k.notes is not null),
         (select max(k.created_at) from public.calls k where k.customer_id=cu.id)
    from cu where cu.pipeline_stage in ('interested','meeting_booked')
     and exists (select 1 from public.calls k where k.customer_id=cu.id and k.outcome in ('interested','qualified') and length(coalesce(k.notes,''))>=40)
     and not exists (select 1 from has where has.cid=cu.id and has.content like '**Draft: proposal%')
$$;
create or replace function public.save_draft(p_customer uuid, p_kind text, p_body text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if p_kind not in ('growth check','enquiry reply','after-call email','proposal') then return 'rejected: unknown kind'; end if;
  if length(coalesce(p_body,'')) < 40 then return 'rejected: too short'; end if;
  insert into public.notes (user_id, customer_id, content)
  select c.user_id, c.id, format(E'**Draft: %s** (not sent, please check)\n\n%s', p_kind, p_body) from public.customers c where c.id = p_customer;
  return case when found then 'saved' else 'rejected: no such customer' end;
end $$;

do $$ declare f text; begin
  foreach f in array array['job_token_ok(text)','claim_job(text,text)','release_job(text,text)',
    'due_booking_reminders()','mark_booking_reminder(uuid,text)','morning_brief(uuid)','add_prospect(jsonb)','drafts_needed()','save_draft(uuid,text,text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'northdesk_job_token','Lets the scheduler call the website jobs');
