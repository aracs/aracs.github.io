# ARACS FairDraw — New Year Challenge 2027

Static bilingual (Arabic/English) competition platform for GitHub Pages, powered by Supabase (Auth + Postgres + Storage + RLS).

## What’s included

- `index.html` + `assets/` — public static web app (GitHub Pages)
- `admin/` — admin sign-in page (Supabase Auth) for `admin@aracs.tech`
- `supabase/migrations/0001_init.sql` — database schema, RLS, RPCs, storage bucket
- `supabase/provision_admin.sql` — assigns `SUPER_ADMIN` role to the admin account
- `.github/workflows/pages.yml` — automatic GitHub Pages deploy on `main`

## Run locally

Serve the repo as static files (any static server):

```bash
npx serve .
```

Then open `http://localhost:3000` (or the printed URL).  
Admin page: `http://localhost:3000/admin/`

## Deploy on GitHub

1. Push this repository to GitHub.
2. In **Settings → Pages → Build and deployment**, set Source to **GitHub Actions**.
3. Push to `main` (or run the workflow manually). The site deploys automatically.

## Supabase setup (required for real data/auth)

1. Create a Supabase project.
2. In **SQL Editor**, run `supabase/migrations/0001_init.sql`.
3. In **Authentication → Users**, create the admin user:
   - Email: `admin@aracs.tech`
   - Password: `@aracstech` (set a strong password; change after first login)
   - Confirm the user (email confirmed).
4. In **SQL Editor**, run `supabase/provision_admin.sql` to grant `SUPER_ADMIN`.
5. Update Supabase values in `assets/js/config.js` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` / anon key) to match your project.
6. In **Authentication → URL Configuration**, add your GitHub Pages URL to allowed redirect URLs.

## Admin access

- Admin portal: `/admin/`
- Staff dashboard (after sign-in): `/#/staff`
- Provisioned admin: `admin@aracs.tech` / `@aracstech` (create in Supabase Auth, then run `supabase/provision_admin.sql`)

> Security note: change the default password immediately after first sign-in and enable MFA in your auth provider/policy where applicable.

## Public verification

The draw is deterministic and publicly verifiable (SHA-256 canonical list + committed drand randomness). See the in-app Verify page.
