-- Enable Row Level Security and add owner-scoped policies for the
-- existing tables. Table/column names are untouched — this only adds
-- security, it does not alter your schema.
--
-- Run this in the Supabase SQL editor, or via `supabase db push`.

-- ---------------------------------------------------------------------
-- profiles: a user can only see/edit their own profile row (id = auth.uid())
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by owner" on public.profiles;
create policy "Profiles are viewable by owner"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Profiles are insertable by owner" on public.profiles;
create policy "Profiles are insertable by owner"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Profiles are updatable by owner" on public.profiles;
create policy "Profiles are updatable by owner"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------
-- customers
-- ---------------------------------------------------------------------
alter table public.customers enable row level security;

drop policy if exists "Customers are viewable by owner" on public.customers;
create policy "Customers are viewable by owner"
  on public.customers for select
  using (auth.uid() = user_id);

drop policy if exists "Customers are insertable by owner" on public.customers;
create policy "Customers are insertable by owner"
  on public.customers for insert
  with check (auth.uid() = user_id);

drop policy if exists "Customers are updatable by owner" on public.customers;
create policy "Customers are updatable by owner"
  on public.customers for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Customers are deletable by owner" on public.customers;
create policy "Customers are deletable by owner"
  on public.customers for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------
alter table public.tasks enable row level security;

drop policy if exists "Tasks are viewable by owner" on public.tasks;
create policy "Tasks are viewable by owner"
  on public.tasks for select
  using (auth.uid() = user_id);

drop policy if exists "Tasks are insertable by owner" on public.tasks;
create policy "Tasks are insertable by owner"
  on public.tasks for insert
  with check (auth.uid() = user_id);

drop policy if exists "Tasks are updatable by owner" on public.tasks;
create policy "Tasks are updatable by owner"
  on public.tasks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Tasks are deletable by owner" on public.tasks;
create policy "Tasks are deletable by owner"
  on public.tasks for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- notes
-- ---------------------------------------------------------------------
alter table public.notes enable row level security;

drop policy if exists "Notes are viewable by owner" on public.notes;
create policy "Notes are viewable by owner"
  on public.notes for select
  using (auth.uid() = user_id);

drop policy if exists "Notes are insertable by owner" on public.notes;
create policy "Notes are insertable by owner"
  on public.notes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Notes are updatable by owner" on public.notes;
create policy "Notes are updatable by owner"
  on public.notes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Notes are deletable by owner" on public.notes;
create policy "Notes are deletable by owner"
  on public.notes for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- deals
-- ---------------------------------------------------------------------
alter table public.deals enable row level security;

drop policy if exists "Deals are viewable by owner" on public.deals;
create policy "Deals are viewable by owner"
  on public.deals for select
  using (auth.uid() = user_id);

drop policy if exists "Deals are insertable by owner" on public.deals;
create policy "Deals are insertable by owner"
  on public.deals for insert
  with check (auth.uid() = user_id);

drop policy if exists "Deals are updatable by owner" on public.deals;
create policy "Deals are updatable by owner"
  on public.deals for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Deals are deletable by owner" on public.deals;
create policy "Deals are deletable by owner"
  on public.deals for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- Auto-create a profile row whenever a new auth user signs up, so
-- Settings never has to handle a "no profile yet" state.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
