-- PawStay initial database schema.
-- Applied to the dedicated England Supabase project.
-- Keep this file in sync with the live migrations in Supabase.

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

create policy "Public and owners can view permitted listings"
  on public.provider_listings
  for select
  to anon, authenticated
  using (
    (status = 'published' and is_verified = true)
    or ((select auth.uid()) = owner_id)
  );

create policy "Owners can create their own draft listings"
  on public.provider_listings
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners can update their own listings"
  on public.provider_listings
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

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
  public_address, website_url, contact_email, pet_types, services, amenities, price_from, currency)
  on public.provider_listings to authenticated;
grant delete on public.provider_listings to authenticated;


-- Admin moderation uses app_metadata (never user_metadata) and a guarded RPC.
create policy "Admins can view all provider listings"
  on public.provider_listings
  for select
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create or replace function public.admin_review_provider_listing(
  p_listing_id uuid,
  p_status public.listing_status,
  p_is_verified boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' then
    raise exception 'Not authorized';
  end if;
  if p_status = 'published' and p_is_verified is distinct from true then
    raise exception 'A published listing must be verified';
  end if;
  update public.provider_listings
  set status = p_status, is_verified = p_is_verified, updated_at = now()
  where id = p_listing_id;
  if not found then raise exception 'Listing not found'; end if;
end;
$$;

revoke all on function public.admin_review_provider_listing(uuid, public.listing_status, boolean) from public, anon;
grant execute on function public.admin_review_provider_listing(uuid, public.listing_status, boolean) to authenticated;
