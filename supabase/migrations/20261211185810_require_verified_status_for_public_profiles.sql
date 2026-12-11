drop policy if exists "Public owners and admins can view permitted listings" on public.provider_listings;
create policy "Public owners and admins can view permitted listings"
  on public.provider_listings for select to anon, authenticated
  using (
    (status='published' and is_verified=true and verification_status='verified')
    or (select auth.uid())=owner_id
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin'
  );
