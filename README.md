# Home Hub

A family hub for a touchscreen: shared calendar, chores, lists, recipes, weather, notes between two people, and push notifications. One static page on GitHub Pages, with Supabase behind it for logins, data and notifications.

## Layout

| Path | What it is |
| --- | --- |
| `public/` | The app (`index.html`), install manifest, service worker and icons. This folder is what gets deployed. |
| `supabase/schema.sql` | Tables, logins and access rules. Already applied to the live project. |
| `supabase/add-user.sql` | Adds or removes the people who can sign in. Edit the values in the SQL editor; never commit real ones. |
| `supabase/push.sql` | Push notification tables and triggers. Keys are left out on purpose. |
| `supabase/google.sql` | Google Calendar import tables and the 15-minute sync schedule. Credentials are left out. |
| `supabase/functions/push/` | The Edge Function that sends notifications. |
| `supabase/functions/google/` | The Edge Function that connects Google accounts and imports events. |
| `.github/workflows/` | Deploys `public/` to GitHub Pages. |

## Setup

1. Create a Supabase project and run `supabase/schema.sql`, then `supabase/push.sql`, then `supabase/google.sql`.
2. Put the project URL and the **anon** key in `CONFIG` at the top of the script in `public/index.html`.
3. In the repo settings, set Pages to deploy from **GitHub Actions**, then push to `main`.
4. In Supabase, open the SQL editor and run the first block of `supabase/add-user.sql` with your own email and password. This is how people get in.
5. In Supabase, go to Authentication, Sign In / Providers, and turn **off** "Allow new users to sign up". Under URL Configuration, set the **Site URL** to your Pages address.

## Who can sign in

Only people you add. Sign-ups are closed (in Supabase and in the app: `ALLOW_SIGNUP:false`, `ALLOW_DEMO:false`), nobody is approved automatically, and the data is protected by row-level security that only lets approved household members read or write anything. Someone who finds the site sees a sign-in screen and nothing else. To add your wife later, run `supabase/add-user.sql` again with her details. To remove someone, see the same file.

## Google Calendar (optional)

Built for a household that shares one Google calendar. Only one of you needs to connect.

1. In Google Cloud, create a project and enable the **Google Calendar API**.
2. Set up the OAuth consent screen (External). Add the scopes `calendar.readonly` and `calendar.events`, add yourselves as test users, and when it works, **publish** the app. In Testing mode Google expires logins after 7 days; an unverified published app shows a warning screen but works for a few users.
3. Create an **OAuth client ID** of type *Web application* with this authorized redirect URI: `https://<your-project-ref>.supabase.co/functions/v1/google/callback`
4. Run the `update google_config ...` statement from `supabase/google.sql` once in the Supabase SQL editor, with your client ID, client secret and your Pages URL.
5. In the app, open **Settings**, tap **Connect a Google account**, then pick your family calendar.

Once a calendar is picked:

- Its events show for both of you, refreshed every 15 minutes (or tap "Sync now").
- Events created, edited, moved or deleted in the hub are written to it, and edits made in the hub to its existing events are written back to Google. Everything goes through the connected account, so either of you can make changes. Multi-day events and read-only calendars stay view-only.
- Nothing is imported until you pick the calendar; the account's other calendars stay private.

The client secret and the account's refresh token are stored only in Supabase tables the API cannot read.

## What is public and what is not

Safe to be in a public repo (designed to be public):

- The Supabase project URL and the **anon** key. Row Level Security is what protects the data. Only the first two accounts are approved household members; anyone else who signs up can see nothing.
- The push **public** key (`VAPID_PUBLIC`).

Never commit:

- The Supabase **service role** key or any `sb_secret_` key.
- The push **private** key and the webhook secret. They live in the `push_config` table, which the API cannot read.
- The Google client secret and refresh tokens (they live in `google_config` and `google_accounts`).
- Any Anthropic or Cloudflare API tokens. Use GitHub repository secrets or Supabase secrets.

## Settings in `CONFIG`

`WEATHER_DEMO` shows sample weather. Set it to `false` to use real weather for the current location (Open-Meteo, no key needed). `UNIT` is `fahrenheit` or `celsius`.
