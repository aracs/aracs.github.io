# ARACS KIT

Four ARACS apps in one local-first workspace: **Facture Suite**, **MoneyFlow**, **Vision Pro**, and **WorkSuite Pro**. Everything (logo, images, fonts, vendor libraries, app pages) is stored locally in this folder — no external CDN or image host is required.

## Deploy to GitHub Pages

1. Push the contents of this folder to a GitHub repository (root, not inside a subfolder).
2. In the repository: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)` → Save**.
3. `.nojekyll` is already included so all `assets/` and `apps/` files are served as-is.

## Social sharing preview (Open Graph / Twitter card)

`assets/social-share.png` (1200×630) is the branded share image. `index.html` already points `og:image`, `og:image:secure_url`, and `twitter:image` at it and upgrades those tags to absolute URLs at runtime.

Some crawlers (WhatsApp, Facebook, LinkedIn, X/Twitter) do **not** execute JavaScript and require a hard-coded **absolute** `https://` URL in the OG tags. Once you know your GitHub Pages URL, bake it in with:

```powershell
python set-share-url.py https://YOUR_USERNAME.github.io/YOUR_REPO
```

(For a root/user site, omit the repo name.) This rewrites the OG/Twitter image tags to absolute URLs so previews load everywhere. Re-run it if you move to a different domain.

You can test your link preview at:
- https://developers.facebook.com/tools/debug/
- https://discord.com/developers/tools/embed-preview
- https://cards-dev.twitter.com/validator

## Structure

- `index.html` — launcher, home dashboard, stats, tab bar
- `apps/*.html` — the four standalone apps
- `assets/aracs-logo.png` — ARACS Technologies logo
- `assets/social-share.png` — social share preview image
- `assets/img/vision-placeholder.svg` — local fallback image for Vision Pro
- `assets/vendor/` — Tailwind, Lucide, Quill, html2pdf, QRCode, LocalForage, Sortable
- `assets/fonts/`, `assets/poppins.css`, `assets/inter.css` — local web fonts
- `manifest.webmanifest` — PWA manifest
