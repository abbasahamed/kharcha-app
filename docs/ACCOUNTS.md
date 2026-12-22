# Accounts

Sign up, log in, password reset and backup run on the Supabase project `kharcha` (Mumbai).
Everything works offline first: screens read the phone's data, and `src/account/sync.ts` copies it in the background after someone signs up.

- Screens: `src/app/{sign-up,verify,log-in,forgot,new-password}.tsx`, shared parts in `src/components/Account.tsx`
- Rules and wording: `src/account/rules.ts`. What wins when two phones differ: `src/account/merge.ts`
- Database and privacy rules: `supabase/migrations`. Project settings: `supabase/config.toml`
- `.env` holds the project address and the publishable key. Both are safe to ship. Never add the secret key.
- Tests: `npm test`, and `npm run test:live` for the privacy rules on the real database (makes and removes its own test accounts)

## Shared trips

A trip is made on the phone and goes online when its Invite screen opens. Everyone on it keeps a full copy, so it works with no signal; `src/trips/sync.ts` sends waiting changes and fetches the others'.
People joining without an account get a guest login by themselves. Guests can only touch trips they joined with a code.
Rules and functions: `supabase/migrations/20261223000100_trips.sql`. Privacy tests: `tests/live-trips.mjs`.

## Bill reminders

Android sets them on the phone itself (`src/lib/reminders.ts`). Browsers and iPhone web apps can't, so Home shows what is due instead.

## Emails

Sent through Gmail, set in the Supabase dashboard under Authentication > Emails > SMTP settings. The app password lives only there.
Changing that Google account's password cancels the app password, so make a new one and paste it in again.

- The emails are in `supabase/templates`. After editing one, run `supabase config push`.
- Hourly limit: Authentication > Rate limits in the dashboard (30 by default with your own sender).
- To move to your own domain later, change the SMTP settings. The app needs no update.

## Google button

It says "Google isn't available yet" until Google is turned on in Supabase:

1. Google Cloud console: create an OAuth client of type "Web application" with redirect address `https://rjfnfwusizrpoaborfbp.supabase.co/auth/v1/callback`.
2. Supabase dashboard: Authentication > Sign In / Providers > Google. Paste the client ID and secret.

The app picks it up without an update.
