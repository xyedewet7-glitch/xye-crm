-- Adds a created_at column to customers so the Customers module can show,
-- filter, and sort by "date added" — approved by the user since the
-- original schema didn't include it. Non-destructive: existing rows get
-- `now()` as a backfill default, no data is altered or removed.

alter table public.customers
  add column if not exists created_at timestamptz not null default now();
