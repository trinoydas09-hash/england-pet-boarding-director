# Phase 6 — Admin dashboard setup and verification

## Current implementation

The PawStay admin control centre is available at `/admin` and includes:

- Server-side authentication and trusted `app_metadata.role === "admin"` authorization.
- Summary counts for all, draft, published-and-verified, and suspended provider listings.
- Search across business name, town, county, postcode area, and contact email.
- Status filters for all, draft, published, and suspended listings.
- Listing details and moderation actions to verify/publish or suspend.
- Revalidation of the admin and public search paths after a moderation decision.
- Responsive styling and no-index metadata.

The database applies row-level security. Public visitors can only select published and verified listings. Owners can access their own records. Trusted admins can review all submissions and moderate them.

## One-time administrator setup

Admin privileges are deliberately not self-service. A trusted project owner must assign the role to the intended account.

1. Create the intended administrator account through the normal PawStay sign-up flow and complete email confirmation.
2. In Supabase Dashboard, open **Authentication → Users** and select that exact account.
3. Edit **Raw App Meta Data** (not User Metadata) and set the JSON object to:

   ```json
   {
     "role": "admin"
   }
   ```

4. Save the user record.
5. Sign out of PawStay and sign back in to refresh the authentication session.
6. Open `https://england-pet-boarding-directory.vercel.app/admin`.

Do not grant this role to an account unless its owner is trusted to administer the directory. Never expose a service-role key or place privileged role assignment in client-side code.

## Verification checklist

- [ ] Unauthenticated visit to `/admin` redirects to `/auth`.
- [ ] Authenticated non-admin visit to `/admin` is denied.
- [ ] Trusted admin can open the admin dashboard.
- [ ] Dashboard counts match the live `provider_listings` table.
- [ ] Search and status filters return the expected listings.
- [ ] Publishing a reviewed listing sets `status = 'published'` and `is_verified = true`.
- [ ] Suspending a listing sets `status = 'suspended'` and `is_verified = false`.
- [ ] A public visitor cannot read draft or suspended records.
- [ ] An owner cannot moderate another provider's listing or publish their own draft.
- [ ] Public search reflects moderation changes after revalidation.

## Live project notes

At the last implementation check, the production deployment for the Phase 6 dashboard was READY. The live database contained zero provider listings and zero users with the trusted admin role. Therefore, the code and deployment are in place, but a real admin login and end-to-end moderation test still require the project owner to create/choose the intended admin account and assign its trusted role.
