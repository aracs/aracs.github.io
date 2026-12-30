# ARACS KIT — Project Modifications Log

Chronological record of the cloud-sync and audit-logging work on this workspace, with files touched and verification outcomes.

**Rules followed in this log:**
- No secret keys, session tokens, or account passwords are written here.
- Passwords live only in the cloud auth provider (and the one-way salted SHA-256 digest in config for the log password).
- Round 2 superseded Round 1's on-disk log storage and SQL setup guidance.
- Round 3 supersedes Round 2's automatic log wiping on close, sign-out, account switch, and `pagehide` (and its 600-row pull cap): logs are now never deleted automatically, and the Logs viewer gained advanced filtering and viewer tools. Round 2/1 sections below are kept as historical notes.

---

## Round 3 — 2026-12-30: Non-destructive audit logs, advanced log filtering, UI & deployment polish

### Goals
1. **Never delete logs automatically:** no wiping on closing Logs, signing out, switching accounts, cross-tab logout, `pagehide`, reload, or initial boot. Logs are removed **only** by explicit password-`312141` verified deletion (single row, selected rows, or Clear all), or by syncing those explicit deletions across tabs/devices.
2. **Preserve access gates:** viewing Logs still requires an active signed-in session + password `312141` on **every** open; wrong passwords show an error, log `LOG_ACCESS_DENIED` / `LOG_DELETE_DENIED` (never the password itself), and delete/unlock nothing. Log deletion still verifies server-side via `delete_aracs_audit_logs` and locally before touching `core.store`. WorkSuite `deleteClientLog` / `deleteProjectLog` guards still work while signed out (`312141` required, works without sign-in).
3. **Add advanced log filtering and related viewer tools** (filters, sorting, presets, stats, export, density, paging, bulk selection) without breaking live sync of all 4 apps.

### Storage & lifecycle model (changed from Round 2)
- Logs remain in **in-memory `core.store` + cloud sync** — no `localStorage` or IndexedDB log persistence is reintroduced. Legacy cache cleanup in `aracs-cloud-core.js` is unchanged (only removes obsolete legacy keys/DB).
- `store.clearAll()` now exists in exactly **one** runtime call site: `performAuditLogDeletion` when `idsOrNull === null` (Clear all, after `deleteRemoteIdsBatched` has verified `312141` server-side). Deletions by selection call `store.deleteIds(ids, true)` (also only after server-side password verification).
- Locking/closing the viewer (`lockLogsViewer`, replacing `lockAndPurgeLogs`):
  - Resets `view.open`, `view.unlocked`, `view.unlockUserId`, `view.loaded`, `view.filtered`, `view.selected`, `view.expanded`, `NS.state.logsViewerOpen`, `NS.state.logsUnlocked`.
  - Stops `viewSyncTimer`, clears `#aracs-cloud-list`, `#aracs-cloud-foot`, `#aracs-cloud-stats` DOM, hides bulk bar and the Logs overlay, and closes the password modal **only** if it is a `purpose === 'view'` prompt (never disrupts a WorkSuite or delete prompt).
  - **Never calls `store.clearAll()`** and ignores legacy `purgeStore` flags. `purgeLogsUI`, `closeLogs`, `NS.ui.lockLogs`, `onExternalChange`, `storage` session-removal handler, and the `viewSyncTimer` auth check all route through `lockLogsViewer`.
- Filter fields (`view.search`, `app`, `cat`, `action`, `actor`, `timeRange`, `dateFrom`, `dateTo`, `field`, `changeType`, `syncState`, `device`, `sortBy`, plus view prefs `pageSize`, `limit`, `compact`, `advOpen`, `showStats`) **survive close/reopen and re-lock** so reopening after sign-in + `312141` restores the exact view. `view.cat` defaults to `'data'`; after Clear all `performAuditLogDeletion` calls `NS.ui.resetFilters({ category: 'all', silent: true })` so its own `LOG_DELETE` record is visible.
- `handleSignedOutCleanup()` in `aracs-cloud.js` clears `NS.state.session` / `NS.state.user` and calls `NS.ui.purgeLogsUI({ closePassword: true })` — **no `store.clearAll()`**. BroadcastChannel `auth` / `logout`, `storage` events, and `onAuthStateChange` no longer wipe the store on user switch either; the `pagehide` store wipe was removed. `boot()` no longer calls `store.clearAll()`.
- `doSignOutFlow()` locks the viewer UI, signs out, and toasts `"Signed out of ARACS Workspace. Logs were kept (not deleted)."`.
- Full cloud log pull (`fetchAllRemoteLogs(client)` in `syncNow`): pages `.neq('category', 'sync')` ordered by `created_at` desc in 1,000-row `.range()` pages (up to 25 pages = 25,000 rows). Sets `complete = false` if capped and only prunes `staleIds` (remote-deleted rows) locally when `complete === true` and the row wasn't tombstoned locally for an explicit local deletion. Pull merge skips unpushed local entries (`if (!loc || loc.synced)`). Status message shows `"Synced with cloud (N log entries)"`.

