alter table public.provider_listings
  drop constraint if exists provider_services_allowed,
  add constraint provider_services_allowed check (
    services <@ array['Kennels','Home boarding','Cattery','Small pet boarding','Pet hotel','Dog boarding','Cat boarding']::text[]
  );
