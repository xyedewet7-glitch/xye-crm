-- Lead pages for clients. Each page is a form at northdesk.space/c/<slug>.
-- What comes in lands in client_leads, where Northdesk marks each one as a real
-- inquiry or not. The client sees the same list at northdesk.space/r/<report_token>.
-- Only adds things: nothing that exists is changed.

create table public.client_pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 60 and slug <> 'sample'),
  business_name text not null check (length(trim(business_name)) between 2 and 120),
  headline text not null check (length(trim(headline)) between 5 and 120),
  intro text check (length(intro) <= 400),
  phone text check (length(phone) <= 40),
  area text check (length(area) <= 160),
  needs text[] not null default '{}' check (cardinality(needs) between 1 and 8),
  alert_email text check (alert_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  goal int not null default 5 check (goal between 1 and 1000),
  active boolean not null default true,
  report_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create index client_pages_user_id_idx on public.client_pages (user_id);
create index client_pages_customer_id_idx on public.client_pages (customer_id);

create table public.client_leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  page_id uuid not null references public.client_pages(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  phone text not null check (length(phone) <= 40),
  email text check (length(email) <= 254),
  town text check (length(town) <= 120),
  need text check (length(need) <= 120),
  message text check (length(message) <= 2000),
  source text not null default 'page' check (length(source) <= 80),
  status text not null default 'new' check (status in ('new','real','not_real')),
  created_at timestamptz not null default now()
);
create index client_leads_page_id_idx on public.client_leads (page_id, created_at desc);
create index client_leads_user_id_idx on public.client_leads (user_id);

alter table public.client_pages enable row level security;
alter table public.client_leads enable row level security;
revoke all on public.client_pages, public.client_leads from anon;

create policy "client pages viewable by owner or team" on public.client_pages for select to authenticated
  using ((select auth.uid()) = user_id or private.shares_team(user_id));
create policy "client pages insertable by owner" on public.client_pages for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "client pages updatable by owner or team" on public.client_pages for update to authenticated
  using ((select auth.uid()) = user_id or private.shares_team(user_id))
  with check ((select auth.uid()) = user_id or private.shares_team(user_id));

create policy "client leads viewable by owner or team" on public.client_leads for select to authenticated
  using ((select auth.uid()) = user_id or private.shares_team(user_id));
-- The page has to be one you can see, so nobody can add to someone else's count.
create policy "client leads insertable by owner" on public.client_leads for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.client_pages g where g.id = page_id));
create policy "client leads updatable by owner or team" on public.client_leads for update to authenticated
  using ((select auth.uid()) = user_id or private.shares_team(user_id))
  with check ((select auth.uid()) = user_id or private.shares_team(user_id));
create policy "client leads deletable by owner or team" on public.client_leads for delete to authenticated
  using ((select auth.uid()) = user_id or private.shares_team(user_id));

-- The website calls these three with its server key. Nobody else can.

create function public.client_page(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('slug', g.slug, 'business_name', g.business_name, 'headline', g.headline,
           'intro', g.intro, 'phone', g.phone, 'area', g.area, 'needs', g.needs)
  from public.client_pages g where g.slug = p_slug and g.active
$$;

create function public.client_page_lead(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g public.client_pages; v_repeat boolean;
begin
  select * into g from public.client_pages where slug = p->>'slug' and active;
  if g.id is null then return jsonb_build_object('error', 'no_page'); end if;
  -- One at a time per page, so a double tap can't save the same person twice.
  perform pg_advisory_xact_lock(hashtext('client_page_lead' || g.id::text));
  v_repeat := exists (select 1 from public.client_leads l where l.page_id = g.id
     and private.phone_key(l.phone) = private.phone_key(p->>'phone')
     and l.need is not distinct from nullif(p->>'need', '')
     and l.message is not distinct from nullif(p->>'message', '')
     and l.created_at > now() - interval '1 day');
  if not v_repeat then
    insert into public.client_leads (user_id, page_id, name, phone, email, town, need, message, source)
    values (g.user_id, g.id, p->>'name', p->>'phone', nullif(p->>'email', ''), nullif(p->>'town', ''),
            nullif(p->>'need', ''), nullif(p->>'message', ''), coalesce(nullif(left(p->>'source', 80), ''), 'page'));
  end if;
  return jsonb_build_object('business_name', g.business_name, 'alert_email', g.alert_email,
                            'report_token', g.report_token, 'repeat', v_repeat);
end $$;

create function public.client_report(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('business_name', g.business_name, 'goal', g.goal,
    'real', (select count(*) from public.client_leads l where l.page_id = g.id and l.status = 'real'),
    'leads', (select coalesce(jsonb_agg(jsonb_build_object('name', x.name, 'phone', x.phone, 'email', x.email, 'town', x.town,
        'need', x.need, 'message', x.message, 'status', x.status, 'created_at', x.created_at) order by x.created_at desc), '[]')
      from (select * from public.client_leads l where l.page_id = g.id order by l.created_at desc limit 200) x))
  from public.client_pages g where g.report_token = p_token and g.active
$$;

revoke all on function public.client_page(text), public.client_page_lead(jsonb), public.client_report(uuid) from public, anon, authenticated;
grant execute on function public.client_page(text), public.client_page_lead(jsonb), public.client_report(uuid) to service_role;