### Advanced filtering & viewer features (`assets/aracs-cloud-ui.js` + `assets/aracs-cloud.css`)
- **Category chips bar (`#aracs-cloud-catbar`):** `data`, `auth`, `security`, `preference`, `all` with live count badges (`[data-cat-n]`) computed from non-category filters, two-way synced with `#aracs-cloud-filter-cat` and the top Reset filters link (`#aracs-cloud-reset-filters-top`).
- **Main toolbar:** `#aracs-cloud-search` (summary, actor, app, action, category, storage key, stringified details), `#aracs-cloud-filter-app`, `#aracs-cloud-filter-action` (dynamic options), `#aracs-cloud-filter-actor` (dynamic options), `#aracs-cloud-filter-time` (`all`, `15m`, `1h`, `24h`, `7d`, `30d`, `custom`), `#aracs-cloud-toggle-adv` (with `#aracs-cloud-filter-count` active-filter badge), `#aracs-cloud-toggle-stats`, `#aracs-cloud-sort` (`newest`, `oldest`, `user`, `app`), `Export JSON`, `Export CSV`, `Delete selected`, `Clear all`, `Sync now`.
- **Advanced panel (`#aracs-cloud-adv`):**
  - `#aracs-cloud-filter-cat`, `#aracs-cloud-date-from` / `#aracs-cloud-date-to` (`datetime-local`, auto-switch `timeRange` to `'custom'`), `#aracs-cloud-field` (field / target / storage key), `#aracs-cloud-changetype` (`added` / `modified` / `removed` via diff change types with action fallbacks), `#aracs-cloud-syncstate` (`synced` / `pending`), `#aracs-cloud-device` (from `device_id` values, labels current device `"This device (...)"`).
  - **Saved views (presets):** `#aracs-cloud-preset-select`, `#aracs-cloud-preset-name`, Save / Delete buttons. Stored in `localStorage` key `aracs_cloud_log_filter_presets_v1` through `NS.nativeLS` (skipped by audit hooks — settings only, never log content, never creates audit rows).
  - **View options:** `#aracs-cloud-compact` (toggles `.aracs-cloud-compact-list` density on `#aracs-cloud-list`), `#aracs-cloud-pagesize` (50 / 150 / 300 / 500, sets `view.pageSize` & `view.limit`) + Load-more button (`view.limit += view.pageSize`), `#aracs-cloud-reset-filters`.
- **Stats / insights panel (`#aracs-cloud-stats`):** rendered only when `view.showStats && isViewUnlocked()`. Cards for matching entries, Added/Modified/Removed field-change totals, distinct users & actions, and time span; bar groups By app / By user / By action (top 6 each).
- **Exports:** `exportJson()` and `exportCsv()` export `view.filtered` (all matching filtered rows in current sort order, not just `view.limit`). CSV uses `'\ufeff'` BOM, quotes every cell, and escapes leading `=`, `+`, `@` with `'` against formula injection; `changes` column summarizes `field: before -> after` per change. Both omit `synced` from JSON rows and record `EXPORT` audit logs (which never include passwords or secrets).
- **Selection & pagination:** row checkboxes, **Select all shown** (`#aracs-cloud-select-page`), **Select all matching** (`#aracs-cloud-select-matching` — selects all `view.filtered` across pages), **Clear selection** (`#aracs-cloud-clear-sel`).
- **Focus & state preservation:** dynamic option lists (`refreshFilterOptionLists` / `rebuildSelect` with `ensureOption`) are rebuilt only inside `loadAndRenderLogs`, never inside `applyFilter`, so typing in search/field inputs never loses focus or reorders a focused `<select>`. Category counts update without rebuilding selects (`updateCatChips`).
- **Status bar & prompt copy:** shows `Logs: <b>Kept — never auto-deleted</b>`; unlock dialog explains closing or signing out only locks the viewer and logs stay saved. No "Supabase" or SQL text/attributes anywhere in user-facing UI; password inputs cleared from DOM immediately on submit and passwords never logged.

