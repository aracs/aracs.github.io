# ARACS KIT

Four ARACS apps in one workspace with **live cloud sync**: **Facture Suite**, **MoneyFlow**, **Vision Pro**, and **WorkSuite Pro**. Every vendor library, font, image, logo, and the cloud-sync client is stored locally in this folder — no external CDN is required. All four apps work locally on this device and, once signed in, sync **all app data and audit logs live** across tabs and devices.

Live URL: https://aracs.github.io/WorkSpace/

## 1. Accounts & sign-in

Three workspace accounts are provisioned and email-confirmed on the connected cloud backend:

- `djaber@aracs.tech`
- `hadil@aracs.tech`
- `amani@aracs.tech`

Account passwords are **never** stored in this folder, in source files, or in audit logs.

### Sign-in flow in the browser

- Opening `index.html` (top window) while signed out shows the **Sign in to ARACS Workspace** dialog. You can dismiss it with **Continue locally without signing in** or click **Sign in** in the top-right bar at any time.
- The session is stored in `localStorage` under `aracs_cloud_auth_session` and shared across the top window and all four same-origin app iframes. Signing in or out in one tab updates all open tabs and iframes (`onAuthStateChange`, `storage` events, and `BroadcastChannel`).
- Each app header has a **Logs** button (green dot when signed in and synced) and shows the signed-in email.

## 2. Live app-data sync (all 4 apps)

Every change made by a signed-in user syncs automatically to all other signed-in tabs and devices — usually within a second via Realtime and cross-tab broadcast, with incremental polling (~3.5 s) and reconciliation on sign-in, leader promotion, and reconnect as safety nets.

To keep many open tabs/iframe windows from racing each other:
- **One sync leader per browser profile:** a single window (chosen via the Web Locks API, with automatic failover if that tab closes) owns cloud publishing, incremental pulls, and initial reconciliation. Realtime events and polling are handled only by the leader, which then broadcasts ordered state to every other window over `BroadcastChannel('aracs_data_bus_v1')`.
- **Each app window only detects its own edits:** a MoneyFlow window never marks Facture dirty from storage polling, and hidden app iframes never publish stale snapshots over newer ones. Local edits are immediately broadcast (`local-edit`) to sibling windows and the leader, which debounces and publishes to the cloud.
- **Serialized per-key applies:** snapshot reads/writes for a given key are queued per window so rapid edits and remote applies never interleave out of order.

| Sync key | App | What is synced | Backing store |
|---|---|---|---|
| `facture:doc` | Facture Suite | All 27 header/client/label/notes/tax/currency fields, schedule toggle & config, line items, categories, item presets, schedule presets, active mode tab | `localStorage['aracs_facture_doc_v1']` + live page state |
| `mf:main` | MoneyFlow | `transactions`, `budget`, `categoryBudgets` (theme stays per-device) | `localStorage['aracs_moneyflow_smart_v4']` + live `state` |
| `ws:contacts` | WorkSuite Pro | Client contacts (including interaction logs and payments) | LocalForage (`contacts_v7`) |
| `ws:projects` | WorkSuite Pro | Projects (timeline logs, payments, statuses) | LocalForage (`projects_v7`) |
| `ws:colors` | WorkSuite Pro | Category color definitions | LocalForage (`custom_colors_v2`) |
| `ws:activityTypes` | WorkSuite Pro | Custom activity types | LocalForage (`activity_types_v1`) |
| `vision:boards` | Vision Pro | Boards (never overwritten by an empty remote list) | LocalForage (`boards_v1`) |
| `vision:items` | Vision Pro | Vision items | LocalForage (`items_v1`) |

How it works:
- Snapshots are stored as rows in the cloud table `aracs_audit_logs` with `category = 'sync'` and `action = 'STATE_SNAPSHOT'`, using `storage_key = 'state:<sync key>'`. These rows **never** appear in the Logs viewer and are never stored in the audit log memory store.
- **No new database setup is needed** — data sync reuses the existing table, Realtime publication, and authenticated INSERT/SELECT policies.
- **Works before an app tab is opened:** the home window and `aracs-cloud-data.js` write directly to `localStorage` / IndexedDB via dedicated LocalForage instances, so background tabs receive and store updates even if you haven't opened that app's tab yet. When an app is open, its in-memory state and visible UI are refreshed live.
- **Facture Suite is no longer session-only:** drafts persist locally (`aracs_facture_doc_v1`), restore after the page initializes (overriding default date resets), and sync live to other devices. The home dashboard's Facture card and details panel read the saved draft.
- **Merge & loop safety:** on initial reconcile (or when a window becomes leader), remote snapshots are compared per key against explicit baselines: unpublished local edits win and are pushed to cloud, otherwise cloud state hydrates backing stores and all open app windows (even hidden iframes). Content hashes prevent remote-applied writes from re-publishing in a loop. Remote sync rows and internal storage writes are excluded from audit diff capture.

