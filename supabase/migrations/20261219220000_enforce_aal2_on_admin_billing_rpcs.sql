-- Enforce AAL2 inside privileged billing RPCs as defense in depth.
create or replace function public.admin_billing_metrics()
returns jsonb language plpgsql set search_path to 'pg_catalog', 'public'
as $function$
declare v_result jsonb;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then raise exception 'Administrator access required'; end if;
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' then raise exception 'Multi-factor authentication required'; end if;
  select jsonb_build_object(
    'total_payments',count(*),'pending_payments',count(*) filter (where status='pending'),
    'successful_payments',count(*) filter (where status='successful'),'failed_payments',count(*) filter (where status='failed'),
    'refunded_payments',count(*) filter (where status='refunded'),
    'total_revenue_pence',coalesce(sum(amount_pence) filter (where status='successful'),0),
    'today_revenue_pence',coalesce(sum(amount_pence) filter (where status='successful' and paid_at >= date_trunc('day',now())),0),
    'month_revenue_pence',coalesce(sum(amount_pence) filter (where status='successful' and paid_at >= date_trunc('month',now())),0)
  ) into v_result from public.payments;
  return v_result;
end;
$function$;

create or replace function public.admin_manage_subscription(p_subscription_id uuid,p_action text,p_notes text,p_plan_id uuid default null)
returns void language plpgsql set search_path to 'pg_catalog', 'public'
as $function$
declare v_subscription public.subscriptions%rowtype; v_plan public.plans%rowtype; v_old_plan uuid; v_duration integer;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then raise exception 'Administrator access required'; end if;
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' then raise exception 'Multi-factor authentication required'; end if;
  if p_action not in ('activate','extend','cancel','change_plan') or char_length(coalesce(p_notes,'')) < 10 or char_length(p_notes) > 3000 then raise exception 'A valid subscription action and review notes are required'; end if;
  select * into v_subscription from public.subscriptions where id=p_subscription_id for update;
  if not found then raise exception 'Subscription not found'; end if;
  v_old_plan:=v_subscription.plan_id;
  if p_action in ('activate','extend','change_plan') then
    select * into v_plan from public.plans where id=coalesce(p_plan_id,v_subscription.plan_id) and is_active=true;
    if not found then raise exception 'An active plan must be selected'; end if;
    v_duration:=v_plan.duration_days;
  end if;
  if p_action='activate' then
    if v_subscription.status not in ('pending','expired') then raise exception 'Only pending or expired subscriptions can be activated'; end if;
    update public.subscriptions set plan_id=v_plan.id,status='active',starts_at=now(),ends_at=now()+make_interval(days=>v_duration),cancelled_at=null,updated_at=now() where id=p_subscription_id;
  elsif p_action='extend' then
    if v_subscription.status<>'active' then raise exception 'Only active subscriptions can be extended'; end if;
    update public.subscriptions set ends_at=greatest(ends_at,now())+make_interval(days=>v_duration),updated_at=now() where id=p_subscription_id;
  elsif p_action='cancel' then
    if v_subscription.status not in ('pending','active') then raise exception 'Only pending or active subscriptions can be cancelled'; end if;
    update public.subscriptions set status='cancelled',cancelled_at=now(),updated_at=now() where id=p_subscription_id;
  elsif p_action='change_plan' then
    if v_subscription.status not in ('pending','active') then raise exception 'Only pending or active subscriptions can change plan'; end if;
    update public.subscriptions set plan_id=v_plan.id,ends_at=case when status='active' then now()+make_interval(days=>v_duration) else ends_at end,updated_at=now() where id=p_subscription_id;
  end if;
  insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details)
  values((select auth.uid()),'subscription.'||p_action,'subscription',p_subscription_id::text,jsonb_build_object('notes',p_notes,'previous_plan_id',v_old_plan,'new_plan_id',coalesce(p_plan_id,v_subscription.plan_id)));
end;
$function$;

create or replace function public.admin_review_manual_payment(p_payment_id uuid,p_decision text,p_notes text)
returns void language plpgsql set search_path to 'pg_catalog', 'public'
as $function$
declare v_payment public.payments%rowtype; v_invoice public.invoices%rowtype; v_subscription public.subscriptions%rowtype; v_duration integer;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then raise exception 'Administrator access required'; end if;
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' then raise exception 'Multi-factor authentication required'; end if;
  if p_decision not in ('approve','reject') or char_length(coalesce(p_notes,'')) < 10 then raise exception 'A valid decision and review notes are required'; end if;
  select * into v_payment from public.payments where id=p_payment_id for update;
  if not found or v_payment.method<>'manual' or v_payment.status<>'pending' then raise exception 'This manual payment is not awaiting review'; end if;
  select * into v_invoice from public.invoices where id=v_payment.invoice_id for update;
  if not found or v_invoice.provider_id<>v_payment.provider_id then raise exception 'The linked invoice could not be validated'; end if;
  update public.payments set status=case when p_decision='approve' then 'successful' else 'failed' end,paid_at=case when p_decision='approve' then now() else null end,reviewed_by=(select auth.uid()),reviewed_at=now(),review_notes=p_notes,updated_at=now() where id=p_payment_id;
  update public.invoices set status=case when p_decision='approve' then 'paid' else 'unpaid' end where id=v_invoice.id;
  if p_decision='approve' then
    select * into v_subscription from public.subscriptions where id=v_invoice.subscription_id for update;
    if not found then raise exception 'The linked subscription could not be found'; end if;
    select duration_days into v_duration from public.plans where id=v_subscription.plan_id;
    update public.subscriptions set status='active',starts_at=now(),ends_at=now()+make_interval(days=>v_duration),updated_at=now() where id=v_subscription.id;
  end if;
  insert into public.payment_events(payment_id,event_type,source,actor_user_id,payload)
  values(p_payment_id,case when p_decision='approve' then 'manual_payment_approved' else 'manual_payment_rejected' end,'admin',(select auth.uid()),jsonb_build_object('invoice_id',v_invoice.id,'invoice_number',v_invoice.invoice_number,'notes',p_notes));
  insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details)
  values((select auth.uid()),'payment.'||p_decision,'payment',p_payment_id::text,jsonb_build_object('invoice_id',v_invoice.id,'amount_pence',v_payment.amount_pence,'currency',v_payment.currency,'notes',p_notes));
end;
$function$;
