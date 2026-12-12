-- Atomic provider checkout and manual-payment submission helpers.
create or replace function public.provider_create_invoice(p_listing_id uuid, p_plan_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_user uuid := auth.uid();
  v_listing public.provider_listings%rowtype;
  v_plan public.plans%rowtype;
  v_subscription uuid;
  v_invoice uuid;
  v_instructions jsonb;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  select * into v_listing from public.provider_listings
    where id=p_listing_id and owner_id=v_user for share;
  if not found then raise exception 'Business listing not found'; end if;
  select * into v_plan from public.plans where id=p_plan_id and is_active=true for share;
  if not found then raise exception 'Subscription plan is not available'; end if;
  if exists (select 1 from public.subscriptions s where s.listing_id=p_listing_id
    and s.status='active' and s.ends_at > now()) then
    raise exception 'This listing already has an active subscription';
  end if;
  select jsonb_build_object(
    'bank_name',bank_name,'account_name',account_name,'sort_code',sort_code,
    'account_number',account_number,'iban',iban,
    'payment_reference_instructions',payment_reference_instructions,
    'general_instructions',general_instructions
  ) into v_instructions from public.payment_methods where id=true and manual_enabled=true;
  if v_instructions is null then v_instructions := '{}'::jsonb; end if;

  insert into public.subscriptions(provider_id,listing_id,plan_id,status,created_by)
    values(v_user,p_listing_id,p_plan_id,'pending',v_user) returning id into v_subscription;
  insert into public.invoices(invoice_number,provider_id,listing_id,subscription_id,plan_id,
    plan_name_snapshot,amount_pence,currency,status,payment_instructions_snapshot)
    values('',v_user,p_listing_id,v_subscription,p_plan_id,v_plan.name,v_plan.price_pence,
      v_plan.currency,'unpaid',v_instructions)
    returning id into v_invoice;
  return v_invoice;
end;
$$;
revoke all on function public.provider_create_invoice(uuid,uuid) from public, anon;
grant execute on function public.provider_create_invoice(uuid,uuid) to authenticated;

create or replace function public.submit_manual_payment(
  p_invoice_id uuid,
  p_transaction_reference text,
  p_proof_url text default null
) returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user uuid := auth.uid();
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
  if not found or v_invoice.status not in ('unpaid') then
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
  insert into public.payment_events(payment_id,event_type,source,actor_user_id,payload)
  values(v_payment,'manual_payment_submitted','system',v_user,
    jsonb_build_object('invoice_id',v_invoice.id,'invoice_number',v_invoice.invoice_number));
  return v_payment;
end;
$$;
revoke all on function public.submit_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.submit_manual_payment(uuid,text,text) to authenticated;
