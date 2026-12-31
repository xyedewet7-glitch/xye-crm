-- Read-only: how calls went, for customers with a logged call or matching one of the given leads.
create function private.lead_results(p jsonb)
returns table (i text, calls integer, answered boolean, interested boolean, meeting boolean)
language sql stable security definer set search_path = '' as $$
  with m as (
    select c.id, min(x->>'i') i from jsonb_array_elements(p) x cross join lateral private.lead_customers(x) c group by c.id
  ), k as (
    select customer_id, count(*)::int n, bool_or(outcome <> 'no_answer') a,
           bool_or(outcome in ('qualified','interested','meeting_booked')) t, bool_or(outcome = 'meeting_booked') b
    from public.calls group by customer_id
  )
  select m.i, coalesce(k.n, 0), coalesce(k.a, false), coalesce(k.t, false),
         coalesce(k.b, false) or exists (select 1 from public.bookings b where b.customer_id = c.id and b.status = 'booked')
  from public.customers c left join m on m.id = c.id left join k on k.customer_id = c.id
  where c.user_id in (select t.user_id from public.team_members t where t.team = 'northdesk')
    and (m.id is not null or k.customer_id is not null)
$$;
revoke all on function private.lead_results(jsonb) from public, anon, authenticated;

create function public.lead_finder_results(p jsonb)
returns table (i text, calls integer, answered boolean, interested boolean, meeting boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_northdesk();
  return query select * from private.lead_results(p);
end $$;
revoke all on function public.lead_finder_results(jsonb) from public, anon;
grant execute on function public.lead_finder_results(jsonb) to authenticated;
