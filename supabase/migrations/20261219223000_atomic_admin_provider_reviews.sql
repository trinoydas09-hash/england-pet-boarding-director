-- Keep provider verification and ownership-claim decisions atomic.
-- Both functions enforce administrator role and AAL2 at the database boundary.

create or replace function public.admin_review_provider_listing(
  p_listing_id uuid,
  p_decision text,
  p_notes text
)
returns void
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  v_listing public.provider_listings%rowtype;
  v_next_verification text;
  v_next_listing_status public.listing_status;
  v_licence_required boolean;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' then
    raise exception 'Multi-factor authentication required';
  end if;
  if p_decision not in ('verify','reject','needs_review','suspend')
    or char_length(coalesce(p_notes,'')) < 10
    or char_length(p_notes) > 3000 then
    raise exception 'A valid decision and review notes are required';
  end if;

  select * into v_listing
  from public.provider_listings
  where id=p_listing_id
  for update;
  if not found then raise exception 'Business listing not found'; end if;

  v_licence_required := coalesce(v_listing.services,'{}'::text[]) && array[
    'Kennels','Home boarding','Cattery','Pet hotel','Dog boarding','Cat boarding'
  ]::text[];

  if p_decision='verify' and v_licence_required
    and (nullif(trim(v_listing.licence_number),'') is null
      or nullif(trim(v_listing.licensing_council),'') is null
      or nullif(trim(v_listing.licence_evidence_url),'') is null) then
    raise exception 'Licence evidence is required before verification';
  end if;

  v_next_verification := case
    when p_decision='verify' then 'verified'
    when p_decision='reject' then 'rejected'
    else 'needs_review'
  end;
  v_next_listing_status := case
    when p_decision='verify' then 'published'::public.listing_status
    when p_decision in ('reject','suspend') then 'suspended'::public.listing_status
    else 'draft'::public.listing_status
  end;

  update public.provider_listings
  set status=v_next_listing_status,
      is_verified=(p_decision='verify'),
      verification_status=v_next_verification,
      verification_reviewed_at=now(),
      verification_reviewed_by=auth.uid(),
      verification_notes=p_notes,
      licence_checked_at=case when p_decision='verify' and v_licence_required then now() else null end,
      updated_at=now()
  where id=p_listing_id;

  insert into public.provider_verification_events(
    listing_id,actor_user_id,previous_status,new_status,evidence_reference,notes
  ) values (
    p_listing_id,auth.uid(),v_listing.verification_status,v_next_verification,
    v_listing.licence_evidence_url,p_notes
  );

  insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details)
  values(
    auth.uid(),'business.review.'||p_decision,'provider_listing',p_listing_id::text,
    jsonb_build_object('previous_status',v_listing.verification_status,
      'new_status',v_next_verification,'listing_status',v_next_listing_status,'notes',p_notes)
  );
end;
$function$;

create or replace function public.admin_review_provider_claim(
  p_claim_id uuid,
  p_decision text,
  p_notes text
)
returns void
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  v_claim public.provider_claim_requests%rowtype;
  v_listing_id uuid;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' then
    raise exception 'Multi-factor authentication required';
  end if;
  if p_decision not in ('approved','rejected','needs_review')
    or char_length(coalesce(p_notes,'')) < 5
    or char_length(p_notes) > 3000 then
    raise exception 'A valid claim decision and review notes are required';
  end if;

  select * into v_claim
  from public.provider_claim_requests
  where id=p_claim_id
  for update;
  if not found or v_claim.status <> 'pending' then
    raise exception 'Claim request is not awaiting review';
  end if;

  if p_decision='approved' then
    update public.provider_listings
    set owner_id=v_claim.claimant_user_id,updated_at=now()
    where id=v_claim.listing_id
    returning id into v_listing_id;
    if v_listing_id is null then raise exception 'Business listing not found'; end if;
  end if;

  update public.provider_claim_requests
  set status=p_decision,reviewed_by=auth.uid(),reviewed_at=now(),review_notes=p_notes
  where id=p_claim_id;

  insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details)
  values(
    auth.uid(),'provider_claim.'||p_decision,'provider_claim_request',p_claim_id::text,
    jsonb_build_object('listing_id',v_claim.listing_id,'claimant_user_id',v_claim.claimant_user_id,'notes',p_notes)
  );
end;
$function$;

revoke all on function public.admin_review_provider_listing(uuid,text,text) from public;
grant execute on function public.admin_review_provider_listing(uuid,text,text) to authenticated;
revoke all on function public.admin_review_provider_claim(uuid,text,text) from public;
grant execute on function public.admin_review_provider_claim(uuid,text,text) to authenticated;
