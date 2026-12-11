# PawStay — England Pet Boarding Directory

A premium, England-wide pet boarding discovery platform built with Next.js, React, TypeScript and Supabase.

## Stack
- Next.js App Router
- React + TypeScript
- Custom responsive CSS
- Supabase PostgreSQL, Auth and Storage (Storage uploads planned)
- Supabase SSR helpers for server and browser clients

## Current phases
- Phase 1: responsive homepage and brand foundation.
- Phase 2: directory search, filters, sample provider profiles.
- Phase 3: Supabase provider-listings schema, RLS, SSR clients, and live directory reads.
- Phase 4: provider sign-up/sign-in, protected owner dashboard, and draft listing submission.
- Phase 5: admin-only listing review, verification and publication through RLS policies.
- Phase 6: responsive admin control centre, listing statistics, search and status filters, moderation actions, trusted-role checks, and security review.

## Supabase setup
1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` to the dedicated England project URL.
3. Set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from Supabase Project Settings → API Keys.
4. Never expose a service-role or secret key in any `NEXT_PUBLIC_` variable.

The live database uses `public.provider_listings`. Public visitors can read only listings with `status = 'published'` and `is_verified = true`. Owners can create and edit their own unverified drafts. Admins are recognised only through trusted Supabase Auth `app_metadata.role = 'admin'`; never use user-editable `user_metadata` for privileges.

## Admin dashboard setup
- Open `/admin` after signing in with a trusted administrator account.
- The admin page is protected both by server-side role checks and database row-level security.
- Assign the role only to the intended trusted account in Supabase Dashboard → Authentication → Users → select the user → edit **Raw App Meta Data** and set `{"role":"admin"}`.
- Save the change, then sign out and sign in again so the refreshed session contains the trusted app metadata claim.
- Never assign admin privileges through a public sign-up form, client-side code, or `user_metadata`.
- Review the step-by-step checklist in [docs/phase-6-admin-setup.md](docs/phase-6-admin-setup.md).

## Deployment
The GitHub repository is linked to Vercel. Production project: `england-pet-boarding-directory`.

## Provider accounts and submissions
Providers create an account at `/auth`, confirm their email, and use `/dashboard` to submit a listing. Administrators review submissions at `/admin`. In Supabase Authentication → URL Configuration, add `https://england-pet-boarding-directory.vercel.app/auth/callback` to the allowed redirect URLs (and `http://localhost:3000/auth/callback` for local development). Submissions remain private drafts until approved.

## Preview data
The six sample listings in `lib/providers.ts` are fictional UI examples. They are used only as a fallback when no configured live database result is available. Do not present sample listings as real businesses.

## Run locally
```bash
npm install
npm run dev
```