## 3. Audit logs (restricted, never auto-deleted)

Audit logs record who changed what, when, in which app, with structured **before → after** values.

**Logs are never deleted automatically.** Logs live in session memory (`core.store` — never written to `localStorage` or IndexedDB log caches) and are **persisted in the cloud** for signed-in users. Closing **Logs**, signing out, switching accounts, closing a tab, reloading, or leaving the page (`pagehide`) **only lock and hide the Logs viewer UI** — they never clear the log store. The only way logs are removed is an explicit **password-`312141` verified deletion** (single, selected, or Clear all), plus propagation of those explicit deletions to other tabs/devices.

### Access rules (strict)

1. **Sign-in required:** clicking **Logs** while signed out opens the Sign-in dialog instead. Logs are never recorded or displayed for signed-out users (except password-guarded WorkSuite log deletion actions, which do not expose the Logs viewer).
2. **Access password required on every open:** a signed-in user must also enter password `312141` each time they open **Logs**. Wrong passwords show an error, log a `LOG_ACCESS_DENIED` security event (never the password), and keep logs hidden.
3. **Re-locks without deleting on close, sign-out, or reload:**
   - Closing **Logs** (×, Escape, or close button) immediately locks the viewer, clears `view.open` / `view.unlocked` / `view.unlockUserId` and selection, empties the rendered list/footer DOM, and stops the viewer's live-sync timer. **Log filters are kept** so reopening restores them after password unlock. Reopening always requires sign-in + password `312141` again.
   - **Signing out in any tab** writes an `AUTH_SIGN_OUT` record to the cloud, revokes the local session, and immediately **locks and closes the Logs viewer UI** (without deleting any logs) in **every open tab and iframe** (via `BroadcastChannel`, session `storage` events, and `onAuthStateChange`). Account switches behave the same way: viewer locks, logs stay intact.
   - Full page reloads and page unloads do **not** wipe cloud history. On unlock and on **Sync now** / periodic pulls, `syncNow` pages through **all** non-`sync` audit rows in the cloud (1,000 rows per page, up to 25 pages / 25,000 rows) so history beyond 600 or 1,000 rows is never truncated, and never overwrites unpushed local entries (`!loc || loc.synced`).

### Advanced filtering, sorting & viewer tools

All filters combine (AND) and update instantly as you type or change a control, with an **active-filter count badge** on the **Filters** button, a **Reset filters** shortcut, and a **Reset all filters** button (also shown in the empty-results state).

- **Category chips with live counts:** **Data**, **Sign-ins** (`auth`), **Security**, **Preferences**, **All types**. Counts reflect all non-category filters, and the chips stay in sync with the Category dropdown.
- **Main toolbar filters:**
  - Full-text **Search** (matches summary, user email, app, action, category, storage key, and change details).
  - **App** (`Workspace`, `Facture Suite`, `MoneyFlow`, `Vision Pro`, `WorkSuite Pro`, plus any other app values found in loaded logs).
  - **Action** and **User** dropdowns dynamically populated from loaded logs (preserving any selected filter value even if no current row matches it).
  - **Time range:** All time, Last 15 min, Last hour, Last 24 hours, Last 7 days, Last 30 days, or **Custom dates…** (opens the advanced panel and focuses the From field).
  - **Sort order:** Newest first, Oldest first, By user A–Z, or By app A–Z (ties broken newest-first).
- **Advanced Filters panel (collapsible):**
  - **Category / log type** dropdown (`data`, `all`, `security`, `auth`, `preference`).
  - **From / To date & time** (`datetime-local`) — setting either switches time range to Custom; leaving Custom clears both.
  - **Field / storage key** filter (matches `storage_key`, `details.target`, or individual changed field names).
  - **Change kind:** Any, Added only, Modified only, Removed only (based on diff entry types, with action fallbacks).
  - **Sync status:** Any, Synced to cloud only, Pending sync only.
  - **Device** dropdown listing device IDs seen in logs (labels your own device as "This device").
