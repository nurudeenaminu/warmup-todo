# Tick: to-do lists with accounts

Sign up with email and password, create, rename and delete lists, and manage items (add, edit, complete, delete, due dates with overdue highlighting, All/Open/Done filter, clear completed). Dark mode follows the device setting.

## Stack and hosting
React 18, TypeScript and Vite. Supabase (Auth and Postgres). Cloudflare Workers static assets.

Data isolation is enforced in the database with Row Level Security; see `supabase/schema.sql`.

## Run locally
Requires Node 22.

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. Under Authentication, turn off "Confirm email".
3. Copy `.env.example` to `.env` and fill in your project URL and publishable key.
4. `npm install` then `npm run dev`.

## Deploy
In Cloudflare, create a Worker from this repository. Build command `npm run build`, deploy command `npx wrangler deploy`. Add both `VITE_` values as build variables.

## Test account
Email: TODO
Password: TODO

## Known issues
- Email addresses are not verified, and there is no password reset.
- The app loads at most 1000 lists and 1000 items per user.
- Changes from another device appear after a refresh or your next change.
- Free Supabase projects can pause when idle. A daily GitHub Actions ping reduces this risk.