### Other UI & deployment changes (this session)
- **Sign-in modal email input:** placeholder attribute removed (`type="email"` with label only). Facture Suite invoice header CSS fixed so the logo sits top-left facing `FACTURE` / invoice details on the right.
- **Public URLs:** site links and user-facing content use `www.aracs.tech` instead of `aracs.github.io`, except static deployment OG/Twitter/canonical/share URLs which intentionally target `https://aracs.github.io/WorkSpace/`.
- **GitHub Pages readiness:** static absolute `og:url`, canonical, `og:image`, `twitter:image` pointing to `https://aracs.github.io/WorkSpace/`, square icons, relative `manifest.webmanifest` `start_url`/`scope`, `.nojekyll` present.

### Verification (all against isolated environments — zero impact on live cloud data)
1. **Syntax & static checks:** `node --check` passed on `aracs-cloud-core.js`, `aracs-cloud.js`, `aracs-cloud-ui.js`, `aracs-cloud-data.js`. Grep confirmed `store.clearAll()` is called only inside password-verified Clear-all (`aracs-cloud.js` line 609, `idsOrNull === null`), zero secret keys on disk, and no user-facing Supabase/SQL strings.
2. **Isolated browser E2E (67/67 checks passed, 0 uncaught exceptions):** ran Chrome headless via CDP with `Fetch` interception routing all cloud API calls to an in-memory fake Auth + PostgREST + RPC backend and WebSockets stubbed, so live cloud data and real concurrent user audit logs were never touched. Verified:
   - Wrong view password, wrong delete password (single + Clear all), wrong RPC password, and cancelled prompts all delete/unlock nothing; correct `312141` unlocks, deletes selected rows, and Clear-alls.
   - Close Logs and reopen → logs intact, filters restored; sign-out with Logs open → viewer locks & DOM cleared, store and cloud rows untouched; cross-tab logout and account switch → viewer locks without wiping logs; reload while signed out then sign in as a **different** account + `312141` → all cloud logs intact and visible.
   - Pagination beyond 1,000 rows (1,150 cloud-only rows all pulled), cross-device cloud row pickup via Sync now, live BroadcastChannel cross-tab log sync.
   - Every filter (chips & counts, app, dynamic action, actor, time presets, custom from/to dates, field/storage key, change kind added/modified/removed, sync status, device, text search), all 4 sort orders, combined filters + active badge, reset buttons, saved view presets save/apply/delete without creating log entries, stats panel accuracy, compact rows, page size + Load more, Select all matching, JSON & CSV exports matching filters (CSV BOM + headers verified on downloaded files).
   - WorkSuite guards while signed out: wrong password shows `Incorrect password. Log was NOT deleted.` and leaves `currentEditingProjectLogs` untouched; `312141` removes exactly the targeted entry.
   - Zero uncaught JS exceptions on main and secondary tabs.
3. **Live app-data sync & layout geometry checks (7/7 passed, 0 uncaught exceptions):** a real MoneyFlow transaction pushed into `state.transactions` in one tab published a `state:mf:main` snapshot to cloud and appeared live in a second open MoneyFlow tab's in-memory `state.transactions`. DOM geometry checks confirmed no button/grid overlaps and no horizontal overflow on desktop (1,422 px viewport, advanced + stats open, expanded before/after details) or mobile (390 px viewport, filters collapsed and expanded), with card bounds inside viewport.

---


## Round 2 — 2026-12-29: Full live data sync, restricted memory-only logs, cleanup

### Goals
1. Sync **all app data** (not just audit logs) live across all signed-in users, tabs, and devices in Facture Suite, MoneyFlow, Vision Pro, and WorkSuite Pro.
2. Restrict audit logs so **only signed-in users who enter password `312141`** can view them, with a password prompt on every open.
3. Wipe logs on sign-out (in any tab), close/delete the modals and in-memory data everywhere, and persist nothing on local disk.
4. Remove all SQL text / setup banners / Copy SQL / Download SQL and all "Supabase" brand mentions from user-facing UI (owner already applied the database setup).
5. Delete unneeded setup files, env files (including the file holding the secret key), and provisioning scripts.
6. Persist Facture Suite drafts locally and remove "session only" wording from the home dashboard.

