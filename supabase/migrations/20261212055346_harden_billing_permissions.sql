-- Harden billing RPC and consolidate billing RLS policies.
-- The provider submission function now runs as invoker; row/column permissions constrain it.
drop function if exists public.submit_manual_payment(uuid,text,text);
create or replace function public.submit_manual_payment(
  p_invoice_id uuid,
  p_transaction_reference text,
  p_proof_url text default null
) returns uuid
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_user uuid := (select auth.uid());
  v_invoice public.invoices%rowtype;
  v_payment uuid;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  if char_length(trim(coalesce(p_transaction_reference,''))) not between 3 and 160 then
    raise exception 'Enter a valid bank transaction reference';
  end if;
  if p_proof_url is not null and p_proof_url !~* '^https://' then
    raise exception 'Payment proof must use a secure HTTPS URL';
  end if;
  if not exists (select 1 from public.payment_methods where id=true and manual_enabled=true) then
    raise exception 'Manual payments are temporarily unavailable';
  end if;
  select * into v_invoice from public.invoices
    where id=p_invoice_id and provider_id=v_user for update;
  if not found or v_invoice.status <> 'unpaid' then
    raise exception 'This invoice is not available for payment';
  end if;
  if exists (select 1 from public.payments where invoice_id=p_invoice_id and status='pending') then
    raise exception 'A payment is already awaiting review for this invoice';
  end if;

  insert into public.payments(invoice_id,provider_id,amount_pence,currency,method,status,
    transaction_reference,proof_url,idempotency_key)
  values(v_invoice.id,v_user,v_invoice.amount_pence,v_invoice.currency,'manual','pending',
    trim(p_transaction_reference),nullif(trim(coalesce(p_proof_url,'')), ''),
    'manual:'||v_invoice.id::text||':'||encode(gen_random_bytes(12),'hex'))
  returning id into v_payment;

  update public.invoices set status='pending',updated_at=now() where id=v_invoice.id;
  return v_payment;
end;
$$;
revoke all on function public.submit_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.submit_manual_payment(uuid,text,text) to authenticated;

-- Replace broad overlapping policies with explicit admin and provider rules.
drop policy if exists "Admins manage subscription plans" on public.plans;
create policy "Admins insert subscription plans" on public.plans for insert to authenticated
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Admins update subscription plans" on public.plans for update to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin')
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Admins delete subscription plans" on public.plans for delete to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin');

