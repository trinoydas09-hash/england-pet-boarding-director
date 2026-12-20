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
  or (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
    and ((select auth.jwt()) ->> 'aal') = 'aal2'
  )
);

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
  or (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
    and ((select auth.jwt()) ->> 'aal') = 'aal2'
  )
);
