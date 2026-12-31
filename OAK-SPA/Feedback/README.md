# OAK Serinity SPA — Guestbook & Feedback System

Multi-file guest feedback experience for OAK Serinity SPA, with compressed souvenir photos and a private management dashboard.

## Structure

```text
Feedback/
├── index.html                  # Guest feedback form (EN / FR)
├── manifest.webmanifest        # PWA manifest — installs as "Guests"
├── sw.js                       # Offline service worker (network-first)
├── Admin/
│   ├── index.html              # Private guestbook dashboard (account sign-in required)
│   └── manifest.webmanifest    # PWA manifest — installs as "Admin"
├── assets/images/
│   ├── logo.png                # Polished Copper Tree Emblem (header & footer)
│   ├── favicon.png
│   ├── og-image.png            # 1200×630 social share card (guest form)
│   ├── og-image-admin.png      # 1200×630 social share card (admin studio)
│   └── icons/                  # PWA app icons & favicons (tree emblem + GUESTS / ADMIN label)
├── og-image.png                # Root fallback for link-preview crawlers
├── css/
│   ├── tailwind.css            # Precompiled utility styles (local, no CDN)
│   └── styles.css              # Design tokens & shared styles
├── js/
│   ├── config.js               # Connection settings, limits, ritual media
│   ├── i18n.js                 # EN / FR dictionaries (form + dashboard)
│   ├── icons.js                # Serenity faces & oak-leaf rating icons
│   ├── utils.js                # Formatting, escaping, toast, photo helpers
│   ├── photos.js               # Canvas resize + JPEG compression, sample prints
│   ├── client.js               # Connection, upload, insert, fetch, delete, live updates
│   ├── form.js                 # Guest form logic
│   └── admin.js                # Dashboard logic & sign-in
└── reference/
    └── OAK Serinity SPA — Guest Feedback Form.html   # Untouched original source
```

## Access

- **Guest form:** `/index.html` — no account needed. There is no link to the dashboard from the guest form.
- **Dashboard:** `/Admin/index.html` (e.g. `aracs.github.io/Feedback/Admin`) — enter this address directly and sign in with your authorized account to view all reflections, guest details, notes, ratings, and souvenir photos.

One-time setup: run the setup SQL provided with this project, then create an authorized account (email + password) and sign in at `/Admin`.

## How it works

- **Photo compression:** each selected image is resized on the client (longest edge ≤ 1400 px, EXIF-orientation aware) and re-encoded as a JPEG at quality 0.78 before previewing/uploading. Typical phone photos drop from 3–8 MB to ~100–300 KB.
- **Storage:** compressed JPEGs are saved under `feedback/<OAK-reference>/<photo-id>.jpg`; their public URLs, captions, dimensions, and byte sizes are stored alongside each entry.
- **Guest form (`index.html`):** refined wellness intro with photo legends, 01 Your Visit & Overall Satisfaction (rituals, 5-level feeling scale, return intent), 02 Spa Elements & Service Impressions (10 spa facility ratings + 5 service/atmosphere ratings), 03 written note & guest details, 04 Instants précieux / Precious Moments (up to 3 compressed souvenir photos with captions and dedicated photo-sharing consent), keepsake receipt, JSON inspector, and local saved reflections. No test-photo button is shown to guests. If the connection is unavailable, submissions fall back to compressed local storage.
- **Dashboard (`Admin/index.html`):** responsive workspace with Overview (6 KPIs, feeling distribution, popular rituals, detail-rating averages, 14-day activity, latest reflections), Reflections (search, rating/sort/language/date filters, showcase/photo/note chips, detail drawer, two-click delete with photo cleanup), Guest directory (grouped visit history), Souvenir gallery (lightbox with keyboard arrows and download), EN/FR toggle, JSON & CSV export, and live refresh.
- **Status:** the connection badge shows only **Connected** or **Local**.
- **Installable PWAs:** the guest form installs as **Guests** (linen icon with the tree emblem and `GUESTS` label); the dashboard installs as **Admin** (dark espresso icon with the same emblem and `ADMIN` label). Both have 192/512/maskable icons, Apple touch icons, and one network-first service worker so updates are never served from a stale cache.

## Running locally

Any static server works (ES modules require HTTP, not `file://`):

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000/index.html` for the guest form and `http://localhost:8000/Admin/` for the dashboard. Add `?lang=fr` to the dashboard URL for French.
