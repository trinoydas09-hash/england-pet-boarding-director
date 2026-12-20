-- Security hardening: enforce moderation state on provider listing inserts.
create or replace function public.guard_provider_listing_insert()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    new.status := 'draft';
    new.is_verified := false;
    new.verification_status := 'pending';
    new.verification_reviewed_at := null;
    new.verification_reviewed_by := null;
    new.verification_notes := null;
    new.licence_checked_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists provider_listing_insert_guard on public.provider_listings;
create trigger provider_listing_insert_guard
before insert on public.provider_listings
for each row execute function public.guard_provider_listing_insert();

revoke all on function public.guard_provider_listing_insert() from public, anon, authenticated;
revoke all on function public.guard_paid_website_url() from public, anon, authenticated;

drop policy if exists "Owners can create their own draft listings" on public.provider_listings;
create policy "Owners can create their own draft listings"
on public.provider_listings
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and status = 'draft'
  and is_verified = false
  and verification_status = 'pending'
  and verification_reviewed_at is null
  and verification_reviewed_by is null
  and verification_notes is null
  and licence_checked_at is null
);

-- Bind invoices to the exact pending subscription, listing and plan.
drop policy if exists "Providers or admins create invoices" on public.invoices;
create policy "Providers or admins create invoices"
on public.invoices
for insert to authenticated
with check (
  (
    provider_id = (select auth.uid())
    and status = 'unpaid'
    and exists (
      select 1 from public.provider_listings l
      where l.id = invoices.listing_id
        and l.owner_id = (select auth.uid())
    )
    and exists (
      select 1 from public.plans p
      where p.id = invoices.plan_id
        and p.is_active
        and p.price_pence = invoices.amount_pence
        and p.name = invoices.plan_name_snapshot
    )
    and exists (
      select 1 from public.subscriptions s
      where s.id = invoices.subscription_id
        and s.provider_id = (select auth.uid())
        and s.listing_id = invoices.listing_id
        and s.plan_id = invoices.plan_id
        and s.status = 'pending'
    )
  )
  or coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'
);

-- Payment amount and currency must exactly match the invoice.
drop policy if exists "Providers or admins insert payments" on public.payments;
create policy "Providers or admins insert payments"
on public.payments
for insert to authenticated
with check (
  (
    provider_id = (select auth.uid())
    and method = 'manual'
    and status = 'pending'
    and gateway is null
    and gateway_payment_id is null
    and reviewed_by is null
    and reviewed_at is null
    and exists (
      select 1 from public.invoices i
      where i.id = payments.invoice_id
        and i.provider_id = (select auth.uid())
        and i.status in ('unpaid', 'pending')
        and i.amount_pence = payments.amount_pence
        and i.currency = payments.currency
    )
  )
  or coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'
);
