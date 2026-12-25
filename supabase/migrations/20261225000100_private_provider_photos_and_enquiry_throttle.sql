-- Keep provider draft photos private and add atomic per-email enquiry throttling.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('provider-photos-drafts', 'provider-photos-drafts', false, 5242880,
        array['image/jpeg','image/png','image/webp']::text[])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Owners can upload their PawStay draft photos" on storage.objects;
create policy "Owners can upload their PawStay draft photos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'provider-photos-drafts'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and storage.extension(name) in ('jpg','jpeg','png','webp')
);

drop policy if exists "Owners admins and published listings can read PawStay draft photos" on storage.objects;
create policy "Owners admins and published listings can read PawStay draft photos"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'provider-photos-drafts'
  and (
    ((select auth.uid()) is not null and (storage.foldername(name))[1] = (select auth.uid()::text))
    or (
      (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
      and (select auth.jwt() ->> 'aal') = 'aal2'
    )
    or exists (
      select 1
      from public.provider_listings p
      where p.status = 'published'
        and p.is_verified = true
        and p.verification_status = 'verified'
        and p.photo_url is not null
        and right(p.photo_url, length(name)) = name
    )
    or exists (
      select 1
      from public.provider_listing_photos ph
      join public.provider_listings p on p.id = ph.listing_id
      where p.status = 'published'
        and p.is_verified = true
        and p.verification_status = 'verified'
        and right(ph.photo_url, length(name)) = name
    )
  )
);

drop policy if exists "Owners and admins can delete PawStay draft photos" on storage.objects;
create policy "Owners and admins can delete PawStay draft photos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'provider-photos-drafts'
  and (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    or (
      (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
      and (select auth.jwt() ->> 'aal') = 'aal2'
    )
  )
);

create table if not exists public.provider_enquiry_rate_limits (
  listing_id uuid not null references public.provider_listings(id) on delete cascade,
  email_hash text not null check (email_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null default now(),
  request_count smallint not null default 1 check (request_count between 1 and 1000),
  primary key (listing_id, email_hash)
);

alter table public.provider_enquiry_rate_limits enable row level security;
revoke all on public.provider_enquiry_rate_limits from anon, authenticated;

create or replace function public.consume_provider_enquiry_rate_limit(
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
  if p_listing_id is null or p_email_hash !~ '^[a-f0-9]{64}$' then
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

revoke all on function public.consume_provider_enquiry_rate_limit(uuid, text) from public;
grant execute on function public.consume_provider_enquiry_rate_limit(uuid, text) to anon, authenticated;