drop policy if exists "Providers read their subscriptions" on public.subscriptions;
drop policy if exists "Providers create own pending subscriptions" on public.subscriptions;
drop policy if exists "Admins manage subscriptions" on public.subscriptions;
create policy "Providers and admins read subscriptions" on public.subscriptions for select to authenticated
using (provider_id=(select auth.uid()) or (select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Providers or admins create subscriptions" on public.subscriptions for insert to authenticated
with check (
  ( (provider_id=(select auth.uid()) and status='pending' and starts_at is null and ends_at is null
      and exists (select 1 from public.provider_listings l where l.id=listing_id and l.owner_id=(select auth.uid()))
      and exists (select 1 from public.plans p where p.id=plan_id and p.is_active))
    or (select auth.jwt())->'app_metadata'->>'role'='admin' )
);
create policy "Admins update subscriptions" on public.subscriptions for update to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin')
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');

drop policy if exists "Providers read own invoices" on public.invoices;
drop policy if exists "Providers create own invoices" on public.invoices;
drop policy if exists "Admins manage invoices" on public.invoices;
create policy "Providers and admins read invoices" on public.invoices for select to authenticated
using (provider_id=(select auth.uid()) or (select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Providers or admins create invoices" on public.invoices for insert to authenticated
with check (
  (provider_id=(select auth.uid())
    and status='unpaid'
    and exists (select 1 from public.provider_listings l where l.id=listing_id and l.owner_id=(select auth.uid()))
    and exists (select 1 from public.plans p where p.id=plan_id and p.is_active and p.price_pence=amount_pence and p.name=plan_name_snapshot)
    and exists (select 1 from public.subscriptions s where s.id=subscription_id and s.provider_id=(select auth.uid()) and s.listing_id=listing_id and s.plan_id=plan_id and s.status='pending'))
  or (select auth.jwt())->'app_metadata'->>'role'='admin'
);
create policy "Providers submit invoice for payment and admins update" on public.invoices for update to authenticated
using (provider_id=(select auth.uid()) and status='unpaid' or (select auth.jwt())->'app_metadata'->>'role'='admin')
with check (
  ((provider_id=(select auth.uid()) and status='pending') or (select auth.jwt())->'app_metadata'->>'role'='admin')
);

drop policy if exists "Providers read own payment instructions" on public.payment_methods;
drop policy if exists "Admins manage payment instructions" on public.payment_methods;
create policy "Providers and admins read payment instructions" on public.payment_methods for select to authenticated
using (manual_enabled or (select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Admins update payment instructions" on public.payment_methods for update to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin')
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');

drop policy if exists "Providers read own payments" on public.payments;
drop policy if exists "Providers submit manual payments for own invoices" on public.payments;
drop policy if exists "Admins manage payments" on public.payments;
create policy "Providers and admins read payments" on public.payments for select to authenticated
using (provider_id=(select auth.uid()) or (select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Providers or admins insert payments" on public.payments for insert to authenticated
with check (
  ((provider_id=(select auth.uid()) and method='manual' and status='pending'
    and gateway is null and gateway_payment_id is null and reviewed_by is null and reviewed_at is null
    and exists (select 1 from public.invoices i where i.id=invoice_id and i.provider_id=(select auth.uid())
      and i.status in ('unpaid','pending') and i.amount_pence=amount_pence and i.currency=currency))
   or (select auth.jwt())->'app_metadata'->>'role'='admin')
);
create policy "Admins update payments" on public.payments for update to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin')
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');

drop policy if exists "Providers read payment events for own payments" on public.payment_events;
create policy "Providers and admins read payment events" on public.payment_events for select to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin'
  or exists (select 1 from public.payments p where p.id=payment_id and p.provider_id=(select auth.uid())));
drop policy if exists "Admins append payment events" on public.payment_events;
create policy "Admins append payment events" on public.payment_events for insert to authenticated
with check ((select auth.jwt())->'app_metadata'->>'role'='admin' and actor_user_id=(select auth.uid()));

drop policy if exists "Admins read audit logs" on public.audit_logs;
create policy "Admins read audit logs" on public.audit_logs for select to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin');
drop policy if exists "Admins append audit logs" on public.audit_logs;
create policy "Admins append audit logs" on public.audit_logs for insert to authenticated
with check ((select auth.jwt())->'app_metadata'->>'role'='admin' and actor_user_id=(select auth.uid()));

-- Providers can change only the invoice status column, and only unpaid -> pending.
revoke update on public.invoices from authenticated;
grant update(status) on public.invoices to authenticated;
grant update on public.payments, public.subscriptions, public.payment_methods to authenticated;

-- Cover all billing foreign keys used in joins and deletes.
create index if not exists audit_logs_actor_idx on public.audit_logs(actor_user_id);
create index if not exists invoices_listing_idx on public.invoices(listing_id);
create index if not exists invoices_plan_idx on public.invoices(plan_id);
create index if not exists invoices_subscription_idx on public.invoices(subscription_id);
create index if not exists payment_events_actor_idx on public.payment_events(actor_user_id);
create index if not exists payment_methods_updated_by_idx on public.payment_methods(updated_by);
create index if not exists payments_reviewed_by_idx on public.payments(reviewed_by);
create index if not exists subscriptions_created_by_idx on public.subscriptions(created_by);
create index if not exists subscriptions_plan_idx on public.subscriptions(plan_id);
