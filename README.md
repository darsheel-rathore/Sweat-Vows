# Sweat & Vows

Mobile-first weight + body-measurement tracker for two people. Next.js 14, Clerk login, Supabase.

## Setup (one time)

1. **Supabase**: create a new project, run `supabase/schema.sql` in the SQL editor.
2. **Clerk**: create a new application.
   - Turn on Google (or email) sign-in. Turn on MFA (authenticator app / passkey).
   - **Restrictions -> Sign-up mode: Restricted** (or Allowlist both emails) so strangers can't create accounts.
   - Both of you sign in once, then in Clerk **Users -> your user -> Public metadata** set:
     - you: `{ "role": "admin" }`
     - her: `{ "role": "member" }`
   - Anyone signed in without a role only sees "Not approved yet".
3. `copy .env.example .env.local` and fill in the 4 keys.
4. `npm install`, `npm run dev`. Deploy to Vercel with the same env vars.
5. Phones: iPhone Safari -> Share -> Add to Home Screen. Android Chrome -> Install app.

## Roles

- **member**: sees everyone's data, logs and edits only their own entries and profile.
- **admin**: everything above for anyone, plus sets the wedding date.

## Notes

- Every page and server action calls `gate()` (`lib/auth.ts`); the layout is not a security boundary.
- Supabase tables have RLS on with no policies, so the public key can read nothing. Only the server's service-role key is used.
- Measurement "good direction" colours live in `lib/measures.ts`.
