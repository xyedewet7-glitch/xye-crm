-- Lead finder and Marketing desk pages. Additive: nothing existing is changed.

-- What the two tools save. Private to each login, and only for people on the team.
create table public.tool_docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tool text not null check (tool in ('lead-finder','marketing-desk')),
  collection text not null check (collection ~ '^[a-z]{1,30}$'),
  doc_id text not null check (length(doc_id) between 1 and 200),
  data jsonb not null check (length(data::text) < 1000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, tool, collection, doc_id)
);
alter table public.tool_docs enable row level security;
revoke all on public.tool_docs from anon;
create policy "tool docs are private to a team member" on public.tool_docs for all to authenticated
  using ((select auth.uid()) = user_id and exists (select 1 from public.team_members m where m.user_id = (select auth.uid())))
  with check ((select auth.uid()) = user_id and exists (select 1 from public.team_members m where m.user_id = (select auth.uid())));

-- Photos and logos for Marketing desk, each login in its own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marketing', 'marketing', false, 8388608, array['image/png','image/jpeg','image/webp']);
create policy "marketing files readable by their owner" on storage.objects for select to authenticated
  using (bucket_id = 'marketing' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.team_members m where m.user_id = (select auth.uid())));
create policy "marketing files added by their owner" on storage.objects for insert to authenticated
  with check (bucket_id = 'marketing' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.team_members m where m.user_id = (select auth.uid())));
create policy "marketing files deletable by their owner" on storage.objects for delete to authenticated
  using (bucket_id = 'marketing' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.team_members m where m.user_id = (select auth.uid())));

-- The CRM customer that is the same company as a lead: same phone, website or name. Not callable from the browser.
create function private.lead_customers(p jsonb)
returns table (id uuid, user_id uuid, label text, stage text, by_phone boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.user_id, coalesce(c.company, c.name), coalesce(c.pipeline_stage, ''),
         coalesce(private.phone_key(c.phone) = private.phone_key(p->>'phone'), false)
  from public.customers c
  where c.user_id in (select t.user_id from public.team_members t where t.team = 'northdesk')
    and (private.phone_key(c.phone) = private.phone_key(p->>'phone')
      or private.host_key(c.website) = private.host_key(p->>'website')
      or regexp_replace(lower(c.company), '[^a-z0-9]', '', 'g') = regexp_replace(lower(p->>'company'), '[^a-z0-9]', '', 'g'))
$$;
revoke all on function private.lead_customers(jsonb) from public, anon, authenticated;

create function private.require_northdesk() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.team_members where user_id = auth.uid() and team = 'northdesk') then
    raise exception 'Only the Northdesk team can use this.' using errcode = '42501';
  end if;
end $$;
revoke all on function private.require_northdesk() from public, anon, authenticated;

-- Which of these leads are already in the CRM.
create function public.lead_finder_marks(p jsonb) returns table (i text, dnc text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_northdesk();
  return query
    select x->>'i', max(c.stage) filter (where c.stage = 'do_not_call')
    from jsonb_array_elements(p) x cross join lateral private.lead_customers(x) c
    group by x->>'i';
end $$;

-- Same rules as the prospect job: duplicates refused, joins the end of the queue.
create function public.lead_finder_add(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_northdesk();
  return public.add_prospect(p);
end $$;

-- A dated to-do for the next working day. One already waiting is kept, not doubled.
create function public.lead_finder_call_next(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v record; d date;
begin
  perform private.require_northdesk();
  select * into v from private.lead_customers(p) c
    where c.stage not in ('won','lost','do_not_call') order by c.by_phone desc limit 1;
  if not found then return null; end if;
  select t.due_date into d from public.tasks t
    where t.customer_id = v.id and not t.completed and t.due_date is not null order by t.due_date limit 1;
  if d is null then
    d := private.add_working_days((now() at time zone 'Europe/Dublin')::date, 1);
    insert into public.tasks (user_id, customer_id, title, due_date, kind)
    values (v.user_id, v.id, 'Call: ' || v.label, d, 'next_step');
  end if;
  return to_char(d, 'FMDay FMDD Mon');
end $$;

revoke all on function public.lead_finder_marks(jsonb), public.lead_finder_add(jsonb), public.lead_finder_call_next(jsonb) from public, anon;
grant execute on function public.lead_finder_marks(jsonb), public.lead_finder_add(jsonb), public.lead_finder_call_next(jsonb) to authenticated;

-- The Claude version of the lead finder copies its searches here, so they open in the CRM too.
-- It connects as the database owner; nobody can call this from a browser.
create function public.lead_finder_save(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select t.user_id from public.team_members t join auth.users u on u.id = t.user_id
  where t.team = 'northdesk' and lower(u.email) = (select lower(value) from private.settings where key = 'morning_email'));
begin
  if jsonb_typeof(p->'data') = 'object' then
    insert into public.tool_docs (user_id, tool, collection, doc_id, data)
    values (v_user, 'lead-finder', p->>'collection', p->>'id', p->'data')
    on conflict (user_id, tool, collection, doc_id) do update set data = excluded.data, updated_at = now();
  else
    delete from public.tool_docs where user_id = v_user and tool = 'lead-finder'
      and collection = p->>'collection' and doc_id = p->>'id';
  end if;
  return 'ok';
end $$;
revoke all on function public.lead_finder_save(jsonb) from public, anon, authenticated;
