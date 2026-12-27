# Aracs PRO T♾️LS — 100% Local Web Tools

All-in-one offline browser toolbox for PDF, image, video, audio, text, developer, generator, data-conversion, and privacy tasks. Everything runs locally in the browser — no uploads, no servers.

Live site: **https://aracs.github.io/Tools**

## Project structure

```
.
├── index.html          # Main app (dashboard + all tool panels)
├── style.css           # Styles and light/dark themes
├── app.js              # All tool logic, search, favorites, history, PWA registration
├── sw.js               # Service worker for offline caching
├── manifest.json       # PWA manifest
├── standalone.html     # Optional single-file build (inlines CSS + app.js)
├── assets/             # Locally hosted ARACS TECH logo, icons/favicons, og-image.jpg (social share thumbnail)
└── vendor/             # Locally hosted PDF libraries (no CDN needed)
    ├── pdf-lib.min.js
    ├── pdf.min.js
    └── pdf.worker.min.js
```

All asset paths are relative (`./...`), so the app works both at the domain root and under a GitHub Pages subpath like `/Tools/`. `.nojekyll` prevents Jekyll from interfering with static files.

## Deploy to GitHub Pages (aracs.github.io/Tools)

1. Create a GitHub repository named **`Tools`** under the **`aracs`** account (public).
2. In this folder, initialize git and push to `main`:

```powershell
git init
git add .
git commit -m "Initial commit: Aracs PRO Tools"
git branch -M main
git remote add origin https://github.com/aracs/Tools.git
git push -u origin main
```

3. In the repo on GitHub: **Settings → Pages → Build and deployment**
   - **Source:** `Deploy from a branch`
   - **Branch:** `main`, folder: `/ (root)`
   - Click **Save**.
4. After a minute, open **https://aracs.github.io/Tools**.

## Installable PWA

The app is installable on Android (Chrome), iPhone/iPad (Safari → Add to Home Screen), and desktop (Chrome/Edge). It ships with `manifest.json`, an offline service worker (`sw.js`), maskable app icons, and a compact install button in the header when the browser supports install prompts. Install requires HTTPS (GitHub Pages provides it) or `localhost`.

Social sharing thumbnails use `assets/og-image.jpg` (1200×630) via Open Graph and Twitter Card meta tags with the absolute URL `https://aracs.github.io/Tools/assets/og-image.jpg`. Once Pages is live, sharing the link on WhatsApp, Facebook, X, Discord, LinkedIn, or Telegram will show the thumbnail. (Some platforms cache previews; use their debugger/refresh tool if you shared the link before deploying.)

To update later: `git add . && git commit -m "Update" && git push`.
Bump `CACHE_NAME` in `sw.js` when deploying significant changes so returning visitors get the new version immediately.

## Local preview

```powershell
npx serve .
# or
python -m http.server 8080
```

Then open `http://localhost:8080`. A local server is recommended (the service worker and PDF worker require HTTP, not `file://`).

## Credits

- [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1 and [PDF.js](https://mozilla.github.io/pdf.js/) 3.11.174 are vendored locally under `vendor/` (MIT / Apache-2.0).
- ARACS TECH logo is hosted locally under `assets/`.
