-- Paid-plan entitlement for displaying and editing an official business website.
create or replace function public.listing_has_active_paid_plan(p_listing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.subscriptions s
    join public.plans p on p.id = s.plan_id
    where s.listing_id = p_listing_id
      and s.status = 'active'
      and s.starts_at <= now()
      and s.ends_at > now()
      and p.price_pence > 0
      and p.code <> 'free'
  );
$$;

revoke all on function public.listing_has_active_paid_plan(uuid) from public;
grant execute on function public.listing_has_active_paid_plan(uuid) to anon, authenticated;

create or replace function public.guard_paid_website_url()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin'
     and new.website_url is distinct from old.website_url
     and nullif(btrim(new.website_url), '') is not null then
    if not exists (
      select 1
      from public.subscriptions s
      join public.plans p on p.id = s.plan_id
      where s.listing_id = new.id
        and s.provider_id = auth.uid()
        and s.status = 'active'
        and s.starts_at <= now()
        and s.ends_at > now()
        and p.price_pence > 0
        and p.code <> 'free'
    ) then
      raise exception 'An active paid plan is required to add an official website URL';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists provider_paid_website_guard on public.provider_listings;
create trigger provider_paid_website_guard
before update of website_url on public.provider_listings
for each row execute function public.guard_paid_website_url();
