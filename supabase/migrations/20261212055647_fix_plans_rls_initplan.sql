drop policy if exists "Anyone can read active subscription plans" on public.plans;
create policy "Anyone can read active subscription plans" on public.plans
for select to anon, authenticated
using (is_active or ((select auth.jwt())->'app_metadata'->>'role')='admin');
