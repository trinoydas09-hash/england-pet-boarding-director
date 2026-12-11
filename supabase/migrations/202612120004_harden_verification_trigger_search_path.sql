-- Pin the trigger function search_path to prevent schema-shadowing attacks.
alter function public.guard_provider_verification_fields() set search_path = pg_catalog, public;
