-- Limit paid-plan checks to the listing owner or an AAL2 administrator.
create or replace function private.listing_has_active_paid_plan(p_listing_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null then
    return false;
  end if;

  return exists (
    select 1
    from public.provider_listings l
    join public.subscriptions s on s.listing_id = l.id
    join public.plans p on p.id = s.plan_id
    where l.id = p_listing_id
      and (
        l.owner_id = auth.uid()
        or (
          (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
          and (auth.jwt() ->> 'aal') = 'aal2'
        )
      )
      and s.status = 'active'
      and s.starts_at <= now()
      and s.ends_at > now()
      and p.price_pence > 0
      and p.code <> 'free'
  );
end;
$$;

revoke all on function private.listing_has_active_paid_plan(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.listing_has_active_paid_plan(uuid) to authenticated;

create or replace function public.listing_has_active_paid_plan(p_listing_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public, private, pg_temp
as $$
  select private.listing_has_active_paid_plan(p_listing_id);
$$;

revoke all on function public.listing_has_active_paid_plan(uuid) from public, anon;
grant execute on function public.listing_has_active_paid_plan(uuid) to authenticated;
