create policy "Admins can review all provider photos"
  on public.provider_listing_photos for select to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role')='admin');
