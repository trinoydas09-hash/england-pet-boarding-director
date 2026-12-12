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


-- Fresh-install billing schema from supabase/migrations/20261212055047_add_pawstay_billing_foundation.sql
-- PawStay hybrid billing foundation: one plan, invoice, payment and subscription system.
-- Additive migration. Proposed plan prices are editable and are not market-validated.

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_-]{2,40}$'),
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 500),
  price_pence integer not null default 0 check (price_pence >= 0),
  currency text not null default 'GBP' check (currency = 'GBP'),
  billing_period text not null default 'month' check (billing_period in ('month','year','one_time')),
  duration_days integer not null default 30 check (duration_days between 1 and 3660),
  listing_limit integer not null default 1 check (listing_limit between 1 and 1000),
  is_featured boolean not null default false,
  benefits jsonb not null default '[]'::jsonb check (jsonb_typeof(benefits) = 'array'),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index plans_active_sort_idx on public.plans(is_active, sort_order);

insert into public.plans (code,name,description,price_pence,billing_period,duration_days,listing_limit,is_featured,benefits,sort_order)
values
 ('free','Free','A basic directory listing.',0,'month',30,1,false,'["Standard business profile","Standard directory placement"]'::jsonb,1),
 ('featured','Featured','A highlighted listing for greater visibility.',1500,'month',30,1,true,'["Featured directory placement","Enhanced business profile"]'::jsonb,2),
 ('premium','Premium','More visibility and enhanced listing features.',3000,'month',30,3,true,'["Premium placement","Enhanced business profile","Up to 3 listings"]'::jsonb,3),
 ('sponsored','Sponsored','Priority sponsored placement.',5000,'month',30,5,true,'["Sponsored placement","Priority visibility","Up to 5 listings"]'::jsonb,4)
on conflict (code) do nothing;

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references auth.users(id) on delete restrict,
  listing_id uuid not null references public.provider_listings(id) on delete restrict,
  plan_id uuid not null references public.plans(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending','active','expired','cancelled')),
  starts_at timestamptz,
  ends_at timestamptz,
  cancelled_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status <> 'active') or (starts_at is not null and ends_at is not null and ends_at > starts_at))
);
create index subscriptions_provider_idx on public.subscriptions(provider_id, created_at desc);
create index subscriptions_listing_status_idx on public.subscriptions(listing_id,status,ends_at);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  provider_id uuid not null references auth.users(id) on delete restrict,
  listing_id uuid not null references public.provider_listings(id) on delete restrict,
  subscription_id uuid references public.subscriptions(id) on delete restrict,
  plan_id uuid not null references public.plans(id) on delete restrict,
  plan_name_snapshot text not null,
  amount_pence integer not null check (amount_pence >= 0),
  currency text not null default 'GBP' check (currency = 'GBP'),
  status text not null default 'unpaid' check (status in ('draft','unpaid','pending','paid','overdue','cancelled','refunded')),
  due_at timestamptz not null default (now() + interval '7 days'),
  payment_instructions_snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(payment_instructions_snapshot) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index invoices_provider_idx on public.invoices(provider_id,created_at desc);
create index invoices_status_due_idx on public.invoices(status,due_at);

create sequence public.invoice_number_seq start 1001;
create or replace function public.set_pawstay_invoice_number()
returns trigger language plpgsql set search_path = pg_catalog, public as $$
begin
  if new.invoice_number is null or new.invoice_number = '' then
    new.invoice_number := 'PAW-' || to_char(now() at time zone 'UTC','YYYY') || '-' || lpad(nextval('public.invoice_number_seq')::text,6,'0');
  end if;
  return new;
end;
$$;
create trigger invoices_number_before_insert before insert on public.invoices
for each row execute function public.set_pawstay_invoice_number();

