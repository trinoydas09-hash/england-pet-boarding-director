-- PawStay database schema for the dedicated England Supabase project.
-- This is the desired fresh-install schema; existing projects use recorded migrations.

create extension if not exists pgcrypto;

create type public.listing_status as enum ('draft', 'published', 'suspended');

create table public.provider_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  business_name text not null check (char_length(business_name) between 2 and 120),
  description text not null default '' check (char_length(description) <= 5000),
  town text not null check (char_length(town) between 1 and 100),
  county text not null check (char_length(county) between 1 and 100),
  postcode_area text not null default '' check (char_length(postcode_area) <= 8),
  public_address text,
  website_url text,
  contact_email text,
  pet_types text[] not null default '{}',
  services text[] not null default '{}',
  amenities text[] not null default '{}',
  price_from numeric(8,2) check (price_from is null or price_from >= 0),
  currency text not null default 'GBP' check (currency = 'GBP'),
  status public.listing_status not null default 'draft',
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint provider_pet_types_allowed check (pet_types <@ array['Dogs','Cats','Other pets']::text[]),
  constraint provider_services_allowed check (services <@ array['Kennels','Home boarding','Cattery','Small pet boarding']::text[])
);

create index provider_listings_public_search_idx
  on public.provider_listings (town, county, status, is_verified);
create index provider_listings_owner_idx
  on public.provider_listings (owner_id);
create index provider_listings_pet_types_idx
  on public.provider_listings using gin (pet_types);
create index provider_listings_services_idx
  on public.provider_listings using gin (services);

alter table public.provider_listings enable row level security;

create policy "Public owners and admins can view permitted listings"
  on public.provider_listings
  for select
  to anon, authenticated
  using (
    (status = 'published' and is_verified = true)
    or ((select auth.uid()) = owner_id)
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

create policy "Owners can create their own draft listings"
  on public.provider_listings
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners and admins can update permitted listings"
  on public.provider_listings
  for update
  to authenticated
  using (
    (((select auth.uid()) = owner_id) and status = 'draft' and is_verified = false)
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  )
  with check (
    (((select auth.uid()) = owner_id) and status = 'draft' and is_verified = false)
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

create policy "Owners can delete their own draft listings"
  on public.provider_listings
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id and status = 'draft');

grant select on public.provider_listings to anon, authenticated;
grant insert (owner_id, slug, business_name, description, town, county, postcode_area,
  public_address, website_url, contact_email, pet_types, services, amenities, price_from, currency)
  on public.provider_listings to authenticated;
grant update (slug, business_name, description, town, county, postcode_area,
  public_address, website_url, contact_email, pet_types, services, amenities, price_from, currency,
  status, is_verified)
  on public.provider_listings to authenticated;
grant delete on public.provider_listings to authenticated;


-- Core profile, claim, enquiry and verification additions for fresh installs.
-- PawStay core profiles, claims and auditable verification foundation.
-- Additive only: preserves all existing provider listing rows and policies.

alter table public.provider_listings
  add column if not exists phone text,
  add column if not exists full_postcode text,
  add column if not exists licence_number text,
  add column if not exists licensing_council text,
  add column if not exists licence_evidence_url text,
  add column if not exists licence_checked_at timestamptz,
  add column if not exists verification_status text not null default 'pending',
  add column if not exists verification_reviewed_at timestamptz,
  add column if not exists verification_reviewed_by uuid references auth.users(id),
  add column if not exists verification_notes text,
  add column if not exists social_links jsonb not null default '{}'::jsonb;

alter table public.provider_listings
  add constraint provider_listings_verification_status_check
  check (verification_status in ('pending','verified','rejected','needs_review')),
  add constraint provider_listings_social_links_object_check
  check (jsonb_typeof(social_links) = 'object'),
  add constraint provider_listings_licence_evidence_url_check
  check (licence_evidence_url is null or licence_evidence_url ~* '^https?://');

update public.provider_listings
set verification_status = case when is_verified then 'verified' else 'pending' end;

create index if not exists provider_listings_verification_status_idx
  on public.provider_listings (verification_status, status, town, county);
create index if not exists provider_listings_price_idx
  on public.provider_listings (price_from) where status='published' and is_verified=true;

-- Owners may edit profile fields only while a listing is an unverified draft.
-- Verification decisions and audit metadata are admin-only, enforced by trigger.
create or replace function public.guard_provider_verification_fields()
returns trigger
language plpgsql
as $$
begin
  if coalesce((auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' then
    if new.verification_status is distinct from old.verification_status
      or new.verification_reviewed_at is distinct from old.verification_reviewed_at
      or new.verification_reviewed_by is distinct from old.verification_reviewed_by
      or new.verification_notes is distinct from old.verification_notes
      or new.licence_checked_at is distinct from old.licence_checked_at
      or new.is_verified is distinct from old.is_verified
      or new.status is distinct from old.status then
      raise exception 'Only PawStay administrators can change verification or publication status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists provider_verification_fields_guard on public.provider_listings;
create trigger provider_verification_fields_guard
before update on public.provider_listings
for each row execute function public.guard_provider_verification_fields();

create table if not exists public.provider_listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.provider_listings(id) on delete cascade,
  photo_url text not null check (photo_url ~* '^https?://'),
  alt_text text not null default '' check (char_length(alt_text) <= 180),
  sort_order integer not null default 0 check (sort_order between 0 and 100),
  created_at timestamptz not null default now()
);
create index if not exists provider_listing_photos_listing_idx
  on public.provider_listing_photos (listing_id, sort_order, created_at);
alter table public.provider_listing_photos enable row level security;
create policy "Public can view photos for verified published listings"
  on public.provider_listing_photos for select to anon, authenticated
  using (exists (
    select 1 from public.provider_listings p where p.id=listing_id
      and p.status='published' and p.is_verified=true and p.verification_status='verified'
  ));
create policy "Owners can view own listing photos"
  on public.provider_listing_photos for select to authenticated
  using (exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));
create policy "Owners can add photos to own draft listings"
  on public.provider_listing_photos for insert to authenticated
  with check (exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid()) and p.status='draft' and p.is_verified=false));
