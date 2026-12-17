-- Consolidate public/admin SELECT rules and retain admin-only write access.
drop policy if exists "Admins manage blog posts" on public.blog_posts;
drop policy if exists "Public can read published blog posts" on public.blog_posts;
create policy "Read published posts and admin drafts" on public.blog_posts
  for select to anon, authenticated
  using (
    status = 'published'
    or (select auth.jwt())->'app_metadata'->>'role' = 'admin'
  );
create policy "Admins insert blog posts" on public.blog_posts
  for insert to authenticated
  with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins update blog posts" on public.blog_posts
  for update to authenticated
  using ((select auth.jwt())->'app_metadata'->>'role' = 'admin')
  with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins delete blog posts" on public.blog_posts
  for delete to authenticated
  using ((select auth.jwt())->'app_metadata'->>'role' = 'admin');

drop policy if exists "Admins manage ad campaigns" on public.ad_campaigns;
drop policy if exists "Public can read active ads" on public.ad_campaigns;
create policy "Read active ads and admin campaigns" on public.ad_campaigns
  for select to anon, authenticated
  using (
    (
      status = 'active'
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at > now())
    )
    or (select auth.jwt())->'app_metadata'->>'role' = 'admin'
  );
create policy "Admins insert ad campaigns" on public.ad_campaigns
  for insert to authenticated
  with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins update ad campaigns" on public.ad_campaigns
  for update to authenticated
  using ((select auth.jwt())->'app_metadata'->>'role' = 'admin')
  with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins delete ad campaigns" on public.ad_campaigns
  for delete to authenticated
  using ((select auth.jwt())->'app_metadata'->>'role' = 'admin');

create index if not exists blog_posts_author_id_idx on public.blog_posts(author_id);
create index if not exists ad_campaigns_created_by_idx on public.ad_campaigns(created_by);