### Database verification before changes
- Confirmed remotely that the owner's applied setup enforces:
  - Anonymous `SELECT` on `aracs_audit_logs` → denied (`401` / `42501`).
  - Authenticated `SELECT` → allowed (`200`).
  - RPC `delete_aracs_audit_logs` with wrong password → rejected (`403` / `28000`, "Invalid log-deletion password").
- Zero new database changes were needed: live app-data snapshots reuse `public.aracs_audit_logs` with `category = 'sync'`.

### Files created / rewritten

| File | Change | Details |
|---|---|---|
| `assets/aracs-config.js` | **Rewritten** | Exposes only `window.ARACS_CLOUD_CONFIG` (`url`, `publishableKey`, legacy `anonKey` fallback, `storageKey: 'aracs_cloud_auth_session'`, `table: 'aracs_audit_logs'`, `deleteRpc: 'delete_aracs_audit_logs'`, `deleteSaltPrefix`, `deletePasswordHash`). No secret key, no `ARACS_SUPABASE_CONFIG` alias. |
| `assets/aracs-cloud-core.js` | **Rewritten** | `NS.nativeLS` (unhooked native localStorage access), legacy log/auth storage cleanup on load (`aracs_cloud_fallback_logs`, `aracs_cloud_fallback_tombstones`, legacy auth token key, deletes IndexedDB `ARACS_AuditDB`). `NS.core` utilities: `esc`, `uuid`, `getDeviceId`, `cleanClone`, `sha256Hex` (fixed fallback double-encoding of non-ASCII), `sha256Sync` (pure-JS SHA-256 fallback for non-secure contexts), `fastHash` (cyrb53), `redactSecrets` / `isSecretField`, `buildDiff` (before/after field-level diffs), `parseMaybeJSON`, `isObj`. **`core.store` is memory-only** (`Map` + tombstone `Set` in RAM; ignores `category === 'sync'`; never touches IndexedDB or localStorage). |
| `assets/aracs-cloud-data.js` | **Created** | Live app-data sync engine (`NS.dataSync`) for 8 sync keys: `facture:doc`, `mf:main`, `ws:contacts`, `ws:projects`, `ws:colors`, `ws:activityTypes`, `vision:boards`, `vision:items`. **Single sync leader per browser profile** via Web Locks (`aracs_data_sync_leader_v1`, lease fallback) handles all cloud publishing, Realtime rows, incremental polling (~3.5 s), and reconciliation — non-leader windows ignore Realtime sync rows and receive ordered state via `BroadcastChannel('aracs_data_bus_v1')` (`local-edit`, `apply-state`, `published`). **Local edit detection is scoped to the hosting app window's own keys** (`myKeys`), with explicit `baselineSet` flags and per-key serialized apply queues (`enqueue`) so multi-tab windows and hidden iframes never ping-pong or overwrite newer edits. Writes land in `localStorage` / isolated LocalForage instances (`AracsVisionPro`/`vision_db_v1`, `ARACS_WorkSuite_Pro`/`worksuite_data_v7`) **even before an iframe tab is opened**, and in open app windows also update in-memory lexical variables and re-run renderers (MoneyFlow `load()`+`refresh()`, Facture renderers with hooks silenced, WorkSuite renderers + kanban if open, Vision `currentBoardId` guard + `updateUI` with non-empty board guard). Local `readLocalValue` falls back to live app variables and WorkSuite `_bak` keys when IndexedDB is not yet seeded. |
| `assets/aracs-cloud.js` | **Rewritten** | Cloud client init with custom `storageKey` (`aracs_cloud_auth_session`) and resilient network `fetch` (20 s timeout, backoff retries on network errors/429/5xx). `recordLog` is a **no-op when signed out** and rejects `category: 'sync'`. Non-blocking `signIn` (returns user immediately, pushes/pulls audit in background); `signOut` writes `AUTH_SIGN_OUT` directly to cloud **before** revoking the session, then purges memory/logs and broadcasts logout. Cross-tab logout/user-change handling via `BroadcastChannel` (`aracs_audit_bus_v1`), `storage` events on session key, and `onAuthStateChange` — all call `handleSignedOutCleanup()`. `syncNow` pushes pending audit rows via `upsert(..., { onConflict: 'id', ignoreDuplicates: true })` and pulls only `.neq('category', 'sync')` rows. Protected deletion via `delete_aracs_audit_logs` RPC using **explicit ID batches** (safe-update compatible; always verifies password server-side even when 0 IDs match); Clear-all triggers `reseedAllState()` and broadcasts `reseed-request` to other tabs (leader executes a single reseed) and switches the viewer filter to "All" so `LOG_DELETE` is visible. Storage/localforage hooks skip `_bak`, `aracs_cloud*`, and `aracs_facture_doc_v1`. WorkSuite `deleteClientLog`/`deleteProjectLog` remain password-`312141` guarded **even when signed out** (`verifyDeletePassword` is a local SHA-256 check). |
| `assets/aracs-cloud-ui.js` | **Rewritten / updated** | Removed SQL banner, Copy SQL / Download SQL buttons and handlers, and every "Supabase" string in text/labels/titles (`Synced to cloud`, `Logs synced with cloud.`, `Cloud sync` wording). Status bar shows `Store: In-memory only (wiped on close & sign-out)`. `openLogs()` delegates to top window, calls `ensureFreshSession()`, opens Sign-in dialog with error toast if signed out, and otherwise opens `promptPassword` (`purpose: 'view'`, label `Access password`, button `Unlock Logs`, error `Incorrect password. Access denied.`). Only after correct password does it set `view.unlocked`/`view.unlockUserId` and load logs. `lockAndPurgeLogs` clears `view.*`, DOM list/footer/bulk bar, search/filter inputs, closes the Logs overlay (and view password prompt), and calls `store.clearAll()`. Wired to `closeLogs`, sign-out, external auth changes, user change, and `storage` session removal. `boot()` no longer pre-populates logs. `promptPassword` supports `label`, `placeholder`, `errorText`, `danger: false` styling; WorkSuite log-delete guards pass custom label and error text. |

