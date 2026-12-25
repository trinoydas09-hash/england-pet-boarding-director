-- Keep the SECURITY DEFINER rate-limit implementation outside the exposed public API schema.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create or replace function private.consume_provider_enquiry_rate_limit(
  p_listing_id uuid,
  p_email_hash text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count smallint;
begin
  if p_listing_id is null or p_email_hash is null or p_email_hash !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  if not exists (
    select 1 from public.provider_listings p
    where p.id = p_listing_id
      and p.status = 'published'
      and p.is_verified = true
      and p.verification_status = 'verified'
  ) then
    return false;
  end if;

  delete from public.provider_enquiry_rate_limits
  where window_started_at < now() - interval '2 days';

  insert into public.provider_enquiry_rate_limits (listing_id, email_hash, window_started_at, request_count)
  values (p_listing_id, p_email_hash, now(), 1)
  on conflict (listing_id, email_hash) do update
  set window_started_at = case
        when public.provider_enquiry_rate_limits.window_started_at < now() - interval '15 minutes'
        then now()
        else public.provider_enquiry_rate_limits.window_started_at
      end,
      request_count = case
        when public.provider_enquiry_rate_limits.window_started_at < now() - interval '15 minutes'
        then 1
        else public.provider_enquiry_rate_limits.request_count + 1
      end
  returning request_count into v_count;

  return v_count <= 3;
end;
$$;

revoke all on function private.consume_provider_enquiry_rate_limit(uuid, text) from public;
grant execute on function private.consume_provider_enquiry_rate_limit(uuid, text) to anon, authenticated;

create or replace function public.consume_provider_enquiry_rate_limit(
  p_listing_id uuid,
  p_email_hash text
)
returns boolean
language sql
security invoker
set search_path = public, private, pg_temp
as $$
  select private.consume_provider_enquiry_rate_limit(p_listing_id, p_email_hash);
$$;

revoke all on function public.consume_provider_enquiry_rate_limit(uuid, text) from public;
grant execute on function public.consume_provider_enquiry_rate_limit(uuid, text) to anon, authenticated;
