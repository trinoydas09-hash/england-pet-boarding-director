-- Contact inbox with admin-only reads and an atomic email-based submission throttle.
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) <= 254),
  category text not null check (category in ('general','privacy','listing','technical')),
  subject text not null check (char_length(subject) between 3 and 160),
  message text not null check (char_length(message) between 10 and 4000),
  status text not null default 'new' check (status in ('new','in_progress','closed')),
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;
drop policy if exists "Anyone can submit PawStay contact messages" on public.contact_messages;
create policy "Anyone can submit PawStay contact messages"
on public.contact_messages for insert to anon, authenticated
with check (
  char_length(name) between 2 and 120
  and char_length(email) between 5 and 254
  and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  and category in ('general','privacy','listing','technical')
  and char_length(subject) between 3 and 160
  and char_length(message) between 10 and 4000
);
drop policy if exists "AAL2 admins can read PawStay contact messages" on public.contact_messages;
create policy "AAL2 admins can read PawStay contact messages"
on public.contact_messages for select to authenticated
using (
  (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  and (select auth.jwt() ->> 'aal') = 'aal2'
);
drop policy if exists "AAL2 admins can update PawStay contact messages" on public.contact_messages;
create policy "AAL2 admins can update PawStay contact messages"
on public.contact_messages for update to authenticated
using (
  (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  and (select auth.jwt() ->> 'aal') = 'aal2'
)
with check (
  (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  and (select auth.jwt() ->> 'aal') = 'aal2'
);

create table if not exists public.contact_message_rate_limits (
  email_hash text primary key check (email_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null default now(),
  request_count smallint not null default 1 check (request_count between 1 and 1000)
);
alter table public.contact_message_rate_limits enable row level security;
revoke all on public.contact_message_rate_limits from anon, authenticated;

create or replace function private.consume_contact_message_rate_limit(p_email_hash text)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare v_count smallint;
begin
  if p_email_hash is null or p_email_hash !~ '^[a-f0-9]{64}$' then return false; end if;
  delete from public.contact_message_rate_limits
  where window_started_at < now() - interval '2 days';
  insert into public.contact_message_rate_limits(email_hash,window_started_at,request_count)
  values(p_email_hash,now(),1)
  on conflict(email_hash) do update
  set window_started_at = case
        when public.contact_message_rate_limits.window_started_at < now() - interval '60 minutes' then now()
        else public.contact_message_rate_limits.window_started_at end,
      request_count = case
        when public.contact_message_rate_limits.window_started_at < now() - interval '60 minutes' then 1
        else public.contact_message_rate_limits.request_count + 1 end
  returning request_count into v_count;
  return v_count <= 3;
end;
$$;
revoke all on function private.consume_contact_message_rate_limit(text) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.consume_contact_message_rate_limit(text) to anon, authenticated;

create or replace function public.consume_contact_message_rate_limit(p_email_hash text)
returns boolean
language sql
security invoker
set search_path = public, private, pg_temp
as $$ select private.consume_contact_message_rate_limit(p_email_hash); $$;
revoke all on function public.consume_contact_message_rate_limit(text) from public;
grant execute on function public.consume_contact_message_rate_limit(text) to anon, authenticated;

-- Let an owner edit a currently published listing only by returning it to draft.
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
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    and (select auth.jwt() ->> 'aal') = 'aal2'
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
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    and (select auth.jwt() ->> 'aal') = 'aal2'
  )
);
