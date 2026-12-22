# Yaqeen — Navigate the Noise

Static web app deployed with GitHub Pages at **https://aracs.github.io/Yaqeen/**.

## Project structure

```text
index.html                     # Semantic markup + SEO / Open Graph / Twitter card meta
css/
  base.css                     # Design tokens, themes, reset, RTL overrides
  layout.css                   # Navigation, sidebar, main layout, tabs
  components.css               # Input, results, trending, modals, toasts
  responsive.css               # Mobile / tablet breakpoints
js/
  config.js                    # Config, state, DOM refs, i18n dictionary, country data
  share.js                     # Toasts, share links, verdict card PNG export
  trending.js                  # Trending Radar and comments
  auth.js                      # Language, theme, login and profile settings
  history.js                   # History list, menus, downloads and danger dialogs
  analysis.js                  # Attachments, recording, analysis, app bootstrap
assets/
  yaqeen-logo.png              # Brand logo (downloaded locally, no external host)
  favicon.png                  # 64x64 browser icon
  apple-touch-icon.png         # 180x180 iOS icon
  og-image.png                 # 1200x630 social sharing preview
scripts/
  generate_og_image.py         # Regenerate OG image + icons from the logo (Pillow)
.github/workflows/deploy.yml   # GitHub Pages deployment workflow
.nojekyll                      # Serve files verbatim (no Jekyll processing)
```

## Deploy to `aracs.github.io/Yaqeen`

1. Create a public GitHub repository named **`Yaqeen`** under the `aracs` account.
2. Push this folder's contents to the repository root on `main`:
   ```bash
   git init
   git add .
   git commit -m "Deploy Yaqeen"
   git branch -M main
   git remote add origin https://github.com/aracs/Yaqeen.git
   git push -u origin main
   ```
3. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. The `Deploy to GitHub Pages` workflow runs automatically on every push to `main` and publishes to `https://aracs.github.io/Yaqeen/`.

> All asset references are relative (`css/...`, `js/...`, `assets/...`), so the site works under the `/Yaqeen/` subpath. Open Graph and Twitter image URLs are absolute (`https://aracs.github.io/Yaqeen/assets/og-image.png`) because social crawlers require a full URL.

## Verify social preview

Once deployed, check the Open Graph preview with:

- Facebook Sharing Debugger: https://developers.facebook.com/tools/debug/ (enter the URL, click **Scrape Again**)
- LinkedIn Post Inspector: https://www.linkedin.com/post-inspector/
- X Card Validator: https://cards-dev.twitter.com/validator
- WhatsApp: send `https://aracs.github.io/Yaqeen/` to yourself and confirm the image appears

Social platforms cache previews; use "Scrape Again" / "Re-scrape" after updating `assets/og-image.png`.

## Regenerate the sharing image

```bash
pip install Pillow
python scripts/generate_og_image.py --fonts path/to/fonts
```

Fonts: Playfair Display and IBM Plex Mono (falls back to system serif/mono fonts if not supplied).