create policy "Owners can update photos on own draft listings"
  on public.provider_listing_photos for update to authenticated
  using (exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid()) and p.status='draft' and p.is_verified=false))
  with check (exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid()) and p.status='draft' and p.is_verified=false));
create policy "Owners can delete photos on own draft listings"
  on public.provider_listing_photos for delete to authenticated
  using (exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid()) and p.status='draft' and p.is_verified=false));
grant select on public.provider_listing_photos to anon, authenticated;
grant insert, update, delete on public.provider_listing_photos to authenticated;

create table if not exists public.provider_claim_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.provider_listings(id) on delete cascade,
  claimant_user_id uuid not null references auth.users(id) on delete cascade,
  claimant_name text not null check (char_length(claimant_name) between 2 and 120),
  claimant_email text not null check (char_length(claimant_email) between 3 and 254),
  claimant_role text not null default 'owner' check (claimant_role in ('owner','manager','authorised representative')),
  message text not null default '' check (char_length(message) <= 3000),
  evidence_url text check (evidence_url is null or evidence_url ~* '^https?://'),
  status text not null default 'pending' check (status in ('pending','needs_review','approved','rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_notes text,
  created_at timestamptz not null default now()
);
create index if not exists provider_claim_requests_listing_idx on public.provider_claim_requests (listing_id, status, created_at desc);
create index if not exists provider_claim_requests_claimant_idx on public.provider_claim_requests (claimant_user_id, created_at desc);
alter table public.provider_claim_requests enable row level security;
create policy "Claimants can create claim requests"
  on public.provider_claim_requests for insert to authenticated
  with check ((select auth.uid())=claimant_user_id);
create policy "Claimants and admins can read claim requests"
  on public.provider_claim_requests for select to authenticated
  using ((select auth.uid())=claimant_user_id or (select auth.jwt()->'app_metadata'->>'role')='admin');
create policy "Admins can review claim requests"
  on public.provider_claim_requests for update to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role')='admin')
  with check ((select auth.jwt()->'app_metadata'->>'role')='admin');
grant select, insert, update on public.provider_claim_requests to authenticated;

create table if not exists public.provider_verification_events (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.provider_listings(id) on delete cascade,
  actor_user_id uuid references auth.users(id),
  previous_status text,
  new_status text not null check (new_status in ('pending','verified','rejected','needs_review')),
  evidence_reference text,
  notes text not null default '' check (char_length(notes) <= 3000),
  created_at timestamptz not null default now()
);
create index if not exists provider_verification_events_listing_idx
  on public.provider_verification_events (listing_id, created_at desc);
alter table public.provider_verification_events enable row level security;
create policy "Owners and admins can read verification history"
  on public.provider_verification_events for select to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));
create policy "Only admins can create verification history"
  on public.provider_verification_events for insert to authenticated
  with check ((select auth.jwt()->'app_metadata'->>'role')='admin' and actor_user_id=(select auth.uid()));
grant select, insert on public.provider_verification_events to authenticated;

create table if not exists public.provider_enquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.provider_listings(id) on delete cascade,
  sender_name text not null check (char_length(sender_name) between 2 and 120),
  sender_email text not null check (char_length(sender_email) between 3 and 254),
  sender_phone text,
  message text not null check (char_length(message) between 10 and 3000),
  status text not null default 'new' check (status in ('new','read','replied','archived')),
  created_at timestamptz not null default now()
);
create index if not exists provider_enquiries_listing_idx on public.provider_enquiries (listing_id, status, created_at desc);
alter table public.provider_enquiries enable row level security;
create policy "Visitors can send enquiries to verified published providers"
  on public.provider_enquiries for insert to anon, authenticated
  with check (exists (select 1 from public.provider_listings p where p.id=listing_id and p.status='published' and p.is_verified=true and p.verification_status='verified'));
