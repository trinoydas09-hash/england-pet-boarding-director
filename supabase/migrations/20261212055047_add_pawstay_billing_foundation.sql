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
