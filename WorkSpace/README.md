# ARACS KIT

Four ARACS apps in one local-first workspace: **Facture Suite**, **MoneyFlow**, **Vision Pro**, and **WorkSuite Pro**. Everything (logo, images, fonts, vendor libraries, app pages) is stored locally in this folder — no external CDN or image host is required.

Live URL: https://aracs.tech/WorkSpace/

## Deploy to GitHub Pages

1. Push the contents of this folder to the GitHub Pages source (currently `/WorkSpace` on the root/user site).
2. In the repository: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)` → Save**.
3. `.nojekyll` is included so all `assets/` and `apps/` files are served as-is.

## Social sharing preview

`assets/social-share.png` (1200×630) is the branded share image. `index.html` has static absolute `og:image`, `og:image:secure_url`, and `twitter:image` tags pointing to `https://aracs.tech/WorkSpace/assets/social-share.png`, and updates `og:url` / canonical to the current URL at runtime. Crawlers that do not run JavaScript still see the baked absolute image URL.

## Structure

- `index.html` — launcher, home dashboard, stats, tab bar
- `apps/*.html` — the four standalone apps
- `assets/aracs-logo.png` — ARACS Technologies logo
- `assets/social-share.png` — social share preview image
- `assets/img/vision-placeholder.svg` — local fallback image for Vision Pro
- `assets/vendor/` — Tailwind, Lucide, Quill, html2pdf, QRCode, LocalForage, Sortable
- `assets/fonts/`, `assets/poppins.css`, `assets/inter.css` — local web fonts
- `manifest.webmanifest` — PWA manifest
