# PawStay administrator account setup

PawStay intentionally has no public administrator registration. An administrator role must be assigned by a trusted project owner in the Supabase Dashboard.

## Create the account

1. Open the live PawStay site and visit `/auth`.
2. Register with the intended administrator email and a strong, unique password.
3. Complete the email confirmation step.
4. Open the England Supabase project: https://supabase.com/dashboard/project/rxdmozyigkknvkthnbby/auth/users
5. Select the confirmed user in Authentication → Users.
6. In the user's **Raw App Meta Data** editor, set the JSON to:

```json
{"role":"admin"}
```

7. Save the change, then sign out of PawStay and sign in again so the refreshed session contains the trusted role claim.
8. Visit `/admin/login` and sign in. The admin dashboard should open.

## Security rules

- Assign the role only to a person who is authorised to administer PawStay.
- Use **App Metadata**, never User Metadata. User Metadata is user-editable and must not be used for authorisation.
- Never place a Supabase service-role key in browser code, public environment variables, GitHub, or chat.
- Do not create a shared administrator login. Each administrator should have an individual account.
- Remove administrator access promptly when a person no longer needs it by changing their trusted App Metadata role and requiring a fresh sign-in.

## First-launch checks

- Confirm the admin can open `/admin`, `/admin/businesses`, `/admin/providers`, `/admin/payments`, `/admin/plans`, and `/admin/subscriptions`.
- Confirm a normal provider account is redirected away from all admin routes.
- Test moderation only with a real business record and genuine evidence. Never approve a demo or invented business as real.
