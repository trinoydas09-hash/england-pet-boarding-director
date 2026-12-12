-- Allow administrators to maintain plan catalog and manual payment instructions.
grant insert, update, delete on public.plans to authenticated;
grant update on public.payment_methods to authenticated;
