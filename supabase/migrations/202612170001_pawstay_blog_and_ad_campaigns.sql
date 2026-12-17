create table if not exists public.blog_posts (
id uuid primary key default gen_random_uuid(), title text not null check(char_length(title) between 5 and 180),
slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), excerpt text not null default '' check(char_length(excerpt)<=320),
content_markdown text not null default '', cover_image_url text, category text not null default 'Pet care', tags text[] not null default '{}',
seo_title text, seo_description text, status text not null default 'draft' check(status in ('draft','published','archived')),
author_id uuid references auth.users(id) on delete set null, published_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
check(cover_image_url is null or cover_image_url ~ '^https?://'), check(seo_title is null or char_length(seo_title)<=180), check(seo_description is null or char_length(seo_description)<=320));
create index if not exists blog_posts_public_idx on public.blog_posts(published_at desc) where status='published';
alter table public.blog_posts enable row level security;
grant select on public.blog_posts to anon,authenticated; grant insert,update,delete on public.blog_posts to authenticated;
create policy "Public can read published blog posts" on public.blog_posts for select to anon,authenticated using(status='published' or ((select auth.jwt())->'app_metadata'->>'role')='admin');
create policy "Admins manage blog posts" on public.blog_posts for all to authenticated using(((select auth.jwt())->'app_metadata'->>'role')='admin') with check(((select auth.jwt())->'app_metadata'->>'role')='admin');
create table if not exists public.ad_campaigns (
id uuid primary key default gen_random_uuid(), campaign_name text not null check(char_length(campaign_name) between 2 and 160),
advertiser_name text not null check(char_length(advertiser_name) between 2 and 160), image_url text not null check(image_url ~ '^https?://'),
destination_url text not null check(destination_url ~ '^https?://'), placement text not null check(placement in ('home_hero','home_between_sections','directory_sidebar','search_results','blog_sidebar','blog_inline','site_footer')),
status text not null default 'draft' check(status in ('draft','active','paused','ended')), starts_at timestamptz, ends_at timestamptz, alt_text text not null default '',
created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
check(starts_at is null or ends_at is null or ends_at>starts_at));
create index if not exists ad_campaigns_placement_status_idx on public.ad_campaigns(placement,status,starts_at,ends_at);
alter table public.ad_campaigns enable row level security;
grant select on public.ad_campaigns to anon,authenticated; grant insert,update,delete on public.ad_campaigns to authenticated;
create policy "Public can read active ads" on public.ad_campaigns for select to anon,authenticated using((status='active' and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>now())) or ((select auth.jwt())->'app_metadata'->>'role')='admin');
create policy "Admins manage ad campaigns" on public.ad_campaigns for all to authenticated using(((select auth.jwt())->'app_metadata'->>'role')='admin') with check(((select auth.jwt())->'app_metadata'->>'role')='admin');