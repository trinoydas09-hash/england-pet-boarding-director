create or replace function public.admin_manage_subscription(
  p_subscription_id uuid,
  p_action text,
  p_notes text,
  p_plan_id uuid default null
) returns void
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_subscription public.subscriptions%rowtype;
  v_plan public.plans%rowtype;
  v_old_plan uuid;
  v_duration integer;
begin
  if coalesce((select auth.jwt())->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if p_action not in ('activate','extend','cancel','change_plan')
    or char_length(coalesce(p_notes,'')) < 10 or char_length(p_notes) > 3000 then
    raise exception 'A valid subscription action and review notes are required';
  end if;
  select * into v_subscription from public.subscriptions where id=p_subscription_id for update;
  if not found then raise exception 'Subscription not found'; end if;
  v_old_plan := v_subscription.plan_id;
  if p_action in ('activate','extend','change_plan') then
    select * into v_plan from public.plans where id=coalesce(p_plan_id,v_subscription.plan_id) and is_active=true;
    if not found then raise exception 'An active plan must be selected'; end if;
    v_duration := v_plan.duration_days;
  end if;
  if p_action='activate' then
    if v_subscription.status not in ('pending','expired') then raise exception 'Only pending or expired subscriptions can be activated'; end if;
    update public.subscriptions set plan_id=v_plan.id,status='active',starts_at=now(),
      ends_at=now()+make_interval(days=>v_duration),cancelled_at=null,updated_at=now() where id=p_subscription_id;
  elsif p_action='extend' then
    if v_subscription.status<>'active' then raise exception 'Only active subscriptions can be extended'; end if;
    update public.subscriptions set ends_at=greatest(ends_at,now())+make_interval(days=>v_duration),updated_at=now() where id=p_subscription_id;
  elsif p_action='cancel' then
    if v_subscription.status not in ('pending','active') then raise exception 'Only pending or active subscriptions can be cancelled'; end if;
    update public.subscriptions set status='cancelled',cancelled_at=now(),updated_at=now() where id=p_subscription_id;
  elsif p_action='change_plan' then
    if v_subscription.status not in ('pending','active') then raise exception 'Only pending or active subscriptions can change plan'; end if;
    update public.subscriptions set plan_id=v_plan.id,
      ends_at=case when status='active' then now()+make_interval(days=>v_duration) else ends_at end,
      updated_at=now() where id=p_subscription_id;
  end if;
  insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details)
  values((select auth.uid()),'subscription.'||p_action,'subscription',p_subscription_id::text,
    jsonb_build_object('notes',p_notes,'previous_plan_id',v_old_plan,'new_plan_id',coalesce(p_plan_id,v_subscription.plan_id)));
end;
$$;
revoke all on function public.admin_manage_subscription(uuid,text,text,uuid) from public, anon;
grant execute on function public.admin_manage_subscription(uuid,text,text,uuid) to authenticated;
