-- Correct the invoker payment RPC to update only the column providers are permitted to change.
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
    raise exception 'A payment is already awaiting review';
  end if;
  insert into public.payments(invoice_id,provider_id,amount_pence,currency,method,status,
    transaction_reference,proof_url,idempotency_key)
  values(v_invoice.id,v_user,v_invoice.amount_pence,v_invoice.currency,'manual','pending',
    trim(p_transaction_reference),nullif(trim(coalesce(p_proof_url,'')), ''),
    'manual:'||v_invoice.id::text||':'||encode(gen_random_bytes(12),'hex'))
  returning id into v_payment;
  update public.invoices set status='pending' where id=v_invoice.id;
  return v_payment;
end;
$$;
revoke all on function public.submit_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.submit_manual_payment(uuid,text,text) to authenticated;

create or replace function public.admin_review_manual_payment(
  p_payment_id uuid,
  p_decision text,
  p_notes text
) returns void
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_payment public.payments%rowtype;
  v_invoice public.invoices%rowtype;
  v_subscription public.subscriptions%rowtype;
  v_duration integer;
begin
  if coalesce((select auth.jwt()->'app_metadata'->>'role'),'') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if p_decision not in ('approve','reject') or char_length(coalesce(p_notes,'')) < 10 then
    raise exception 'A valid decision and review notes are required';
  end if;
  select * into v_payment from public.payments where id=p_payment_id for update;
  if not found or v_payment.method <> 'manual' or v_payment.status <> 'pending' then
    raise exception 'This manual payment is not awaiting review';
  end if;
  select * into v_invoice from public.invoices where id=v_payment.invoice_id for update;
  if not found or v_invoice.provider_id <> v_payment.provider_id then
    raise exception 'The linked invoice could not be validated';
  end if;
  update public.payments set status=case when p_decision='approve' then 'successful' else 'failed' end,
    paid_at=case when p_decision='approve' then now() else null end,
    reviewed_by=(select auth.uid()),reviewed_at=now(),review_notes=p_notes,updated_at=now()
  where id=p_payment_id;
  update public.invoices set status=case when p_decision='approve' then 'paid' else 'unpaid' end
  where id=v_invoice.id;
  if p_decision='approve' then
    select * into v_subscription from public.subscriptions where id=v_invoice.subscription_id for update;
    if not found then raise exception 'The linked subscription could not be found'; end if;
    select duration_days into v_duration from public.plans where id=v_subscription.plan_id;
    update public.subscriptions set status='active',starts_at=now(),
      ends_at=now()+make_interval(days=>v_duration),updated_at=now()
    where id=v_subscription.id;
  end if;
  insert into public.payment_events(payment_id,event_type,source,actor_user_id,payload)
  values(p_payment_id,case when p_decision='approve' then 'manual_payment_approved' else 'manual_payment_rejected' end,
    'admin',(select auth.uid()),jsonb_build_object('invoice_id',v_invoice.id,'invoice_number',v_invoice.invoice_number,'notes',p_notes));
  insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details)
  values((select auth.uid()),'payment.'||p_decision,'payment',p_payment_id::text,
    jsonb_build_object('invoice_id',v_invoice.id,'amount_pence',v_payment.amount_pence,'currency',v_payment.currency,'notes',p_notes));
end;
$$;
revoke all on function public.admin_review_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.admin_review_manual_payment(uuid,text,text) to authenticated;

drop policy if exists "Anyone can read active subscription plans" on public.plans;
create policy "Anyone can read active subscription plans" on public.plans for select to anon,authenticated
using (is_active or (select (auth.jwt()->'app_metadata'->>'role'))='admin');
