drop policy if exists "Admins can delete photos from any listing" on public.provider_listing_photos;
drop policy if exists "Owners can delete photos on own draft listings" on public.provider_listing_photos;
drop policy if exists "Admins can add photos to any listing" on public.provider_listing_photos;
drop policy if exists "Owners can add photos to own draft listings" on public.provider_listing_photos;

create policy "Admins and owners can delete permitted provider photos"
on public.provider_listing_photos
for delete
to authenticated
using (
  (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  or exists (
    select 1
    from public.provider_listings p
    where p.id = provider_listing_photos.listing_id
      and p.owner_id = (select auth.uid())
      and p.status = 'draft'
      and p.is_verified = false
  )
);

create policy "Admins and owners can add permitted provider photos"
on public.provider_listing_photos
for insert
to authenticated
with check (
  (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  or exists (
    select 1
    from public.provider_listings p
    where p.id = provider_listing_photos.listing_id
      and p.owner_id = (select auth.uid())
      and p.status = 'draft'
      and p.is_verified = false
  )
);
