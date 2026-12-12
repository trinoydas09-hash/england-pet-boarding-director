create or replace function public.provider_create_invoice(p_listing_id uuid, p_plan_id uuid)
returns uuid language plpgsql security invoker set search_path = pg_catalog, public as $$
declare
  v_user uuid := (select auth.uid());
  v_listing public.provider_listings%rowtype;
  v_plan public.plans%rowtype;
  v_subscription uuid;
  v_invoice uuid;
  v_instructions jsonb;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  select * into v_listing from public.provider_listings where id=p_listing_id and owner_id=v_user for share;
  if not found then raise exception 'Business listing not found'; end if;
  select * into v_plan from public.plans where id=p_plan_id and is_active=true for share;
  if not found then raise exception 'Subscription plan is not available'; end if;
  if exists (select 1 from public.subscriptions s where s.listing_id=p_listing_id and s.status='active' and s.ends_at>now()) then
    raise exception 'This listing already has an active subscription';
  end if;
  select jsonb_build_object('bank_name',bank_name,'account_name',account_name,'sort_code',sort_code,
    'account_number',account_number,'iban',iban,'payment_reference_instructions',payment_reference_instructions,
    'general_instructions',general_instructions)
  into v_instructions from public.payment_methods where id=true and manual_enabled=true;
  if v_instructions is null or coalesce(v_instructions->>'bank_name','')=''
    or coalesce(v_instructions->>'account_name','')=''
    or not ((coalesce(v_instructions->>'sort_code','')<>'' and coalesce(v_instructions->>'account_number','')<>'')
      or coalesce(v_instructions->>'iban','')<>'') then
    raise exception 'PawStay manual bank transfer instructions are not fully configured';
  end if;
  insert into public.subscriptions(provider_id,listing_id,plan_id,status,created_by)
    values(v_user,p_listing_id,p_plan_id,'pending',v_user) returning id into v_subscription;
  insert into public.invoices(invoice_number,provider_id,listing_id,subscription_id,plan_id,plan_name_snapshot,
    amount_pence,currency,status,payment_instructions_snapshot)
    values('',v_user,p_listing_id,v_subscription,p_plan_id,v_plan.name,v_plan.price_pence,v_plan.currency,'unpaid',v_instructions)
    returning id into v_invoice;
  return v_invoice;
end;
$$;
revoke all on function public.provider_create_invoice(uuid,uuid) from public, anon;
grant execute on function public.provider_create_invoice(uuid,uuid) to authenticated;
