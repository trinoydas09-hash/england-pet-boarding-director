-- Allow trusted administrators to maintain gallery photos during business moderation.
drop policy if exists "Admins can add photos to any listing" on public.provider_listing_photos;
create policy "Admins can add photos to any listing"
on public.provider_listing_photos for insert to authenticated
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');

drop policy if exists "Admins can delete photos from any listing" on public.provider_listing_photos;
create policy "Admins can delete photos from any listing"
on public.provider_listing_photos for delete to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin');

grant insert, delete on public.provider_listing_photos to authenticated;