create table public.payment_methods (
  id boolean primary key default true check (id = true),
  manual_enabled boolean not null default true,
  bank_name text,
  account_name text,
  sort_code text,
  account_number text,
  iban text,
  payment_reference_instructions text not null default 'Use your PawStay invoice number as the bank transfer reference.',
  general_instructions text not null default 'Transfer the exact invoice amount and submit your transaction reference for review.',
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
insert into public.payment_methods (id) values (true) on conflict (id) do nothing;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  provider_id uuid not null references auth.users(id) on delete restrict,
  amount_pence integer not null check (amount_pence > 0),
  currency text not null default 'GBP' check (currency = 'GBP'),
  method text not null check (method in ('manual','automated')),
  status text not null default 'pending' check (status in ('pending','successful','failed','refunded')),
  transaction_reference text,
  proof_url text check (proof_url is null or proof_url ~* '^https://'),
  gateway text,
  gateway_payment_id text,
  idempotency_key text unique,
  submitted_at timestamptz not null default now(),
  paid_at timestamptz,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_notes text not null default '' check (char_length(review_notes) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((method <> 'manual') or (transaction_reference is not null and char_length(transaction_reference) between 3 and 160)),
  unique(gateway,gateway_payment_id)
);
create index payments_provider_idx on public.payments(provider_id,created_at desc);
create index payments_invoice_idx on public.payments(invoice_id,created_at desc);
create index payments_status_idx on public.payments(status,submitted_at desc);

create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  event_type text not null check (char_length(event_type) between 2 and 80),
  source text not null default 'system' check (source in ('system','admin','manual_gateway','automated_gateway')),
  actor_user_id uuid references auth.users(id),
  event_key text unique,
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  created_at timestamptz not null default now()
);
create index payment_events_payment_idx on public.payment_events(payment_id,created_at desc);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id),
  action text not null check (char_length(action) between 2 and 100),
  entity_type text not null check (char_length(entity_type) between 2 and 80),
  entity_id text,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs(created_at desc);
create index audit_logs_entity_idx on public.audit_logs(entity_type,entity_id,created_at desc);

-- All exposed billing tables use RLS. Admin identity is a trusted app_metadata claim.
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.invoices enable row level security;
alter table public.payment_methods enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.audit_logs enable row level security;

create policy "Anyone can read active subscription plans" on public.plans
for select to anon, authenticated using (is_active or (select auth.jwt()->'app_metadata'->>'role')='admin');
create policy "Admins manage subscription plans" on public.plans
for all to authenticated using ((select auth.jwt()->'app_metadata'->>'role')='admin')
with check ((select auth.jwt()->'app_metadata'->>'role')='admin');

create policy "Providers read their subscriptions" on public.subscriptions
for select to authenticated using (provider_id=(select auth.uid()) or (select auth.jwt()->'app_metadata'->>'role')='admin');
create policy "Providers create own pending subscriptions" on public.subscriptions
for insert to authenticated with check (
  provider_id=(select auth.uid()) and status='pending' and starts_at is null and ends_at is null
  and exists (select 1 from public.provider_listings l where l.id=listing_id and l.owner_id=(select auth.uid()))
  and exists (select 1 from public.plans p where p.id=plan_id and p.is_active)
);
create policy "Admins manage subscriptions" on public.subscriptions
for all to authenticated using ((select auth.jwt()->'app_metadata'->>'role')='admin')
with check ((select auth.jwt()->'app_metadata'->>'role')='admin');

create policy "Providers read own invoices" on public.invoices
for select to authenticated using (provider_id=(select auth.uid()) or (select auth.jwt()->'app_metadata'->>'role')='admin');
create policy "Providers create own invoices" on public.invoices
for insert to authenticated with check (
  provider_id=(select auth.uid()) and status='unpaid'
  and exists (select 1 from public.provider_listings l where l.id=listing_id and l.owner_id=(select auth.uid()))
  and exists (select 1 from public.plans p where p.id=plan_id and p.is_active and p.price_pence=amount_pence and p.name=plan_name_snapshot)
  and exists (select 1 from public.subscriptions s where s.id=subscription_id and s.provider_id=(select auth.uid()) and s.listing_id=listing_id and s.plan_id=plan_id and s.status='pending')
);
create policy "Admins manage invoices" on public.invoices
for all to authenticated using ((select auth.jwt()->'app_metadata'->>'role')='admin')
with check ((select auth.jwt()->'app_metadata'->>'role')='admin');

create policy "Providers read own payment instructions" on public.payment_methods
for select to authenticated using (manual_enabled or (select auth.jwt()->'app_metadata'->>'role')='admin');
create policy "Admins manage payment instructions" on public.payment_methods
for all to authenticated using ((select auth.jwt()->'app_metadata'->>'role')='admin')
with check ((select auth.jwt()->'app_metadata'->>'role')='admin');

create policy "Providers read own payments" on public.payments
for select to authenticated using (provider_id=(select auth.uid()) or (select auth.jwt()->'app_metadata'->>'role')='admin');
create policy "Providers submit manual payments for own invoices" on public.payments
for insert to authenticated with check (
  provider_id=(select auth.uid()) and method='manual' and status='pending'
  and gateway is null and gateway_payment_id is null and reviewed_by is null and reviewed_at is null
  and exists (select 1 from public.invoices i where i.id=invoice_id and i.provider_id=(select auth.uid())
    and i.status in ('unpaid','pending') and i.amount_pence=amount_pence and i.currency=currency)
);
create policy "Admins manage payments" on public.payments
for all to authenticated using ((select auth.jwt()->'app_metadata'->>'role')='admin')
with check ((select auth.jwt()->'app_metadata'->>'role')='admin');

