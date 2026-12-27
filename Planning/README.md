# ARACS Planning

**Live:** https://aracs.github.io/Planning/  
**Share image:** https://aracs.github.io/Planning/og-image.png

A single-page, installable planning app for 100 numbered ARACS video ideas with Algerian Darija voice-over scripts, visual direction and a publishing queue. The interface is English; the scripts are Darija. Everything (fonts, illustrations, data) is bundled inside `index.html`, and progress is saved locally in the browser.

## File layout

| Path | Purpose |
| --- | --- |
| `index.html` | The entire app, plus Open Graph / Twitter card meta tags |
| `og-image.png` | 1200×630 social sharing preview image |
| `manifest.webmanifest` | PWA install metadata (icons under `assets/icons/`) |
| `sw.js` | Offline cache for the app, manifest, share image and icons |
| `assets/icons/icon-180.png` | Apple touch icon |
| `assets/icons/icon-192.png`, `icon-512.png` | PWA install icons |
| `downloads/ARACS-100-Darija-Scripts.txt` | All 100 voice-over scripts as plain text |
| `downloads/ARACS-Planning-PWA.zip` | Downloadable offline package of the site |
| `README.txt` | In-app user guide |

All links in the app, manifest, service worker and share metadata are relative to the site root or absolute to `https://aracs.github.io/Planning/`, so nothing needs editing when you publish.

## Publishing on GitHub Pages

1. Create a public GitHub repository named **`Planning`** under the `aracs` account.
2. Upload the **contents of this folder** (not the enclosing `Planning` folder itself) to the repository root and commit: `index.html`, `og-image.png`, `manifest.webmanifest`, `sw.js`, `README.md`, `README.txt`, `assets/`, `downloads/`.
3. In the repository, go to **Settings → Pages → Build and deployment**, set **Source: Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. Wait a minute, then open `https://aracs.github.io/Planning/` online and refresh once so the service worker caches the files. Reopen offline to verify.

## How link previews work

`index.html` contains static `og:title`, `og:description`, `og:url`, `og:image` (1200×630 PNG, absolute HTTPS URL), and `twitter:card=summary_large_image` tags. GitHub Pages serves the files as-is, so no server configuration or plugin is needed. When you share the link in WhatsApp, Facebook, LinkedIn, X, Discord or iMessage, the crawler fetches `og-image.png` from the absolute URL above.

After the first share, some platforms cache the preview. To force a refresh later:

- Facebook / Instagram: https://developers.facebook.com/tools/debug/ → **Scrape Again**
- LinkedIn: https://www.linkedin.com/post-inspector/
- X: https://cards-dev.twitter.com/validator

If a preview is missing, check that `https://aracs.github.io/Planning/og-image.png` opens directly in a browser and that the repository is public.

## Using the app

See `README.txt` for queue, search, editing, backup/restore and install instructions.
