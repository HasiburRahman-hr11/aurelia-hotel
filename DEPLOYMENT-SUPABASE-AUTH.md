# AURELIA: Supabase authentication deployment

This update routes production signup, login, profile lookup, and profile updates through Supabase Auth and the `profiles` / `user_roles` tables. Local development continues to use the JSON store when Supabase credentials are absent.

## Required Vercel environment variables

Set these for Production (and Preview if you use preview deployments):

- `SUPABASE_URL` = the Supabase **Project URL**, e.g. `https://YOUR_PROJECT_REF.supabase.co`
- `SUPABASE_ANON_KEY` = the Supabase publishable/anon key
- `SUPABASE_SERVICE_ROLE_KEY` = the Supabase secret/service-role key (server-only)
- `APP_URL` = your deployed site URL, e.g. `https://aurelia-hotel-kappa.vercel.app`
- `AURELIA_SESSION_SECRET` = a long random value generated with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

For compatibility, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are also accepted, but the non-public names above are preferred because these keys are only used server-side in this project.

Never prefix the service-role/secret key with `NEXT_PUBLIC_`.

## Database requirements

The migration `supabase/migrations/001_initial_schema.sql` must have been applied. It creates `auth.users`-referencing `profiles` and `user_roles` tables used by this implementation.

New signups are created as confirmed Supabase Auth users, get a `profiles` row, and receive only the `guest` role. Admin access must be assigned separately by a trusted administrator.

## Deploy

1. Replace the source files in your GitHub repository with this ZIP's contents.
2. Confirm the required environment variables are set in Vercel.
3. Commit and push the changes.
4. Test a new signup, then log in with that account.

Existing users stored only in `.aurelia-local-db.json` are not automatically migrated. They need to be recreated in Supabase Auth or migrated through a separate controlled process.

## Scope

This update removes local JSON filesystem access from production authentication/profile flows. Other repository features in the current codebase (including booking writes, booking history, admin statistics, guest summaries, and payment persistence) still contain local-store code and need a separate Supabase migration before the entire application is production-ready.
