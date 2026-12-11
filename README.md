# PawStay — England Pet Boarding Directory

A premium, responsive directory experience for discovering pet boarding services across England.

## Current foundation

- Next.js App Router with TypeScript
- React
- Responsive custom CSS design system
- Initial homepage and discovery entry points
- Search form UI (search results route is a later phase)
- No provider listings are represented as verified or currently available

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Environment

Supabase has not yet been connected. When integration is implemented, add environment variables locally and in the deployment provider. Never commit secrets or expose a service-role key in browser code.

Expected public variables will be documented when the Supabase client is added.

## Planned phases

1. Homepage and brand foundation
2. Search results, filters and provider detail pages
3. Supabase schema, authentication and row-level security
4. Provider onboarding and owner dashboard
5. Admin moderation and listing verification
6. SEO, accessibility, performance and deployment

## Data integrity

The initial interface contains location discovery links only. It does not claim that any pet boarding provider is verified, endorsed, available or listed. Real provider data must be sourced and reviewed before publication.

## Licensing

Use original, licensed or explicitly permitted imagery and content. Do not copy competitor listings or photographs.

## Phase 2 — Search and provider profile preview

- Search route at `/search` with location, pet type, service and price sorting filters.
- Provider profile route at `/providers/[slug]`.
- Preview records live in `lib/providers.ts` and are deliberately fictional.
- Every preview listing is visibly labelled as sample data; no business, verification, availability or booking claims are made.
- Search and profile pages are presentation and filtering previews. Supabase-backed live listings, owner enquiries and admin verification are planned for later phases.


## Phase 3 — Supabase backend foundation

- Added pinned `@supabase/ssr@0.12.7` and `@supabase/supabase-js@2.120.0` dependencies.
- Added cookie-aware server and browser client helpers.
- Added `supabase/schema.sql` as a reviewed starter schema; it is not applied to any remote project.
- Public queries return only published and administrator-verified listings. Owners can manage their own records, while moderation fields are excluded from owner column grants.
- Search and profile pages read approved database listings when environment variables are configured; fictional preview records remain as a local fallback.
- Copy `.env.example` to `.env.local` and supply the URL and publishable key from a dedicated PawStay Supabase project.
- No existing Supabase project was modified. A dedicated PawStay project still needs to be selected/created before live database verification.
