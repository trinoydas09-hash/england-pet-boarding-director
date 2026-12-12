-- Complete administrator grants for the RLS-protected review transaction and aggregate metrics.
grant update on public.payments, public.invoices, public.subscriptions to authenticated;

create or replace function public.admin_billing_metrics()
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_result jsonb;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  select jsonb_build_object(
    'total_payments',count(*),
    'pending_payments',count(*) filter (where status='pending'),
    'successful_payments',count(*) filter (where status='successful'),
    'failed_payments',count(*) filter (where status='failed'),
    'refunded_payments',count(*) filter (where status='refunded'),
    'total_revenue_pence',coalesce(sum(amount_pence) filter (where status='successful'),0),
    'today_revenue_pence',coalesce(sum(amount_pence) filter (where status='successful' and paid_at >= date_trunc('day',now())),0),
    'month_revenue_pence',coalesce(sum(amount_pence) filter (where status='successful' and paid_at >= date_trunc('month',now())),0)
  ) into v_result from public.payments;
  return v_result;
end;
$$;
revoke all on function public.admin_billing_metrics() from public, anon;
grant execute on function public.admin_billing_metrics() to authenticated;