- **Saved filter views (presets):** save the current combination of all 13 filter/sort fields under a name, reapply it later, or delete it. Presets store **filter settings only** (never log content) in `localStorage` key `aracs_cloud_log_filter_presets_v1` via `NS.nativeLS`, which is excluded from audit hooks — saving/applying presets creates no log entries.
- **Stats / insights panel (toggleable):** live for the current filtered set — summary cards (matching entries, Added / Modified / Removed field-level change totals, distinct user and action counts, time span) and bar breakdowns **By app**, **By user**, and **By action**.
- **Export JSON** and **Export CSV** download the **currently filtered and sorted** entries (not just the visible page). CSV includes a UTF-8 BOM (`\ufeff`) so Excel opens it cleanly, quotes all cells, and prefixes formula-triggering leading characters (`=`, `+`, `@`) with `'` to prevent spreadsheet formula injection. Each export records an `EXPORT` audit entry (without exporting `synced` flags or secrets).
- **Paging, density & bulk selection:**
  - **Page size** selector (50 / 150 / 300 / 500, default 150) + **Load more** button; **Compact rows** density toggle.
  - Row checkboxes plus **Select all shown**, **Select all matching** (selects the entire filtered set across pages), and **Clear selection**. Every deletion still requires password `312141`.

### What is captured (only while signed in)

- **`localStorage` data keys** (`setItem` / `removeItem` / `clear`) with ~750 ms coalesced before/after diffs; UI preferences (`theme`, view mode, sort order, ribbon pin, etc.) are tagged category `preference`.
- **`localforage` (IndexedDB)** writes for WorkSuite Pro and Vision Pro (`contacts_v7`, `projects_v7`, `custom_colors_v2`, `activity_types_v1`, `boards_v1`, `items_v1`) with item-level diffs.
- **MoneyFlow:** transactions, budgets, and category budgets (theme changes tracked as preferences).
- **Facture Suite:** invoice header/client/notes/currency/tax fields, line items, presets, categories, schedule edits, tab switches, and PDF exports (`generatePDF`), debounced so typing doesn't spam entries. Drafts also save to `localStorage` without producing duplicate localStorage-hook entries.
- **Auth & security events:** `AUTH_SIGN_IN`, `AUTH_SIGN_OUT` (written directly to cloud before the session ends), `LOG_ACCESS_DENIED`, `LOG_DELETE`, `LOG_DELETE_DENIED`, `LOG_DELETE_PROTECTED`, and PDF/JSON exports.

Privacy & redaction:
- Passwords, tokens, secret keys, and authorization fields are redacted (`[REDACTED]`) and never written to logs. Attempted passwords are never logged.

### Deleting logs (password `312141`)

- In the unlocked **Logs** viewer, **Delete** (single row), **Delete selected**, and **Clear all** require entering password `312141` every time.
- Deletion calls the server function `delete_aracs_audit_logs`, which independently checks the salted SHA-256 digest server-side before deleting. Wrong passwords delete nothing (neither locally nor in the cloud).
- Because the database's safe-update guard rejects unconditional `DELETE` statements, **Clear all** fetches remote row IDs and deletes them in explicit ID batches via the same protected function (making at least one password-verifying call even if zero rows match). It deletes all matching rows in the cloud table — including `sync` state-snapshot rows — and open tabs immediately **reseed** current app-data snapshots (never publishing an empty `vision:boards` list) so live data sync continues uninterrupted.
- **WorkSuite Pro client/project log entries:** deleting an interaction log or project activity log (`deleteClientLog`, `deleteProjectLog`) is guarded by password `312141` even when signed out, and works without requiring sign-in.

## 4. Cloud data model (already applied)

The owner has already applied the database setup on the connected cloud backend:

- Table `public.aracs_audit_logs` (`id` uuid PK, `created_at`, `actor_id`, `actor_email`, `app`, `category`, `action`, `summary`, `storage_key`, `device_id`, `details` jsonb).
- Row Level Security enabled: **only signed-in (`authenticated`) users** can `SELECT` and `INSERT` rows (with their own `actor_id` or `null`). Anonymous access is denied (`42501`), and there are **no direct `UPDATE`/`DELETE` grants**.
- Protected server function `delete_aracs_audit_logs(p_password text, p_ids uuid[] default null)` — executable by authenticated users only, verifies the salted SHA-256 digest, and deletes the specified IDs (or all rows when `p_ids` is null, which the browser client avoids by sending explicit ID batches to comply with the database safe-update guard).
- Table is in the realtime publication so INSERT events stream to signed-in clients.

