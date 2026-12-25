-- Keep JWT helper calls init-plan friendly in the newly changed RLS policies.
drop policy if exists "AAL2 admins can read PawStay contact messages" on public.contact_messages;
create policy "AAL2 admins can read PawStay contact messages"
on public.contact_messages for select to authenticated
using (
  ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  and (select auth.jwt()) ->> 'aal' = 'aal2'
);

drop policy if exists "AAL2 admins can update PawStay contact messages" on public.contact_messages;
create policy "AAL2 admins can update PawStay contact messages"
on public.contact_messages for update to authenticated
using (
  ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  and (select auth.jwt()) ->> 'aal' = 'aal2'
)
with check (
  ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  and (select auth.jwt()) ->> 'aal' = 'aal2'
);

drop policy if exists "Owners and admins can update permitted listings" on public.provider_listings;
create policy "Owners and admins can update permitted listings"
on public.provider_listings for update to authenticated
using (
  (
    (select auth.uid()) = owner_id
    and (
      (status = 'draft' and is_verified = false)
      or (status = 'published' and is_verified = true and verification_status = 'verified')
    )
  )
  or (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
    and (select auth.jwt()) ->> 'aal' = 'aal2'
  )
)
with check (
  (
    (select auth.uid()) = owner_id
    and status = 'draft'
    and is_verified = false
    and verification_status = 'pending'
    and verification_reviewed_at is null
    and verification_reviewed_by is null
    and verification_notes is null
    and licence_checked_at is null
  )
  or (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
    and (select auth.jwt()) ->> 'aal' = 'aal2'
  )
);
