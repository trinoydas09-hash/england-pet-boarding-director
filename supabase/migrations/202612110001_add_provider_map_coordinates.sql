alter table public.provider_listings
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists photo_url text;

alter table public.provider_listings
  drop constraint if exists provider_listings_coordinates_pair_check,
  add constraint provider_listings_coordinates_pair_check
    check ((latitude is null and longitude is null) or
      (latitude between 49.8 and 55.9 and longitude between -6.5 and 2.1)),
  drop constraint if exists provider_listings_photo_url_check,
  add constraint provider_listings_photo_url_check
    check (photo_url is null or photo_url ~* '^https?://');

create index if not exists provider_listings_map_coordinates_idx
  on public.provider_listings (latitude, longitude)
  where status = 'published' and is_verified = true
    and latitude is not null and longitude is not null;

grant insert (latitude, longitude, photo_url) on public.provider_listings to authenticated;
grant update (latitude, longitude, photo_url) on public.provider_listings to authenticated;