## 5. Secrets & deployment

- `assets/aracs-config.js` contains **only public browser values**: project URL, publishable key (`sb_publishable_...`), legacy `anon` JWT fallback, storage key, table/function names, and the one-way salted SHA-256 digest of the log password.
- **No secret key (`sb_secret_...`) exists anywhere in this folder** — `.env.local`, `.env.example`, setup `.sql` files, migration folder, and account-provisioning scripts were removed. Never place a secret key in browser files.
- **Rotate the exposed secret key:** because a secret key was pasted into chat during setup, revoke/rotate it in your cloud project dashboard (**Settings → API Keys**). The browser only uses the publishable key and is unaffected by rotating the secret key.

### Run locally

Serve this folder over HTTP (required for module/service features and `crypto.subtle`; `file://` is not recommended):

```bash
# Example with Node or Python:
npx serve .
# or
python -m http.server 8080
```

Then open the printed `http://localhost:<port>` URL.

### Deploy to GitHub Pages (`https://aracs.github.io/WorkSpace/`)

- **Option A (subfolder of `aracs/aracs.github.io`):** copy this folder's contents into a `WorkSpace/` folder in the `aracs.github.io` repository root (so `WorkSpace/index.html` exists) and push. Keep `.nojekyll` and `.gitignore` inside `WorkSpace/`.
- **Option B (standalone `WorkSpace` repo):** push this folder's contents to the root of a repository named `WorkSpace` and enable **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)`**.
- All asset, vendor, font, and iframe paths are relative, `.nojekyll` disables Jekyll filtering, and `manifest.webmanifest` uses relative `start_url`/`scope` — everything resolves under `/WorkSpace/` with no root-path collisions.
- `og:url`, canonical URLs, `og:image`, and `twitter:image` are **static absolute URLs** pointing to `https://aracs.github.io/WorkSpace/` and `https://aracs.github.io/WorkSpace/assets/social-share.png` (1200×630 PNG, ~114 KB) so link crawlers get them without JavaScript. If you later change the public URL, update those absolute meta tags and clear social link-preview caches.

## Structure

- `index.html` — launcher, home dashboard (live synced stats including Facture draft), tab bar, top-right account/Logs bar
- `apps/facture-suite.html`, `apps/moneyflow.html`, `apps/vision-pro.html`, `apps/worksuite-pro.html` — the four apps, each loading local vendor bundles and the cloud-sync scripts
- `assets/aracs-config.js` — public cloud URL, publishable/anon keys, storage key, table/function names, password digest
- `assets/aracs-cloud-core.js` — SHA-256 (WebCrypto + pure-JS fallback), secret redaction, structured diff engine, fast hashing, session-memory log store (`core.store`, never auto-cleared), legacy log-cache cleanup
- `assets/aracs-cloud-data.js` — live app-data sync engine for all 4 apps (backing-store hydration, hash loop guards, Realtime/broadcast/polling, reconcile, reseed)
- `assets/aracs-cloud.js` — cloud client & auth, session lifecycle (non-destructive viewer lock on sign-out/account switch), paginated cloud audit pull & push (excluding `sync` rows), password-`312141`-only protected deletion, storage hooks, Facture persistence, WorkSuite log guards
- `assets/aracs-cloud-ui.js` + `assets/aracs-cloud.css` — sign-in modal, password gate (view & delete), non-destructive Audit Logs viewer (category chips, search, multi-filters, custom dates, saved filter views, stats/insights, sorting, JSON/CSV export, compact density, page size, bulk selection), toasts
- `assets/vendor/cloud-sync.js` — locally vendored cloud-sync JS client v2.121.0 (UMD, exposes `window.supabase.createClient` internally)
- `assets/vendor/localforage.min.js` — LocalForage (IndexedDB wrapper, also used by home window for cross-app sync writes)
- `assets/aracs-logo.png`, `assets/social-share.png`, `assets/img/vision-placeholder.svg` — local images
- `assets/fonts/`, `assets/poppins.css`, `assets/inter.css` — local web fonts
- `manifest.webmanifest`, `.nojekyll` — PWA manifest and GitHub Pages config
- `MODIFICATIONS.md` — chronological change log