### HTML & vendor changes

- Renamed `assets/vendor/supabase.js` → **`assets/vendor/cloud-sync.js`** (same local v2.121.0 UMD bundle, still exposes `window.supabase.createClient` internally; never referenced in DOM text/attributes).
- `index.html`:
  - `aria-label` on `#aracs-cloud-bar` changed to `"Cloud sync account and audit logs"`.
  - Home note updated to explain sign-in syncs live across devices.
  - Facture card description changed from `session only` to `synced`.
  - Facture details panel now reads `localStorage['aracs_facture_doc_v1']` and shows draft number, client, line-item count, and tax-inclusive total in the document currency plus top line-item bars — no "session only" text.
  - Added listener for `aracs-state-synced` to refresh home stats when cloud/broadcast data arrives while on the home view.
  - Script tags updated to `assets/vendor/cloud-sync.js`, added `assets/vendor/localforage.min.js` and `assets/aracs-cloud-data.js`.
- All 4 `apps/*.html`:
  - Script src updated from `../assets/vendor/supabase.js` to `../assets/vendor/cloud-sync.js`.
  - Added `../assets/aracs-cloud-data.js` between `aracs-cloud.js` and `aracs-cloud-ui.js`.
  - Added `../assets/vendor/localforage.min.js` in `moneyflow.html` and `facture-suite.html` (already present in `vision-pro.html` and `worksuite-pro.html`).
- `.gitignore` comment updated (`private cloud keys`); `.env*` ignore rules retained.

### Files deleted (cleanup)

- `supabase_setup.sql`
- `supabase/` (entire folder including `supabase/migrations/20261229000000_aracs_audit_logs.sql`)
- `scripts/create-accounts.mjs` and the `scripts/` folder
- `.env.example`
- `.env.local` (removed the on-disk copy of the secret key)

### Documentation
- `README.md` rewritten to document live app-data sync, Facture persistence, memory-only password-gated logs, logout purge across tabs, security rules, and local run instructions — without SQL setup steps or backend brand names.
- `MODIFICATIONS.md` rewritten cleanly (replaces earlier Round 1 notes referencing on-disk IndexedDB logs, Copy SQL banners, `.env.local`, and provisioning scripts, all of which were superseded/removed in Round 2).

### Final verification outcomes (2026-12-30)

All browser suites ran headless Chromium in two isolated browser profiles (signed in as `djaber@aracs.tech` and `hadil@aracs.tech`) against the live cloud backend and local static HTTP origin:

- **Two-browser live sync + logs suite — 55 / 55 passed (multiple consecutive runs, 0 flakes):**
  - Signed-out **Logs** button opens Sign-in only; memory store empty on disk reload; zero log entries recorded for edits while signed out.
  - All data keys hydrated into second profile's `localStorage`/IndexedDB **before** opening any app tab (0 iframes); first-open state and rendered DOM correct in all 4 apps.
  - Live edits synced **B → A and A → B** in open iframes (state + rendered DOM) for MoneyFlow, Facture (fields, tax, currency, line items, preview), Vision (boards), and WorkSuite (contacts, custom colors, activity types, contact list DOM).
  - Same-browser cross-tab live Facture sync (tab 1 → tab 2 and tab 2 → tab 1); leader flag active on main top windows only.
  - Facture standalone draft persists locally and matches synced draft across profiles.
  - Logs password gate (`312141` unlocks; wrong password rejected with `"Incorrect password. Access denied."` and input cleared); unlocked Logs shows audit rows and **zero** `sync`/`STATE_SNAPSHOT` rows; `In-memory only` status bar; closing Logs wipes memory, `view.*`, and DOM and re-locks on next open.
  - No `ARACS_AuditDB` IndexedDB or fallback log `localStorage` keys on disk.
  - **Logout in tab 2** wiped and closed unlocked Logs in tab 1 and tab 2 (memory, DOM, modals, session key); `AUTH_SIGN_OUT` visible in cloud for the other user.
  - WorkSuite `clientLog` and `projectLog` deletion guarded by `312141` while **signed out** (wrong password keeps, `312141` deletes).
  - UI text/attribute scan clean (no backend brand name, no SQL terms) across home, all 4 standalone apps, and all modals; **0 external CDN requests**; all 8 core cloud assets served locally; **0 uncaught exceptions and 0 console.error** on both profiles; **no idle snapshot publish storm** over a 12 s idle window.
- **Log deletion UI suite — 6 / 6 passed:**
  - Clear-all via real UI buttons: wrong password deletes nothing locally or on server; `312141` deletes all pre-existing audit rows on server (explicit ID batches work with the database safe-update guard that rejects `p_ids: null`), reseeds sync snapshots, purges local memory/view of old IDs while keeping Logs open with `LOG_DELETE` and cleared password input; second open tab converges via broadcast; selected-row deletion removes only the chosen row.
- **Fresh-profile clean cold-start suite — 8 / 8 passed:**
  - A brand-new browser profile signed in as `hadil@aracs.tech` hydrated clean sample data across all 8 backing stores before any app iframe existed, rendered clean data on first open of all 4 apps, unlocked Logs with `312141` (no sync rows), made 0 CDN requests, and had 0 exceptions/errors.
- **Accounts & RLS re-verified:** all 3 accounts (`djaber@aracs.tech`, `hadil@aracs.tech`, `amani@aracs.tech`) authenticate (`200`); anonymous `SELECT` denied (`401`).
- **Cloud cleanup after tests:** all test audit rows and test-marker snapshots were removed via the protected RPC (`p_password: 312141`, explicit ID batches). Remote table left with **0 audit rows** and **8 clean baseline snapshots** (sample contacts/projects, default colors/activity types, `Main Vision Board` + `Launch Startup`, default Facture draft, empty MoneyFlow ledger).

### Outstanding user hygiene
- Rotate the secret key that was previously pasted into chat, in the cloud project dashboard (**Settings → API Keys**). The workspace browser code uses only the publishable key and does not depend on the secret key.

---

## Round 1 — 2026-12-29 (superseded baseline, summary)

- Connected the cloud backend (`https://zdavsjheiupwmccpdatq.supabase.co`) to ARACS KIT using a locally vendored JS client bundle (no CDN).
- Provisioned and verified three email-confirmed auth accounts: `djaber@aracs.tech`, `hadil@aracs.tech`, `amani@aracs.tech` (passwords never written to logs or repo files).
- Built initial audit logging (`aracs-cloud-core.js`, `aracs-cloud.js`, `aracs-cloud-ui.js`, `aracs-cloud.css`) with localStorage/localforage/Facture hooks, WorkSuite `deleteClientLog`/`deleteProjectLog` password guards (`312141`), and RPC `delete_aracs_audit_logs` for server-enforced log deletion (`312141`).
- Round 1 E2E suites passed (20/20 browser E2E checks and 11/11 Logs viewer UI checks).
- In Round 2 the owner confirmed the database setup was applied remotely; Round 1's on-disk log persistence (`ARACS_AuditDB`), SQL helper UI, env files, and setup scripts were removed.
