# Douroob — GitHub Pages

Site: `https://aracs.github.io/Douroob/`

The root `index.html` immediately redirects to the main landing page in `DouroobLinks/`.

## Structure

```text
.
├── index.html                    # Redirect -> DouroobLinks/index.html
├── DouroobLinks/                 # Main landing page ("opens first")
│   ├── index.html
│   ├── css/styles.css
│   └── js/
│       ├── tailwind-config.js
│       └── app.js
├── assets/                       # Shared media, separated by app
│   ├── DouroobLinks/             # Landing page images
│   │   ├── Douroob.png
│   │   ├── ministry-of-youth.png
│   │   ├── ministry.jpg
│   │   ├── dzyl.png
│   │   └── dzyl.jpg
│   ├── DourooBot/                # DourooBot images
│   │   ├── logo.png
│   │   └── logo-welcome.png
│   ├── DouroobAPP/               # Douroob App images
│   │   ├── logo.png
│   │   └── cubes.png
│   ├── ppt/                      # Pitch deck images
│   │   └── Douroob.png
│   ├── fontawesome/              # Self-hosted Font Awesome 6.5.1 icons
│   │   ├── css/all.min.css
│   │   └── webfonts/*
│   ├── lucide/                   # Self-hosted Lucide icons (charts)
│   │   └── lucide.min.js
│   └── og/                       # Shared social sharing (Open Graph) image
│       └── Douroob-og.png        # 1200x630 — logo + "Douroob" only
├── DourooBot/                    # DourooBot app (linked from landing page)
│   ├── index.html
│   ├── manifest.webmanifest
│   ├── css/
│   ├── js/
│   └── *.txt
├── DouroobAPP/                   # Douroob App (linked from landing page)
│   ├── index.html
│   ├── css/styles.css
│   └── js/
├── ppt/                          # Pitch deck (linked from landing page)
│   └── index.html                # Single-page deck
├── charts/                       # Planning charts
│   ├── Gantt/                    # Gantt roadmap / timeline chart (linked from landing page)
│   │   ├── index.html
│   │   ├── css/styles.css
│   │   └── js/app.js
│   ├── Ichikawa/                 # Ishikawa (fishbone) cause-and-effect diagram
│   │   ├── index.html
│   │   ├── css/styles.css
│   │   └── js/app.js
│   └── Kanban/                   # Kanban board (To Do / Doing / Done)
│       ├── index.html
│       ├── css/styles.css
│       └── js/app.js
├── .github/workflows/deploy.yml
└── .nojekyll
```

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository named `Douroob`.
2. Push to `main`.
3. In GitHub: **Settings → Pages → Source: GitHub Actions**.
4. The included workflow publishes the site automatically.

If you prefer no Actions: **Settings → Pages → Deploy from a branch → main / root**.

## Links from the landing page

```html
https://aracs.github.io/Douroob/DourooBot/index.html
https://aracs.github.io/Douroob/DouroobAPP/index.html
https://aracs.github.io/Douroob/ppt/index.html
https://aracs.github.io/Douroob/charts/Gantt/index.html
https://aracs.github.io/Douroob/charts/Ichikawa/index.html
https://aracs.github.io/Douroob/charts/Kanban/index.html
```

## Icons & fonts

Font Awesome (`assets/fontawesome/`) and Lucide (`assets/lucide/`) are served locally, so icons render even if external CDNs are blocked. Existing pages still load Tailwind CSS and Google Fonts from their CDNs.

## Social sharing preview

Every HTML page uses the same minimal sharing image:
`https://aracs.github.io/Douroob/assets/og/Douroob-og.png` (1200×630 PNG, logo + "Douroob" only), via absolute `og:image` / `twitter:image` tags and `twitter:card=summary_large_image`. Absolute HTTPS URLs are required so WhatsApp, Telegram, Facebook, X, LinkedIn, etc. display the preview. After pushing to GitHub Pages, clear any platform link-preview cache (e.g. WhatsApp's cached preview) if an old image still appears.

To add another app later:

1. Create a folder, for example `gantt/`.
2. Put its `index.html` inside it.
3. If it needs images, create `assets/gantt/` and reference files as `../assets/gantt/file.png`.
4. In `DouroobLinks/index.html`, point a button to `../gantt/index.html`.

## Important security note

`DourooBot/js/config.js` contains a Groq API key. GitHub Pages is static and public, so anything committed there is visible to everyone. Remove/rotate it or move it to a backend before making the repo public. The landing page and pitch deck work without it; only DourooBot's live AI calls need it.