create policy "Providers read payment events for own payments" on public.payment_events
for select to authenticated using (
  (select auth.jwt()->'app_metadata'->>'role')='admin'
  or exists (select 1 from public.payments p where p.id=payment_id and p.provider_id=(select auth.uid()))
);
create policy "Admins append payment events" on public.payment_events
for insert to authenticated with check ((select auth.jwt()->'app_metadata'->>'role')='admin' and actor_user_id=(select auth.uid()));
create policy "Admins read audit logs" on public.audit_logs
for select to authenticated using ((select auth.jwt()->'app_metadata'->>'role')='admin');
create policy "Admins append audit logs" on public.audit_logs
for insert to authenticated with check ((select auth.jwt()->'app_metadata'->>'role')='admin' and actor_user_id=(select auth.uid()));

grant select on public.plans to anon,authenticated;
grant insert,select on public.subscriptions to authenticated;
grant select,insert on public.invoices to authenticated;
grant select on public.payment_methods to authenticated;
grant select,insert on public.payments to authenticated;
grant select,insert on public.payment_events to authenticated;
grant select,insert on public.audit_logs to authenticated;

-- One server-side, atomic review operation. It cannot be invoked by providers.
create or replace function public.admin_review_manual_payment(
  p_payment_id uuid,
  p_decision text,
  p_notes text
) returns void
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_payment public.payments%rowtype;
  v_invoice public.invoices%rowtype;
  v_subscription public.subscriptions%rowtype;
  v_duration integer;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if p_decision not in ('approve','reject') or char_length(coalesce(p_notes,'')) < 10 then
    raise exception 'A valid decision and review notes are required';
  end if;

  select * into v_payment from public.payments where id=p_payment_id for update;
  if not found or v_payment.method <> 'manual' or v_payment.status <> 'pending' then
    raise exception 'This manual payment is not awaiting review';
  end if;
  select * into v_invoice from public.invoices where id=v_payment.invoice_id for update;
  if not found or v_invoice.provider_id <> v_payment.provider_id then
    raise exception 'The linked invoice could not be validated';
  end if;

  update public.payments set
    status=case when p_decision='approve' then 'successful' else 'failed' end,
    paid_at=case when p_decision='approve' then now() else null end,
    reviewed_by=auth.uid(), reviewed_at=now(), review_notes=p_notes, updated_at=now()
  where id=p_payment_id;

  update public.invoices set status=case when p_decision='approve' then 'paid' else 'unpaid' end, updated_at=now()
  where id=v_invoice.id;

  if p_decision='approve' then
    select * into v_subscription from public.subscriptions where id=v_invoice.subscription_id for update;
    if not found then raise exception 'The linked subscription could not be found'; end if;
    select duration_days into v_duration from public.plans where id=v_subscription.plan_id;
    update public.subscriptions set status='active', starts_at=now(),
      ends_at=now() + make_interval(days => v_duration), updated_at=now()
    where id=v_subscription.id;
  end if;

  insert into public.payment_events(payment_id,event_type,source,actor_user_id,payload)
  values (p_payment_id,case when p_decision='approve' then 'manual_payment_approved' else 'manual_payment_rejected' end,
    'admin',auth.uid(),jsonb_build_object('invoice_id',v_invoice.id,'invoice_number',v_invoice.invoice_number,'notes',p_notes));

  insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details)
  values (auth.uid(),'payment.'||p_decision,'payment',p_payment_id::text,
    jsonb_build_object('invoice_id',v_invoice.id,'amount_pence',v_payment.amount_pence,'currency',v_payment.currency,'notes',p_notes));
end;
$$;
revoke all on function public.admin_review_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.admin_review_manual_payment(uuid,text,text) to authenticated;


