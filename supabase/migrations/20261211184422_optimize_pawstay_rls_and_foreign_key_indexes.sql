-- Consolidate SELECT policies and cache auth claims per statement for scale.
drop policy if exists "Public can view photos for verified published listings" on public.provider_listing_photos;
drop policy if exists "Owners can view own listing photos" on public.provider_listing_photos;
drop policy if exists "Admins can review all provider photos" on public.provider_listing_photos;
create policy "Owners admins and public can read permitted provider photos"
  on public.provider_listing_photos for select to anon, authenticated
  using (
    (select (auth.jwt() -> 'app_metadata' ->> 'role')) = 'admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid()))
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.status='published' and p.is_verified=true and p.verification_status='verified')
  );

drop policy if exists "Claimants and admins can read claim requests" on public.provider_claim_requests;
create policy "Claimants and admins can read claim requests"
  on public.provider_claim_requests for select to authenticated
  using ((select auth.uid())=claimant_user_id or (select (auth.jwt() -> 'app_metadata' ->> 'role'))='admin');
drop policy if exists "Admins can review claim requests" on public.provider_claim_requests;
create policy "Admins can review claim requests"
  on public.provider_claim_requests for update to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role'))='admin')
  with check ((select (auth.jwt() -> 'app_metadata' ->> 'role'))='admin');

drop policy if exists "Owners and admins can read verification history" on public.provider_verification_events;
create policy "Owners and admins can read verification history"
  on public.provider_verification_events for select to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role'))='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));
drop policy if exists "Only admins can create verification history" on public.provider_verification_events;
create policy "Only admins can create verification history"
  on public.provider_verification_events for insert to authenticated
  with check ((select (auth.jwt() -> 'app_metadata' ->> 'role'))='admin' and actor_user_id=(select auth.uid()));

drop policy if exists "Listing owners and admins can read enquiries" on public.provider_enquiries;
create policy "Listing owners and admins can read enquiries"
  on public.provider_enquiries for select to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role'))='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));
drop policy if exists "Listing owners and admins can update enquiries" on public.provider_enquiries;
create policy "Listing owners and admins can update enquiries"
  on public.provider_enquiries for update to authenticated
  using ((select (auth.jwt() -> 'app_metadata' ->> 'role'))='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())))
  with check ((select (auth.jwt() -> 'app_metadata' ->> 'role'))='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));

create index if not exists provider_claim_requests_reviewed_by_idx
  on public.provider_claim_requests (reviewed_by) where reviewed_by is not null;
create index if not exists provider_listings_verification_reviewed_by_idx
  on public.provider_listings (verification_reviewed_by) where verification_reviewed_by is not null;
create index if not exists provider_verification_events_actor_user_id_idx
  on public.provider_verification_events (actor_user_id) where actor_user_id is not null;
