# PawStay — England Pet Boarding Directory

A premium, England-wide pet boarding discovery platform built with Next.js, React, TypeScript and Supabase.

## Stack
- Next.js App Router
- React + TypeScript
- Custom responsive CSS
- Supabase PostgreSQL, Auth and Storage (planned)
- Supabase SSR helpers for server and browser clients

## Current phases
- Phase 1: responsive homepage and brand foundation.
- Phase 2: directory search, filters, sample provider profiles.
- Phase 3: Supabase provider-listings schema, RLS, SSR clients, and live directory reads.

## Supabase setup
1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` to the dedicated England project URL.
3. Set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from Supabase Project Settings → API Keys.
4. Never expose a service-role or secret key in any `NEXT_PUBLIC_` variable.

The database schema is in `supabase/schema.sql` and has been applied to the dedicated England Supabase project. Public users can read only listings with `status = 'published'` and `is_verified = true`. Owners can manage their own listings under RLS, while verification and publication are reserved for trusted moderation workflows.

## Preview data
The six sample listings in `lib/providers.ts` are fictional UI examples. They are used only as a fallback until approved real provider listings exist in the database. Do not present sample listings as real businesses.

## Run locally
```bash
npm install
npm run dev
```
