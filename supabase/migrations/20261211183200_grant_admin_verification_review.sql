-- Allow authenticated admins to update verification audit fields and transfer a listing after an approved claim.
-- RLS restricts row access to trusted admins; the verification trigger blocks owners from changing review fields.
grant update (owner_id, verification_status, verification_reviewed_at, verification_reviewed_by, verification_notes, licence_checked_at)
  on public.provider_listings to authenticated;