-- Fresh-install billing schema from supabase/migrations/20261212055130_add_provider_billing_checkout_functions.sql
-- Atomic provider checkout and manual-payment submission helpers.
create or replace function public.provider_create_invoice(p_listing_id uuid, p_plan_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_user uuid := auth.uid();
  v_listing public.provider_listings%rowtype;
  v_plan public.plans%rowtype;
  v_subscription uuid;
  v_invoice uuid;
  v_instructions jsonb;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  select * into v_listing from public.provider_listings
    where id=p_listing_id and owner_id=v_user for share;
  if not found then raise exception 'Business listing not found'; end if;
  select * into v_plan from public.plans where id=p_plan_id and is_active=true for share;
  if not found then raise exception 'Subscription plan is not available'; end if;
  if exists (select 1 from public.subscriptions s where s.listing_id=p_listing_id
    and s.status='active' and s.ends_at > now()) then
    raise exception 'This listing already has an active subscription';
  end if;
  select jsonb_build_object(
    'bank_name',bank_name,'account_name',account_name,'sort_code',sort_code,
    'account_number',account_number,'iban',iban,
    'payment_reference_instructions',payment_reference_instructions,
    'general_instructions',general_instructions
  ) into v_instructions from public.payment_methods where id=true and manual_enabled=true;
  if v_instructions is null then v_instructions := '{}'::jsonb; end if;

  insert into public.subscriptions(provider_id,listing_id,plan_id,status,created_by)
    values(v_user,p_listing_id,p_plan_id,'pending',v_user) returning id into v_subscription;
  insert into public.invoices(invoice_number,provider_id,listing_id,subscription_id,plan_id,
    plan_name_snapshot,amount_pence,currency,status,payment_instructions_snapshot)
    values('',v_user,p_listing_id,v_subscription,p_plan_id,v_plan.name,v_plan.price_pence,
      v_plan.currency,'unpaid',v_instructions)
    returning id into v_invoice;
  return v_invoice;
end;
$$;
revoke all on function public.provider_create_invoice(uuid,uuid) from public, anon;
grant execute on function public.provider_create_invoice(uuid,uuid) to authenticated;

create or replace function public.submit_manual_payment(
  p_invoice_id uuid,
  p_transaction_reference text,
  p_proof_url text default null
) returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user uuid := auth.uid();
  v_invoice public.invoices%rowtype;
  v_payment uuid;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  if char_length(trim(coalesce(p_transaction_reference,''))) not between 3 and 160 then
    raise exception 'Enter a valid bank transaction reference';
  end if;
  if p_proof_url is not null and p_proof_url !~* '^https://' then
    raise exception 'Payment proof must use a secure HTTPS URL';
  end if;
  if not exists (select 1 from public.payment_methods where id=true and manual_enabled=true) then
    raise exception 'Manual payments are temporarily unavailable';
  end if;
  select * into v_invoice from public.invoices
    where id=p_invoice_id and provider_id=v_user for update;
  if not found or v_invoice.status not in ('unpaid') then
    raise exception 'This invoice is not available for payment';
  end if;
  if exists (select 1 from public.payments where invoice_id=p_invoice_id and status='pending') then
    raise exception 'A payment is already awaiting review for this invoice';
  end if;

  insert into public.payments(invoice_id,provider_id,amount_pence,currency,method,status,
    transaction_reference,proof_url,idempotency_key)
  values(v_invoice.id,v_user,v_invoice.amount_pence,v_invoice.currency,'manual','pending',
    trim(p_transaction_reference),nullif(trim(coalesce(p_proof_url,'')), ''),
    'manual:'||v_invoice.id::text||':'||encode(gen_random_bytes(12),'hex'))
  returning id into v_payment;

  update public.invoices set status='pending',updated_at=now() where id=v_invoice.id;
  insert into public.payment_events(payment_id,event_type,source,actor_user_id,payload)
  values(v_payment,'manual_payment_submitted','system',v_user,
    jsonb_build_object('invoice_id',v_invoice.id,'invoice_number',v_invoice.invoice_number));
  return v_payment;
end;
$$;
revoke all on function public.submit_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.submit_manual_payment(uuid,text,text) to authenticated;


-- Fresh-install billing schema from supabase/migrations/20261212055214_add_admin_billing_metrics.sql
-- Complete administrator grants for the RLS-protected review transaction and aggregate metrics.
grant update on public.payments, public.invoices, public.subscriptions to authenticated;

create or replace function public.admin_billing_metrics()
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_result jsonb;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  select jsonb_build_object(
    'total_payments',count(*),
    'pending_payments',count(*) filter (where status='pending'),
    'successful_payments',count(*) filter (where status='successful'),
    'failed_payments',count(*) filter (where status='failed'),
    'refunded_payments',count(*) filter (where status='refunded'),
    'total_revenue_pence',coalesce(sum(amount_pence) filter (where status='successful'),0),
    'today_revenue_pence',coalesce(sum(amount_pence) filter (where status='successful' and paid_at >= date_trunc('day',now())),0),
    'month_revenue_pence',coalesce(sum(amount_pence) filter (where status='successful' and paid_at >= date_trunc('month',now())),0)
  ) into v_result from public.payments;
  return v_result;
end;
$$;
revoke all on function public.admin_billing_metrics() from public, anon;
grant execute on function public.admin_billing_metrics() to authenticated;


-- Fresh-install billing schema from supabase/migrations/20261212055346_harden_billing_permissions.sql
-- Harden billing RPC and consolidate billing RLS policies.
-- The provider submission function now runs as invoker; row/column permissions constrain it.
drop function if exists public.submit_manual_payment(uuid,text,text);
create or replace function public.submit_manual_payment(
  p_invoice_id uuid,
  p_transaction_reference text,
  p_proof_url text default null
) returns uuid
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_user uuid := (select auth.uid());
  v_invoice public.invoices%rowtype;
  v_payment uuid;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  if char_length(trim(coalesce(p_transaction_reference,''))) not between 3 and 160 then
    raise exception 'Enter a valid bank transaction reference';
  end if;
  if p_proof_url is not null and p_proof_url !~* '^https://' then
    raise exception 'Payment proof must use a secure HTTPS URL';
  end if;
  if not exists (select 1 from public.payment_methods where id=true and manual_enabled=true) then
    raise exception 'Manual payments are temporarily unavailable';
  end if;
  select * into v_invoice from public.invoices
    where id=p_invoice_id and provider_id=v_user for update;
  if not found or v_invoice.status <> 'unpaid' then
    raise exception 'This invoice is not available for payment';
  end if;
  if exists (select 1 from public.payments where invoice_id=p_invoice_id and status='pending') then
    raise exception 'A payment is already awaiting review for this invoice';
  end if;

  insert into public.payments(invoice_id,provider_id,amount_pence,currency,method,status,
    transaction_reference,proof_url,idempotency_key)
  values(v_invoice.id,v_user,v_invoice.amount_pence,v_invoice.currency,'manual','pending',
    trim(p_transaction_reference),nullif(trim(coalesce(p_proof_url,'')), ''),
    'manual:'||v_invoice.id::text||':'||encode(gen_random_bytes(12),'hex'))
  returning id into v_payment;

  update public.invoices set status='pending',updated_at=now() where id=v_invoice.id;
  return v_payment;
end;
$$;
revoke all on function public.submit_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.submit_manual_payment(uuid,text,text) to authenticated;

-- Replace broad overlapping policies with explicit admin and provider rules.
drop policy if exists "Admins manage subscription plans" on public.plans;
create policy "Admins insert subscription plans" on public.plans for insert to authenticated
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Admins update subscription plans" on public.plans for update to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin')
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Admins delete subscription plans" on public.plans for delete to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin');

drop policy if exists "Providers read their subscriptions" on public.subscriptions;
drop policy if exists "Providers create own pending subscriptions" on public.subscriptions;
drop policy if exists "Admins manage subscriptions" on public.subscriptions;
create policy "Providers and admins read subscriptions" on public.subscriptions for select to authenticated
using (provider_id=(select auth.uid()) or (select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Providers or admins create subscriptions" on public.subscriptions for insert to authenticated
with check (
  ( (provider_id=(select auth.uid()) and status='pending' and starts_at is null and ends_at is null
      and exists (select 1 from public.provider_listings l where l.id=listing_id and l.owner_id=(select auth.uid()))
      and exists (select 1 from public.plans p where p.id=plan_id and p.is_active))
    or (select auth.jwt())->'app_metadata'->>'role'='admin' )
);
create policy "Admins update subscriptions" on public.subscriptions for update to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin')
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');

drop policy if exists "Providers read own invoices" on public.invoices;
drop policy if exists "Providers create own invoices" on public.invoices;
drop policy if exists "Admins manage invoices" on public.invoices;
create policy "Providers and admins read invoices" on public.invoices for select to authenticated
using (provider_id=(select auth.uid()) or (select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Providers or admins create invoices" on public.invoices for insert to authenticated
with check (
  (provider_id=(select auth.uid())
    and status='unpaid'
    and exists (select 1 from public.provider_listings l where l.id=listing_id and l.owner_id=(select auth.uid()))
    and exists (select 1 from public.plans p where p.id=plan_id and p.is_active and p.price_pence=amount_pence and p.name=plan_name_snapshot)
    and exists (select 1 from public.subscriptions s where s.id=subscription_id and s.provider_id=(select auth.uid()) and s.listing_id=listing_id and s.plan_id=plan_id and s.status='pending'))
  or (select auth.jwt())->'app_metadata'->>'role'='admin'
);
create policy "Providers submit invoice for payment and admins update" on public.invoices for update to authenticated
using (provider_id=(select auth.uid()) and status='unpaid' or (select auth.jwt())->'app_metadata'->>'role'='admin')
with check (
  ((provider_id=(select auth.uid()) and status='pending') or (select auth.jwt())->'app_metadata'->>'role'='admin')
);

drop policy if exists "Providers read own payment instructions" on public.payment_methods;
drop policy if exists "Admins manage payment instructions" on public.payment_methods;
create policy "Providers and admins read payment instructions" on public.payment_methods for select to authenticated
using (manual_enabled or (select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Admins update payment instructions" on public.payment_methods for update to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin')
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');

drop policy if exists "Providers read own payments" on public.payments;
drop policy if exists "Providers submit manual payments for own invoices" on public.payments;
drop policy if exists "Admins manage payments" on public.payments;
create policy "Providers and admins read payments" on public.payments for select to authenticated
using (provider_id=(select auth.uid()) or (select auth.jwt())->'app_metadata'->>'role'='admin');
create policy "Providers or admins insert payments" on public.payments for insert to authenticated
with check (
  ((provider_id=(select auth.uid()) and method='manual' and status='pending'
    and gateway is null and gateway_payment_id is null and reviewed_by is null and reviewed_at is null
    and exists (select 1 from public.invoices i where i.id=invoice_id and i.provider_id=(select auth.uid())
      and i.status in ('unpaid','pending') and i.amount_pence=amount_pence and i.currency=currency))
   or (select auth.jwt())->'app_metadata'->>'role'='admin')
);
create policy "Admins update payments" on public.payments for update to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin')
with check ((select auth.jwt())->'app_metadata'->>'role'='admin');

drop policy if exists "Providers read payment events for own payments" on public.payment_events;
create policy "Providers and admins read payment events" on public.payment_events for select to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin'
  or exists (select 1 from public.payments p where p.id=payment_id and p.provider_id=(select auth.uid())));
drop policy if exists "Admins append payment events" on public.payment_events;
create policy "Admins append payment events" on public.payment_events for insert to authenticated
with check ((select auth.jwt())->'app_metadata'->>'role'='admin' and actor_user_id=(select auth.uid()));

drop policy if exists "Admins read audit logs" on public.audit_logs;
create policy "Admins read audit logs" on public.audit_logs for select to authenticated
using ((select auth.jwt())->'app_metadata'->>'role'='admin');
drop policy if exists "Admins append audit logs" on public.audit_logs;
create policy "Admins append audit logs" on public.audit_logs for insert to authenticated
with check ((select auth.jwt())->'app_metadata'->>'role'='admin' and actor_user_id=(select auth.uid()));

-- Providers can change only the invoice status column, and only unpaid -> pending.
revoke update on public.invoices from authenticated;
grant update(status) on public.invoices to authenticated;
grant update on public.payments, public.subscriptions, public.payment_methods to authenticated;

-- Cover all billing foreign keys used in joins and deletes.
create index if not exists audit_logs_actor_idx on public.audit_logs(actor_user_id);
create index if not exists invoices_listing_idx on public.invoices(listing_id);
create index if not exists invoices_plan_idx on public.invoices(plan_id);
create index if not exists invoices_subscription_idx on public.invoices(subscription_id);
create index if not exists payment_events_actor_idx on public.payment_events(actor_user_id);
create index if not exists payment_methods_updated_by_idx on public.payment_methods(updated_by);
create index if not exists payments_reviewed_by_idx on public.payments(reviewed_by);
create index if not exists subscriptions_created_by_idx on public.subscriptions(created_by);
create index if not exists subscriptions_plan_idx on public.subscriptions(plan_id);


-- Fresh-install billing schema from supabase/migrations/20261212055432_fix_billing_rpc_column_permissions.sql
-- Correct the invoker payment RPC to update only the column providers are permitted to change.
create or replace function public.submit_manual_payment(
  p_invoice_id uuid,
  p_transaction_reference text,
  p_proof_url text default null
) returns uuid
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_user uuid := (select auth.uid());
  v_invoice public.invoices%rowtype;
  v_payment uuid;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  if char_length(trim(coalesce(p_transaction_reference,''))) not between 3 and 160 then
    raise exception 'Enter a valid bank transaction reference';
  end if;
  if p_proof_url is not null and p_proof_url !~* '^https://' then
    raise exception 'Payment proof must use a secure HTTPS URL';
  end if;
  if not exists (select 1 from public.payment_methods where id=true and manual_enabled=true) then
    raise exception 'Manual payments are temporarily unavailable';
  end if;
  select * into v_invoice from public.invoices
    where id=p_invoice_id and provider_id=v_user for update;
  if not found or v_invoice.status <> 'unpaid' then
    raise exception 'This invoice is not available for payment';
  end if;
  if exists (select 1 from public.payments where invoice_id=p_invoice_id and status='pending') then
    raise exception 'A payment is already awaiting review';
  end if;
  insert into public.payments(invoice_id,provider_id,amount_pence,currency,method,status,
    transaction_reference,proof_url,idempotency_key)
  values(v_invoice.id,v_user,v_invoice.amount_pence,v_invoice.currency,'manual','pending',
    trim(p_transaction_reference),nullif(trim(coalesce(p_proof_url,'')), ''),
    'manual:'||v_invoice.id::text||':'||encode(gen_random_bytes(12),'hex'))
  returning id into v_payment;
  update public.invoices set status='pending' where id=v_invoice.id;
  return v_payment;
end;
$$;
revoke all on function public.submit_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.submit_manual_payment(uuid,text,text) to authenticated;

create or replace function public.admin_review_manual_payment(
  p_payment_id uuid,
  p_decision text,
  p_notes text
) returns void
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_payment public.payments%rowtype;
  v_invoice public.invoices%rowtype;
  v_subscription public.subscriptions%rowtype;
  v_duration integer;
begin
  if coalesce((select auth.jwt()->'app_metadata'->>'role'),'') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if p_decision not in ('approve','reject') or char_length(coalesce(p_notes,'')) < 10 then
    raise exception 'A valid decision and review notes are required';
  end if;
  select * into v_payment from public.payments where id=p_payment_id for update;
  if not found or v_payment.method <> 'manual' or v_payment.status <> 'pending' then
    raise exception 'This manual payment is not awaiting review';
  end if;
  select * into v_invoice from public.invoices where id=v_payment.invoice_id for update;
  if not found or v_invoice.provider_id <> v_payment.provider_id then
    raise exception 'The linked invoice could not be validated';
  end if;
  update public.payments set status=case when p_decision='approve' then 'successful' else 'failed' end,
    paid_at=case when p_decision='approve' then now() else null end,
    reviewed_by=(select auth.uid()),reviewed_at=now(),review_notes=p_notes,updated_at=now()
  where id=p_payment_id;
  update public.invoices set status=case when p_decision='approve' then 'paid' else 'unpaid' end
  where id=v_invoice.id;
  if p_decision='approve' then
    select * into v_subscription from public.subscriptions where id=v_invoice.subscription_id for update;
    if not found then raise exception 'The linked subscription could not be found'; end if;
    select duration_days into v_duration from public.plans where id=v_subscription.plan_id;
    update public.subscriptions set status='active',starts_at=now(),
      ends_at=now()+make_interval(days=>v_duration),updated_at=now()
    where id=v_subscription.id;
  end if;
  insert into public.payment_events(payment_id,event_type,source,actor_user_id,payload)
  values(p_payment_id,case when p_decision='approve' then 'manual_payment_approved' else 'manual_payment_rejected' end,
    'admin',(select auth.uid()),jsonb_build_object('invoice_id',v_invoice.id,'invoice_number',v_invoice.invoice_number,'notes',p_notes));
  insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details)
  values((select auth.uid()),'payment.'||p_decision,'payment',p_payment_id::text,
    jsonb_build_object('invoice_id',v_invoice.id,'amount_pence',v_payment.amount_pence,'currency',v_payment.currency,'notes',p_notes));
end;
$$;
revoke all on function public.admin_review_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.admin_review_manual_payment(uuid,text,text) to authenticated;

drop policy if exists "Anyone can read active subscription plans" on public.plans;
create policy "Anyone can read active subscription plans" on public.plans for select to anon,authenticated
using (is_active or (select (auth.jwt()->'app_metadata'->>'role'))='admin');


-- Fresh-install billing schema from supabase/migrations/20261212055527_grant_admin_billing_configuration.sql
-- Allow administrators to maintain plan catalog and manual payment instructions.
grant insert, update, delete on public.plans to authenticated;
grant update on public.payment_methods to authenticated;


-- Final production RLS init-plan adjustment from supabase/migrations/20261212055647_fix_plans_rls_initplan.sql
drop policy if exists "Anyone can read active subscription plans" on public.plans;
create policy "Anyone can read active subscription plans" on public.plans
for select to anon, authenticated
using (is_active or ((select auth.jwt())->'app_metadata'->>'role')='admin');


-- Fresh-install subscription administration from supabase/migrations/20261212060327_add_admin_subscription_management.sql
create or replace function public.admin_manage_subscription(
  p_subscription_id uuid,
  p_action text,
  p_notes text,
  p_plan_id uuid default null
) returns void
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_subscription public.subscriptions%rowtype;
  v_plan public.plans%rowtype;
  v_old_plan uuid;
  v_duration integer;
begin
  if coalesce((select auth.jwt())->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if p_action not in ('activate','extend','cancel','change_plan')
    or char_length(coalesce(p_notes,'')) < 10 or char_length(p_notes) > 3000 then
    raise exception 'A valid subscription action and review notes are required';
  end if;
  select * into v_subscription from public.subscriptions where id=p_subscription_id for update;
  if not found then raise exception 'Subscription not found'; end if;
  v_old_plan := v_subscription.plan_id;
  if p_action in ('activate','extend','change_plan') then
    select * into v_plan from public.plans where id=coalesce(p_plan_id,v_subscription.plan_id) and is_active=true;
    if not found then raise exception 'An active plan must be selected'; end if;
    v_duration := v_plan.duration_days;
  end if;
  if p_action='activate' then
    if v_subscription.status not in ('pending','expired') then raise exception 'Only pending or expired subscriptions can be activated'; end if;
    update public.subscriptions set plan_id=v_plan.id,status='active',starts_at=now(),
      ends_at=now()+make_interval(days=>v_duration),cancelled_at=null,updated_at=now() where id=p_subscription_id;
  elsif p_action='extend' then
    if v_subscription.status<>'active' then raise exception 'Only active subscriptions can be extended'; end if;
    update public.subscriptions set ends_at=greatest(ends_at,now())+make_interval(days=>v_duration),updated_at=now() where id=p_subscription_id;
  elsif p_action='cancel' then
    if v_subscription.status not in ('pending','active') then raise exception 'Only pending or active subscriptions can be cancelled'; end if;
    update public.subscriptions set status='cancelled',cancelled_at=now(),updated_at=now() where id=p_subscription_id;
  elsif p_action='change_plan' then
    if v_subscription.status not in ('pending','active') then raise exception 'Only pending or active subscriptions can change plan'; end if;
    update public.subscriptions set plan_id=v_plan.id,
      ends_at=case when status='active' then now()+make_interval(days=>v_duration) else ends_at end,
      updated_at=now() where id=p_subscription_id;
  end if;
  insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details)
  values((select auth.uid()),'subscription.'||p_action,'subscription',p_subscription_id::text,
    jsonb_build_object('notes',p_notes,'previous_plan_id',v_old_plan,'new_plan_id',coalesce(p_plan_id,v_subscription.plan_id)));
end;
$$;
revoke all on function public.admin_manage_subscription(uuid,text,text,uuid) from public, anon;
grant execute on function public.admin_manage_subscription(uuid,text,text,uuid) to authenticated;


-- Fresh-install safeguard from supabase/migrations/20261212060552_require_manual_payment_instructions_before_invoice.sql
create or replace function public.provider_create_invoice(p_listing_id uuid, p_plan_id uuid)
returns uuid language plpgsql security invoker set search_path = pg_catalog, public as $$
declare
  v_user uuid := (select auth.uid());
  v_listing public.provider_listings%rowtype;
  v_plan public.plans%rowtype;
  v_subscription uuid;
  v_invoice uuid;
  v_instructions jsonb;
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  select * into v_listing from public.provider_listings where id=p_listing_id and owner_id=v_user for share;
  if not found then raise exception 'Business listing not found'; end if;
  select * into v_plan from public.plans where id=p_plan_id and is_active=true for share;
  if not found then raise exception 'Subscription plan is not available'; end if;
  if exists (select 1 from public.subscriptions s where s.listing_id=p_listing_id and s.status='active' and s.ends_at>now()) then
    raise exception 'This listing already has an active subscription';
  end if;
  select jsonb_build_object('bank_name',bank_name,'account_name',account_name,'sort_code',sort_code,
    'account_number',account_number,'iban',iban,'payment_reference_instructions',payment_reference_instructions,
    'general_instructions',general_instructions)
  into v_instructions from public.payment_methods where id=true and manual_enabled=true;
  if v_instructions is null or coalesce(v_instructions->>'bank_name','')=''
    or coalesce(v_instructions->>'account_name','')=''
    or not ((coalesce(v_instructions->>'sort_code','')<>'' and coalesce(v_instructions->>'account_number','')<>'')
      or coalesce(v_instructions->>'iban','')<>'') then
    raise exception 'PawStay manual bank transfer instructions are not fully configured';
  end if;
  insert into public.subscriptions(provider_id,listing_id,plan_id,status,created_by)
    values(v_user,p_listing_id,p_plan_id,'pending',v_user) returning id into v_subscription;
  insert into public.invoices(invoice_number,provider_id,listing_id,subscription_id,plan_id,plan_name_snapshot,
    amount_pence,currency,status,payment_instructions_snapshot)
    values('',v_user,p_listing_id,v_subscription,p_plan_id,v_plan.name,v_plan.price_pence,v_plan.currency,'unpaid',v_instructions)
    returning id into v_invoice;
  return v_invoice;
end;
$$;
revoke all on function public.provider_create_invoice(uuid,uuid) from public, anon;
grant execute on function public.provider_create_invoice(uuid,uuid) to authenticated;


-- Admin gallery management from supabase/migrations/20261212061000_allow_admin_manage_business_gallery.sql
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


-- Public business photo storage. Uploads are scoped to the authenticated user's folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'provider-photos',
  'provider-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Authenticated users can upload PawStay business photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'provider-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and storage.extension(name) in ('jpg', 'jpeg', 'png', 'webp')
);
