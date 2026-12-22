# DourooBot (Douroob / دروبوت)

Static web app for **DourooBot** — the AI workspace for NeoChip Club / DZ Young Leaders.

This folder is organized so it can be hosted directly on **GitHub Pages**.

## Project structure

```text
.
├── index.html                 # Main app page (clean HTML, references separated files)
├── manifest.webmanifest       # PWA manifest
├── css/
│   └── styles.css             # All app styles (extracted from the original file)
├── js/
│   ├── config.js              # API keys & runtime config (SEPARATED)
│   ├── config.example.js      # Safe template (no real key)
│   ├── douroob-knowledge.js   # Authoritative Douroob concept used in AI system prompt
│   ├── tailwind-config.js     # Tailwind CDN theme/config
│   └── app.js                 # App logic (chat, voice, sessions, UI)
├── ../assets/DourooBot/
│   ├── logo.png               # Main logo (local)
│   └── logo-welcome.png       # Welcome/onboarding logo (local)
└── DourooBot.original.html    # Original single-file source (backup)
```

## API / keys configuration

All API settings are separated in:

- `js/config.js` (actual config used by the app)
- `js/config.example.js` (template)

Current config keys:

- `groqApiKey` — Groq API key (used for chat + TTS)
- `groqChatModel` — chat model name
- `groqTtsModel` — TTS model name
- `groqChatUrl` / `groqTtsUrl` — API endpoints
- `defaultVoice` — default Orpheus voice

### Important security note (GitHub Pages)

GitHub Pages is **static hosting**. Any key placed in `js/config.js` will be visible to anyone who opens the site.
That means the key can be copied and abused.

Safer options for production:
1. **Backend/proxy** (recommended): frontend calls your backend, backend holds the secret key.
2. **GitHub Actions secret injection** at deploy time (better than committing, but still exposed in browser at runtime).
3. Restrict/rotate the key and monitor usage.

## Run locally

Because this is a static site, you can run it with any simple local server.

### Option A: Python
```bash
python -m http.server 8000
```
Then open: `http://localhost:8000`

### Option B: Node (if installed)
```bash
npx serve .
```

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository.
2. In GitHub: **Settings → Pages**.
3. Set source to your branch (usually `main`) and folder `/ (root)`.
4. Save. Your site will be published.

## Notes

- The original single-file version was split into `index.html`, `css/styles.css`, and `js/*` for easier maintenance.
- Logos were moved to `../assets/DourooBot/` so the project is self-contained.
- Font Awesome icons are served locally from `../assets/fontawesome/` (no external icon CDN needed).
- External runtime dependencies still loaded from CDN: Tailwind CSS, Marked, and Google Fonts.

## Douroob concept knowledge

The AI assistant uses `js/douroob-knowledge.js` as its authoritative system prompt in both Arabic and English, so DourooBot can answer accurately about Douroob, NeoChip Smart Club, and ARACS Technologies.

When editing the concept, update `js/douroob-knowledge.js` so the bot's answers stay aligned.
