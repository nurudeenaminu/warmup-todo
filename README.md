# Tick

Built by **Group 69**.

A focused to-do list app with private accounts, built so your lists follow you across devices.

**Live app:** https://warmup-todo.pages.dev

## Try it

| Username | Password |
|---|---|
| `judge` | `TickDemo-4821` |

This is a shared demo account. Please do not store anything private in it.

## Features

- Sign up and log in with a username or an email address, or continue with Google or GitHub. Sessions survive page refreshes.
- Create, rename and delete lists, with a confirmation before a list is removed.
- Add, edit, complete and delete items. Completed items are struck through and moved to the bottom.
- Open counts and a progress bar on every list.
- Share a list with another user. They can view and change its items; only the owner can rename, delete or share it.
- A built-in "How it works" walkthrough.
- Due dates with overdue highlighting.
- All, Open and Done filters, plus "Clear completed".
- Undo for a deleted item.
- Drag items to reorder them, or focus the grip and use the arrow keys.
- Light and dark themes with a toggle that remembers your choice, a phone friendly layout, labelled icon buttons and visible keyboard focus.

## Security

- **Isolation lives in the database.** Row Level Security limits every read and write to the owner and the people the owner has shared a list with. A composite foreign key stops an item from being attached to another user's list. See [`supabase/schema.sql`](supabase/schema.sql).
- **Passwords** are hashed by Supabase Auth and never stored by this app.
- **Secrets** stay out of the repository. The browser uses only the publishable key, supplied at build time.
- **Transport and headers:** HTTPS only, with a Content Security Policy in [`public/_headers`](public/_headers).

## Stack

| Layer | Choice |
|---|---|
| Interface | React 18, TypeScript, Vite |
| Accounts and data | Supabase (Auth, Postgres) |
| Hosting | Cloudflare Pages, redeployed on every push to `main` |
| Automation | GitHub Actions: build, two-user security tests and a daily database ping |

## Run it locally

You need Node 22 and a Supabase project.

1. Run `supabase/schema.sql`, then `supabase/sharing.sql`, in the Supabase SQL editor.
2. In Authentication settings, turn off **Confirm email**.
3. Copy `.env.example` to `.env` and add your project URL and publishable key.

For GitHub and Google sign-in, create an OAuth app (GitHub) or OAuth client (Google Cloud) with the callback URL `https://YOUR-PROJECT.supabase.co/auth/v1/callback`, enable each provider in Supabase with its client ID and secret, and add your app addresses to the Supabase redirect URLs.

4. Run `npm install`, then `npm run dev`.

To deploy your own copy, create a Cloudflare Pages project with build command `npm run build`, output directory `dist` and both variables from `.env`. Replace the Supabase address in `public/_headers` with yours.

## Known issues

- Email addresses are not verified and there is no password reset. Username accounts have no recovery route.
- Because addresses are unverified, someone could register an email they do not own, and a later Google or GitHub sign-in with that address may join the same account.
- Up to 1000 lists and 1000 items are loaded per user.
- Changes made on another device appear after a refresh or your next change.
- Open and done items are reordered within their own groups.
- Free Supabase projects can pause when idle. The daily ping reduces that risk.
- There are no automated browser tests yet. Each security test run leaves two empty test users in the database.

## Tests

`npm test` creates two users against the live Supabase project and checks that neither signed-out visitors nor another user can read or change the first user's data. It needs Node 22.9 or newer and the values in `.env`.