create policy "Listing owners and admins can read enquiries"
  on public.provider_enquiries for select to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));
create policy "Listing owners and admins can update enquiries"
  on public.provider_enquiries for update to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())))
  with check ((select auth.jwt()->'app_metadata'->>'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));
grant insert on public.provider_enquiries to anon, authenticated;
grant select, update on public.provider_enquiries to authenticated;

grant insert (phone, full_postcode, licence_number, licensing_council, licence_evidence_url, social_links)
  on public.provider_listings to authenticated;
grant update (phone, full_postcode, licence_number, licensing_council, licence_evidence_url, social_links)
  on public.provider_listings to authenticated;

-- Allow authenticated admins to update verification audit fields and transfer a listing after an approved claim.
-- RLS restricts row access to trusted admins; the verification trigger blocks owners from changing review fields.
grant update (owner_id, verification_status, verification_reviewed_at, verification_reviewed_by, verification_notes, licence_checked_at)
  on public.provider_listings to authenticated;

alter table public.provider_listings
  drop constraint if exists provider_services_allowed,
  add constraint provider_services_allowed check (
    services <@ array['Kennels','Home boarding','Cattery','Small pet boarding','Pet hotel','Dog boarding','Cat boarding']::text[]
  );

-- Pin the trigger function search_path to prevent schema-shadowing attacks.
alter function public.guard_provider_verification_fields() set search_path = pg_catalog, public;

create policy "Admins can review all provider photos"
  on public.provider_listing_photos for select to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role')='admin');

-- Evaluate the JWT once per statement as recommended by Supabase RLS guidance.
drop policy if exists "Owners admins and public can read permitted provider photos" on public.provider_listing_photos;
create policy "Owners admins and public can read permitted provider photos"
  on public.provider_listing_photos for select to anon, authenticated
  using (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid()))
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.status='published' and p.is_verified=true and p.verification_status='verified')
  );
drop policy if exists "Claimants and admins can read claim requests" on public.provider_claim_requests;
create policy "Claimants and admins can read claim requests" on public.provider_claim_requests for select to authenticated
  using ((select auth.uid())=claimant_user_id or ((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin');
drop policy if exists "Admins can review claim requests" on public.provider_claim_requests;
create policy "Admins can review claim requests" on public.provider_claim_requests for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin');
drop policy if exists "Owners and admins can read verification history" on public.provider_verification_events;
create policy "Owners and admins can read verification history" on public.provider_verification_events for select to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));
drop policy if exists "Only admins can create verification history" on public.provider_verification_events;
create policy "Only admins can create verification history" on public.provider_verification_events for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin' and actor_user_id=(select auth.uid()));
drop policy if exists "Listing owners and admins can read enquiries" on public.provider_enquiries;
create policy "Listing owners and admins can read enquiries" on public.provider_enquiries for select to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));
drop policy if exists "Listing owners and admins can update enquiries" on public.provider_enquiries;
create policy "Listing owners and admins can update enquiries" on public.provider_enquiries for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())))
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));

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

-- Evaluate the JWT once per statement as recommended by Supabase RLS guidance.
drop policy if exists "Owners admins and public can read permitted provider photos" on public.provider_listing_photos;
create policy "Owners admins and public can read permitted provider photos"
  on public.provider_listing_photos for select to anon, authenticated
  using (
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid()))
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.status='published' and p.is_verified=true and p.verification_status='verified')
  );
drop policy if exists "Claimants and admins can read claim requests" on public.provider_claim_requests;
create policy "Claimants and admins can read claim requests" on public.provider_claim_requests for select to authenticated
  using ((select auth.uid())=claimant_user_id or ((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin');
drop policy if exists "Admins can review claim requests" on public.provider_claim_requests;
create policy "Admins can review claim requests" on public.provider_claim_requests for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin');
drop policy if exists "Owners and admins can read verification history" on public.provider_verification_events;
create policy "Owners and admins can read verification history" on public.provider_verification_events for select to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));
drop policy if exists "Only admins can create verification history" on public.provider_verification_events;
create policy "Only admins can create verification history" on public.provider_verification_events for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin' and actor_user_id=(select auth.uid()));
drop policy if exists "Listing owners and admins can read enquiries" on public.provider_enquiries;
create policy "Listing owners and admins can read enquiries" on public.provider_enquiries for select to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));
drop policy if exists "Listing owners and admins can update enquiries" on public.provider_enquiries;
create policy "Listing owners and admins can update enquiries" on public.provider_enquiries for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())))
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin'
    or exists (select 1 from public.provider_listings p where p.id=listing_id and p.owner_id=(select auth.uid())));

drop policy if exists "Public owners and admins can view permitted listings" on public.provider_listings;
create policy "Public owners and admins can view permitted listings"
  on public.provider_listings for select to anon, authenticated
  using (
    (status='published' and is_verified=true and verification_status='verified')
    or (select auth.uid())=owner_id
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role')='admin'
  );
