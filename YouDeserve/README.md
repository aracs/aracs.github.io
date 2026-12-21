# أنت تستحق — YouDeserve (Souk Ahras)

Static website for the "YouDeserve / أنت تستحق" initiative (DZ Young Leaders caravan, Souk Ahras), plus an admin dashboard.

## Live URLs (GitHub Pages)

- Public site: `https://<your-github-username>.github.io/YouDeserve/`
- Admin dashboard: `https://<your-github-username>.github.io/YouDeserve/Dashboard/`

> The dashboard is protected by **Supabase Auth** (email + password). Only authenticated users can access it (and you can optionally restrict to specific emails in `assets/js/config.js`).

## Project structure

```text
.
├── index.html                 # Public landing page (Arabic, RTL)
├── Dashboard/
│   └── index.html             # Admin dashboard (login + activity log)
├── assets/
│   ├── css/                   # (reserved for extracted styles)
│   ├── js/
│   │   └── config.js          # Supabase public config (URL + anon key + adminEmails)
│   ├── images/
│   │   ├── logos/             # Brand + club logos (downloaded locally)
│   │   └── gallery/           # Gallery images (downloaded locally)
│   ├── video/
│   │   └── hero.mp4           # Hero background video (downloaded locally)
│   └── vendor/                # Local vendor libs (Tailwind CDN build, GSAP, Supabase, Chart.js)
├── supabase/
│   └── schema.sql             # SQL for activity log + admin_notes + RLS examples
├── you_deserve.html           # Original source file (kept for reference)
└── you_deserve_Dashboard.html # Original source file (kept for reference)
```

## Supabase setup

1. Open your Supabase project → **SQL Editor** and run `supabase/schema.sql`.
2. Create admin users: **Authentication → Users → Add user** (email + password).
3. (Optional) Restrict dashboard to specific admins by listing emails in `assets/js/config.js`:

```js
window.YD_CONFIG = {
  supabaseUrl: 'https://<project>.supabase.co',
  supabaseAnonKey: '<anon-key>',
  adminEmails: ['admin@example.com'] // empty = any authenticated user
};
```

### Tables used
- `registrations` — public registration form submissions (public site inserts; dashboard reads/updates/deletes)
- `quiz_submissions` — personality quiz submissions (public site inserts; dashboard reads/deletes)
- `activity_logs` — admin activity log (dashboard inserts/reads; created by `supabase/schema.sql`)

> Important: the public site uses the **anon** key, so your RLS policies must allow anonymous `INSERT` on `registrations` and `quiz_submissions`, while keeping `SELECT/UPDATE/DELETE` for authenticated admins only. See the commented examples in `supabase/schema.sql`.

## Local preview

Because this is a static site, you can serve it locally with any static server:

```bash
# Python
python -m http.server 8000
# then open http://localhost:8000/
```

## Deploy to GitHub Pages

1. Push this folder to a GitHub repo (e.g. `YouDeserve`).
2. In GitHub: **Settings → Pages → Build and deployment**.
3. Source: **Deploy from a branch** → `main` / `/ (root)`.
4. Your site will be available at `https://<username>.github.io/YouDeserve/` and the dashboard at `https://<username>.github.io/YouDeserve/Dashboard/`.

## Notes

- Media (logos, gallery images, hero video) and vendor JS libraries are downloaded locally under `assets/` so the site works on GitHub Pages without external file hosts.
- Google Fonts are still loaded from `fonts.googleapis.com` (for the Arabic typography). If you need fully-offline/fonts-self-hosted, download the font files and update the `<link>` tags.
- The original single-file sources are kept (`you_deserve.html`, `you_deserve_Dashboard.html`) for reference; the deployable pages are `index.html` and `Dashboard/index.html`.
