/*
 * ARACS Cloud — UI layer: sign-in modal, audit logs viewer, password-protected
 * deletion dialog, toasts, and header buttons. Loads after aracs-cloud.js.
 * Audit logs are NEVER deleted automatically (not on close, sign-out, or reload):
 * locking/closing only hides the viewer UI; only password-verified deletion removes logs.
 */
(function () {
  'use strict';
  var NS = window.ARACSCloud;
  if (!NS || !NS.core || NS.__uiLoaded) return;
  NS.__uiLoaded = true;

  var esc = NS.core.esc, store = NS.core.store;
  var root = null;
  var PRESETS_LS_KEY = 'aracs_cloud_log_filter_presets_v1';

  var FILTER_KEYS = [
    'search', 'app', 'cat', 'action', 'actor', 'timeRange', 'dateFrom', 'dateTo',
    'field', 'changeType', 'syncState', 'device', 'sortBy'
  ];

  function makeDefaultFilters(catVal) {
    return {
      search: '',
      app: 'all',
      cat: catVal || 'data',
      action: 'all',
      actor: 'all',
      timeRange: 'all',
      dateFrom: '',
      dateTo: '',
      field: '',
      changeType: 'all',
      syncState: 'all',
      device: 'all',
      sortBy: 'newest'
    };
  }

  var view = {
    open: false,
    loaded: [],
    filtered: [],
    limit: 150,
    pageSize: 150,
    compact: false,
    advOpen: false,
    showStats: false,
    selected: Object.create(null),
    expanded: Object.create(null),
    unlocked: false,
    unlockUserId: null
  };
  (function initViewFilters() {
    var d = makeDefaultFilters('data');
    FILTER_KEYS.forEach(function (k) { view[k] = d[k]; });
  })();

  var pwState = { open: false, busy: false, opts: null };
  var viewSyncTimer = null;

  function $(id) { return document.getElementById(id); }

  function badgeClass(e) {
    if (e.category === 'security') return e.action === 'LOG_DELETE_DENIED' || e.action === 'LOG_ACCESS_DENIED' ? 'aracs-cloud-b-sec' : 'aracs-cloud-b-delete';
    if (e.category === 'auth' || e.action.indexOf('AUTH') === 0) return 'aracs-cloud-b-auth';
    if (e.action === 'INSERT') return 'aracs-cloud-b-insert';
    if (e.action === 'DELETE') return 'aracs-cloud-b-delete';
    if (e.action === 'EXPORT') return 'aracs-cloud-b-export';
    if (e.action === 'PREFERENCE') return 'aracs-cloud-b-app';
    return 'aracs-cloud-b-update';
  }

  function fmtTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso || '');
      return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) { return String(iso || ''); }
  }

  function renderValHtml(v) {
    if (v === null || v === undefined) return '<pre class="aracs-cloud-val"><i>— none / removed —</i></pre>';
    var s = typeof v === 'string' ? v : JSON.stringify(v, null, 2);
    return '<pre class="aracs-cloud-val">' + esc(s) + '</pre>';
  }

  function toast(msg, kind) {
    if (!root) return;
    var host = $('aracs-cloud-toasts');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'aracs-cloud-toast' + (kind === 'error' ? ' aracs-cloud-toast-err' : kind === 'success' ? ' aracs-cloud-toast-ok' : '');
    el.textContent = String(msg || '');
    host.appendChild(el);
    while (host.children.length > 4) host.removeChild(host.firstChild);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, kind === 'error' ? 6000 : 4200);
  }

  function showErr(id, msg) {
    var el = $(id);
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('aracs-cloud-show', !!msg);
  }

  function buildRoot() {
    if ($('aracs-cloud-root')) { root = $('aracs-cloud-root'); return; }
    root = document.createElement('div');
    root.id = 'aracs-cloud-root';
    root.innerHTML =
      '<div class="aracs-cloud-overlay" id="aracs-cloud-auth-modal" role="dialog" aria-modal="true" aria-label="Sign in to ARACS">' +
        '<form class="aracs-cloud-card" id="aracs-cloud-auth-form" autocomplete="off">' +
          '<div class="aracs-cloud-head"><div><h3 class="aracs-cloud-head-title">Sign in to ARACS Workspace</h3>' +
          '<p class="aracs-cloud-head-sub">Sync your workspace data and track who makes every change</p></div>' +
          '<button type="button" class="aracs-cloud-x" data-cloud-close="aracs-cloud-auth-modal" aria-label="Close">&times;</button></div>' +
          '<div class="aracs-cloud-body">' +
            '<div class="aracs-cloud-note">Use your workspace account. Your changes sync live across all signed-in devices and are recorded with your email, before/after values, and timestamp.</div>' +
            '<div class="aracs-cloud-field"><label class="aracs-cloud-label" for="aracs-cloud-auth-email">Email</label>' +
            '<input class="aracs-cloud-input" id="aracs-cloud-auth-email" type="email" required autocomplete="username"></div>' +
            '<div class="aracs-cloud-field"><label class="aracs-cloud-label" for="aracs-cloud-auth-pw">Password</label>' +
            '<input class="aracs-cloud-input" id="aracs-cloud-auth-pw" type="password" required autocomplete="current-password" placeholder="••••••••"></div>' +
            '<div class="aracs-cloud-err" id="aracs-cloud-auth-err"></div>' +
          '</div>' +
          '<div class="aracs-cloud-actions" style="justify-content:space-between">' +
            '<button type="button" class="aracs-cloud-link-btn" data-cloud-dismiss-auth="1">Continue locally without signing in</button>' +
            '<button type="submit" class="aracs-cloud-btn aracs-cloud-btn-primary" id="aracs-cloud-auth-submit">Sign In</button>' +
          '</div>' +
        '</form>' +
      '</div>' +

      '<div class="aracs-cloud-overlay" id="aracs-cloud-pw-modal" role="dialog" aria-modal="true" aria-label="Password required">' +
        '<form class="aracs-cloud-card aracs-cloud-card-pw" id="aracs-cloud-pw-form" autocomplete="off">' +
          '<div class="aracs-cloud-head" id="aracs-cloud-pw-head" style="background:#7f1d1d;border-bottom-color:#f87171"><div><h3 class="aracs-cloud-head-title" id="aracs-cloud-pw-title">Password required</h3>' +
          '<p class="aracs-cloud-head-sub" id="aracs-cloud-pw-sub">Protected action — verification required</p></div>' +
          '<button type="button" class="aracs-cloud-x" data-cloud-close-pw="1" aria-label="Cancel">&times;</button></div>' +
          '<div class="aracs-cloud-body">' +
            '<div class="aracs-cloud-note" id="aracs-cloud-pw-desc" style="background:#fff7ed;border-color:#fed7aa;color:#7c2d12;font-weight:600"></div>' +
            '<div class="aracs-cloud-field" style="margin-top:12px"><label class="aracs-cloud-label" id="aracs-cloud-pw-label" for="aracs-cloud-pw-input">Password</label>' +
            '<input class="aracs-cloud-input" id="aracs-cloud-pw-input" type="password" required autocomplete="off" spellcheck="false" placeholder="Enter password to continue"></div>' +
            '<div class="aracs-cloud-err" id="aracs-cloud-pw-err"></div>' +
            '<div style="font-size:11px;color:#64748b">Passwords are never saved or written to any log.</div>' +
          '</div>' +
          '<div class="aracs-cloud-actions">' +
            '<button type="button" class="aracs-cloud-btn" data-cloud-close-pw="1">Cancel</button>' +
            '<button type="submit" class="aracs-cloud-btn aracs-cloud-btn-danger" id="aracs-cloud-pw-submit">Verify &amp; Delete</button>' +
          '</div>' +
        '</form>' +
      '</div>' +

      '<div class="aracs-cloud-overlay" id="aracs-cloud-logs-modal" role="dialog" aria-modal="true" aria-label="ARACS Audit Logs">' +
        '<div class="aracs-cloud-card aracs-cloud-card-lg">' +
          '<div class="aracs-cloud-head"><div><h3 class="aracs-cloud-head-title">ARACS Audit Logs</h3>' +
          '<p class="aracs-cloud-head-sub">Detailed record of every modification — user, time, app, and before/after values</p></div>' +
          '<div style="display:flex;gap:8px;align-items:center">' +
            '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-teal aracs-cloud-btn-sm" id="aracs-cloud-sync-now">Sync now</button>' +
            '<button type="button" class="aracs-cloud-x" data-cloud-close="aracs-cloud-logs-modal" aria-label="Close">&times;</button>' +
          '</div></div>' +
          '<div class="aracs-cloud-statusbar" id="aracs-cloud-statusbar"></div>' +

          '<div class="aracs-cloud-catbar" id="aracs-cloud-catbar">' +
            '<button type="button" class="aracs-cloud-cat-chip" data-cat-chip="data">Data <span class="aracs-cloud-cat-n" data-cat-n="data">0</span></button>' +
            '<button type="button" class="aracs-cloud-cat-chip" data-cat-chip="auth">Sign-ins <span class="aracs-cloud-cat-n" data-cat-n="auth">0</span></button>' +
            '<button type="button" class="aracs-cloud-cat-chip" data-cat-chip="security">Security <span class="aracs-cloud-cat-n" data-cat-n="security">0</span></button>' +
            '<button type="button" class="aracs-cloud-cat-chip" data-cat-chip="preference">Preferences <span class="aracs-cloud-cat-n" data-cat-n="preference">0</span></button>' +
            '<button type="button" class="aracs-cloud-cat-chip" data-cat-chip="all">All types <span class="aracs-cloud-cat-n" data-cat-n="all">0</span></button>' +
            '<div class="aracs-cloud-spacer"></div>' +
            '<button type="button" class="aracs-cloud-link-btn" id="aracs-cloud-reset-filters-top" style="display:none">Reset filters</button>' +
          '</div>' +

          '<div class="aracs-cloud-toolbar">' +
            '<input type="text" class="aracs-cloud-input" id="aracs-cloud-search" placeholder="Search user, summary, value…" autocomplete="off">' +
            '<select class="aracs-cloud-select" id="aracs-cloud-filter-app" aria-label="Filter by app">' +
              '<option value="all">All apps</option><option value="Workspace">Workspace</option>' +
              '<option value="Facture Suite">Facture Suite</option><option value="MoneyFlow">MoneyFlow</option>' +
              '<option value="Vision Pro">Vision Pro</option><option value="WorkSuite Pro">WorkSuite Pro</option>' +
            '</select>' +
            '<select class="aracs-cloud-select" id="aracs-cloud-filter-action" aria-label="Filter by action"><option value="all">All actions</option></select>' +
            '<select class="aracs-cloud-select" id="aracs-cloud-filter-actor" aria-label="Filter by user"><option value="all">All users</option></select>' +
            '<select class="aracs-cloud-select" id="aracs-cloud-filter-time" aria-label="Filter by time range">' +
              '<option value="all">All time</option><option value="15m">Last 15 min</option><option value="1h">Last hour</option>' +
              '<option value="24h">Last 24 hours</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option>' +
              '<option value="custom">Custom dates…</option>' +
            '</select>' +
            '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm" id="aracs-cloud-toggle-adv" aria-expanded="false">Filters <span class="aracs-cloud-filter-count" id="aracs-cloud-filter-count" style="display:none">0</span></button>' +
            '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm" id="aracs-cloud-toggle-stats" aria-expanded="false">Stats</button>' +
            '<select class="aracs-cloud-select" id="aracs-cloud-sort" aria-label="Sort logs" title="Sort order">' +
              '<option value="newest">Newest first</option><option value="oldest">Oldest first</option>' +
              '<option value="user">By user A–Z</option><option value="app">By app A–Z</option>' +
            '</select>' +
            '<div class="aracs-cloud-spacer"></div>' +
            '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm" id="aracs-cloud-export">Export JSON</button>' +
            '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm" id="aracs-cloud-export-csv">Export CSV</button>' +
            '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm aracs-cloud-btn-outline-danger" id="aracs-cloud-del-selected" disabled>Delete selected</button>' +
            '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm aracs-cloud-btn-outline-danger" id="aracs-cloud-clear-all">Clear all</button>' +
          '</div>' +

          '<div class="aracs-cloud-adv" id="aracs-cloud-adv" style="display:none">' +
            '<div class="aracs-cloud-adv-grid">' +
              '<label class="aracs-cloud-adv-item"><span>Category / log type</span>' +
                '<select class="aracs-cloud-select" id="aracs-cloud-filter-cat">' +
                  '<option value="data">Data changes</option><option value="all">All log types</option>' +
                  '<option value="security">Log deletions &amp; security</option><option value="auth">Sign-ins / Auth</option>' +
                  '<option value="preference">UI preferences</option>' +
                '</select></label>' +
              '<label class="aracs-cloud-adv-item"><span>From date &amp; time</span><input type="datetime-local" class="aracs-cloud-input" id="aracs-cloud-date-from"></label>' +
              '<label class="aracs-cloud-adv-item"><span>To date &amp; time</span><input type="datetime-local" class="aracs-cloud-input" id="aracs-cloud-date-to"></label>' +
              '<label class="aracs-cloud-adv-item"><span>Field / storage key</span><input type="text" class="aracs-cloud-input" id="aracs-cloud-field" placeholder="e.g. client, budget, contacts_v7" autocomplete="off"></label>' +
              '<label class="aracs-cloud-adv-item"><span>Change kind</span>' +
                '<select class="aracs-cloud-select" id="aracs-cloud-changetype">' +
                  '<option value="all">Any change kind</option><option value="added">Added only</option>' +
                  '<option value="modified">Modified only</option><option value="removed">Removed only</option>' +
                '</select></label>' +
              '<label class="aracs-cloud-adv-item"><span>Sync status</span>' +
                '<select class="aracs-cloud-select" id="aracs-cloud-syncstate">' +
                  '<option value="all">Any sync status</option><option value="synced">Synced to cloud</option><option value="pending">Pending sync</option>' +
                '</select></label>' +
              '<label class="aracs-cloud-adv-item"><span>Device</span>' +
                '<select class="aracs-cloud-select" id="aracs-cloud-device"><option value="all">All devices</option></select></label>' +
            '</div>' +
            '<div class="aracs-cloud-adv-bottom">' +
              '<div class="aracs-cloud-adv-presets">' +
                '<select class="aracs-cloud-select" id="aracs-cloud-preset-select" title="Saved filter views (settings only)"><option value="">Saved views…</option></select>' +
                '<input type="text" class="aracs-cloud-input" id="aracs-cloud-preset-name" placeholder="View name" maxlength="40" autocomplete="off">' +
                '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm" id="aracs-cloud-preset-save">Save view</button>' +
                '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm" id="aracs-cloud-preset-del" disabled>Delete</button>' +
              '</div>' +
              '<div class="aracs-cloud-adv-opts">' +
                '<label class="aracs-cloud-check-label"><input type="checkbox" id="aracs-cloud-compact"> Compact rows</label>' +
                '<label class="aracs-cloud-check-label">Page size ' +
                  '<select class="aracs-cloud-select" id="aracs-cloud-pagesize" style="width:auto;min-width:70px;display:inline-block">' +
                    '<option value="50">50</option><option value="150">150</option><option value="300">300</option><option value="500">500</option>' +
                  '</select></label>' +
                '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm" id="aracs-cloud-reset-filters">Reset all filters</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="aracs-cloud-stats" id="aracs-cloud-stats" style="display:none"></div>' +

          '<div class="aracs-cloud-bulk" id="aracs-cloud-bulkbar" style="display:none">' +
            '<span id="aracs-cloud-sel-count">0 selected</span>' +
            '<button type="button" class="aracs-cloud-link-btn" id="aracs-cloud-select-page">Select all shown</button>' +
            '<button type="button" class="aracs-cloud-link-btn" id="aracs-cloud-select-matching">Select all matching</button>' +
            '<button type="button" class="aracs-cloud-link-btn" id="aracs-cloud-clear-sel">Clear selection</button>' +
          '</div>' +
          '<div class="aracs-cloud-list" id="aracs-cloud-list"></div>' +
          '<div class="aracs-cloud-foot" id="aracs-cloud-foot"></div>' +
        '</div>' +
      '</div>' +

      '<div id="aracs-cloud-toasts"></div>';
    document.body.appendChild(root);

    wireEvents();
    refreshPresetSelect();
  }

  function openOverlay(id) { var el = $(id); if (el) el.classList.add('aracs-cloud-open'); }
  function closeOverlay(id) { var el = $(id); if (el) el.classList.remove('aracs-cloud-open'); }

  // --- Auth modal ---
  function openAuth(autoPrompt) {
    if (!NS.IS_TOP && window.top && window.top.ARACSCloud && window.top.ARACSCloud !== window.ARACSCloud) {
      try { window.top.ARACSCloud.ui.openAuth(autoPrompt); return; } catch (e) {}
    }
    showErr('aracs-cloud-auth-err', '');
    openOverlay('aracs-cloud-auth-modal');
    var em = $('aracs-cloud-auth-email');
    if (em && !NS.state.user) setTimeout(function () { em.focus(); }, 60);
  }

  function closeAuth(markDismissed) {
    closeOverlay('aracs-cloud-auth-modal');
    if (markDismissed) { try { sessionStorage.setItem('aracs_cloud_auth_prompt_dismissed', '1'); } catch (e) {} }
  }

  // --- Password gate modal ---
  function promptPassword(opts) {
    opts = opts || {};
    if (!root) buildRoot();
    pwState.open = true;
    pwState.opts = opts;
    pwState.busy = false;
    $('aracs-cloud-pw-title').textContent = opts.title || 'Password required';
    $('aracs-cloud-pw-sub').textContent = opts.headerSub || (opts.purpose === 'view' ? 'Password-protected view' : 'Protected action — verification required');
    $('aracs-cloud-pw-desc').textContent = opts.description || 'Enter the password to continue.';
    $('aracs-cloud-pw-label').textContent = opts.label || (opts.purpose === 'view' ? 'Access password' : 'Password');
    var submitBtn = $('aracs-cloud-pw-submit');
    submitBtn.textContent = opts.confirmText || 'Verify & Continue';
    submitBtn.disabled = false;
    submitBtn.className = opts.danger === false ? 'aracs-cloud-btn aracs-cloud-btn-primary' : 'aracs-cloud-btn aracs-cloud-btn-danger';
    var headEl = $('aracs-cloud-pw-head');
    if (headEl) {
      headEl.style.background = opts.danger === false ? '#144059' : '#7f1d1d';
      headEl.style.borderBottomColor = opts.danger === false ? '#2fb5a9' : '#f87171';
    }
    var descEl = $('aracs-cloud-pw-desc');
    if (descEl) {
      descEl.style.background = opts.danger === false ? '#eff6ff' : '#fff7ed';
      descEl.style.borderColor = opts.danger === false ? '#bfdbfe' : '#fed7aa';
      descEl.style.color = opts.danger === false ? '#1e3a8a' : '#7c2d12';
    }
    var inp = $('aracs-cloud-pw-input');
    inp.value = '';
    inp.placeholder = opts.placeholder || 'Enter password to continue';
    showErr('aracs-cloud-pw-err', '');
    openOverlay('aracs-cloud-pw-modal');
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
  }

  function closePasswordModal() {
    pwState.open = false;
    pwState.busy = false;
    pwState.opts = null;
    var inp = $('aracs-cloud-pw-input');
    if (inp) inp.value = '';
    showErr('aracs-cloud-pw-err', '');
    closeOverlay('aracs-cloud-pw-modal');
  }

  function optsIsViewPrompt() {
    return !!(pwState.opts && pwState.opts.purpose === 'view');
  }

  function handlePasswordSubmit(ev) {
    if (ev) ev.preventDefault();
    if (pwState.busy || !pwState.opts) return;
    var inp = $('aracs-cloud-pw-input');
    var pw = inp ? inp.value : '';
    if (inp) inp.value = ''; // clear from DOM immediately
    if (!pw) { showErr('aracs-cloud-pw-err', optsIsViewPrompt() ? 'Please enter the access password.' : 'Please enter the password.'); return; }

    pwState.busy = true;
    var opts = pwState.opts;
    var btn = $('aracs-cloud-pw-submit');
    if (btn) { btn.disabled = true; btn.textContent = 'Verifying…'; }
    showErr('aracs-cloud-pw-err', '');

    NS.auth.verifyDeletePassword(pw).then(function (ok) {
      if (!ok) {
        pw = null;
        pwState.busy = false;
        if (btn) { btn.disabled = false; btn.textContent = opts.confirmText || 'Verify & Delete'; }
        showErr('aracs-cloud-pw-err', opts.errorText || 'Incorrect password.');
        NS.auth.logDeniedAttempt(opts, 'invalid_password');
        if (inp) setTimeout(function () { inp.focus(); }, 40);
        return null;
      }
      var p;
      try { p = Promise.resolve(opts.onAuthorized(pw)); } catch (err) { p = Promise.reject(err); }
      pw = null;
      return p.then(function () {
        closePasswordModal();
      }, function (err) {
        pwState.busy = false;
        if (btn) { btn.disabled = false; btn.textContent = opts.confirmText || 'Verify & Delete'; }
        showErr('aracs-cloud-pw-err', (err && err.message) ? err.message : 'Deletion failed.');
        if (inp) setTimeout(function () { inp.focus(); }, 40);
      });
    }).catch(function (err) {
      pwState.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = opts.confirmText || 'Verify & Delete'; }
      showErr('aracs-cloud-pw-err', 'Verification error: ' + (err && err.message ? err.message : String(err)));
    });
  }

  // --- Logs viewer (password-gated, never auto-deleted) ---
  function isViewUnlocked() {
    return !!(view.open && view.unlocked && view.unlockUserId && NS.state.user && NS.state.user.id === view.unlockUserId);
  }

  // Locks and closes the Logs viewer UI only. NEVER deletes or clears the log store:
  // logs remain in memory and in the cloud across close, sign-out, and account switch.
  function lockLogsViewer(opts) {
    opts = opts || {};
    view.open = false;
    view.unlocked = false;
    view.unlockUserId = null;
    view.loaded = [];
    view.filtered = [];
    view.selected = Object.create(null);
    view.expanded = Object.create(null);
    NS.state.logsViewerOpen = false;
    NS.state.logsUnlocked = false;
    if (viewSyncTimer) { clearInterval(viewSyncTimer); viewSyncTimer = null; }

    var listEl = $('aracs-cloud-list'); if (listEl) listEl.innerHTML = '';
    var footEl = $('aracs-cloud-foot'); if (footEl) footEl.innerHTML = '';
    var statsEl = $('aracs-cloud-stats'); if (statsEl) statsEl.innerHTML = '';
    var barEl = $('aracs-cloud-bulkbar'); if (barEl) barEl.style.display = 'none';
    closeOverlay('aracs-cloud-logs-modal');
    updateBulkBar();

    // Close the password modal only if it belongs to the Logs viewer (never disrupt WorkSuite/delete prompts).
    if (pwState.open && optsIsViewPrompt()) closePasswordModal();
  }

  function unlockLogsForUser(user) {
    view.unlocked = true;
    view.unlockUserId = user.id;
    view.open = true;
    view.loaded = [];
    view.filtered = [];
    view.selected = Object.create(null);
    view.expanded = Object.create(null);
    view.limit = view.pageSize || 150;
    NS.state.logsViewerOpen = true;
    NS.state.logsUnlocked = true;
    openOverlay('aracs-cloud-logs-modal');
    syncFilterControls();
    updateBulkBar();
    renderStatusBar();
    loadAndRenderLogs();

    if (NS.auth && NS.auth.syncNow) {
      NS.auth.syncNow(true).then(function () {
        if (isViewUnlocked()) loadAndRenderLogs();
      });
    }
    if (viewSyncTimer) clearInterval(viewSyncTimer);
    viewSyncTimer = setInterval(function () {
      if (!isViewUnlocked()) { lockLogsViewer({}); return; }
      if (document.visibilityState !== 'hidden' && NS.auth && NS.auth.syncNow) NS.auth.syncNow(false);
    }, 12000);
  }

  function openLogs() {
    if (!NS.IS_TOP && window.top && window.top.ARACSCloud && window.top.ARACSCloud !== window.ARACSCloud) {
      try { window.top.ARACSCloud.ui.openLogs(); return; } catch (e) {}
    }
    // Every open asks for password + active session, but NEVER wipes stored logs.
    lockLogsViewer({});
    var ready = (NS.auth && NS.auth.ensureFreshSession) ? NS.auth.ensureFreshSession() : Promise.resolve(NS.state.user);
    ready.then(function (u) {
      if (!u) {
        openAuth(false);
        showErr('aracs-cloud-auth-err', 'You must be signed in to view audit logs.');
        toast('Sign in to view audit logs.', 'error');
        return;
      }
      promptPassword({
        purpose: 'view',
        title: 'Password required to view logs',
        headerSub: 'Audit logs are restricted — password required on every open',
        description: 'Logs are never deleted automatically. Closing this window or signing out only locks the viewer — your logs stay saved and reappear once you sign in and unlock again.',
        label: 'Access password',
        placeholder: 'Enter access password',
        confirmText: 'Unlock Logs',
        errorText: 'Incorrect password. Access denied.',
        danger: false,
        onAuthorized: function () {
          return NS.auth.ensureFreshSession().then(function (freshUser) {
            if (!freshUser) {
              lockLogsViewer({});
              openAuth(false);
              showErr('aracs-cloud-auth-err', 'Your session expired. Sign in to view audit logs.');
              throw new Error('Session expired — sign in again.');
            }
            unlockLogsForUser(freshUser);
          });
        }
      });
    });
  }

  function closeLogs() {
    lockLogsViewer({});
  }

  // Kept for compatibility with session lifecycle code — NEVER purges the log store.
  function purgeLogsUI(opts) {
    lockLogsViewer(opts || {});
  }

  // --- Advanced filtering & view options ---
  function filterSnapshot() {
    var out = {};
    FILTER_KEYS.forEach(function (k) { out[k] = view[k]; });
    return out;
  }

  function resetFilters(opts) {
    opts = opts || {};
    var d = makeDefaultFilters(opts.category !== undefined ? opts.category : 'data');
    FILTER_KEYS.forEach(function (k) { view[k] = d[k]; });
    view.limit = view.pageSize || 150;
    view.selected = Object.create(null);
    syncFilterControls();
    updateBulkBar();
    renderPresetSelection('');
    if (!opts.silent && isViewUnlocked()) applyFilter();
  }

  function timeCutoffMs(now) {
    var spans = { '15m': 15 * 60 * 1000, '1h': 3600 * 1000, '24h': 86400 * 1000, '7d': 7 * 86400 * 1000, '30d': 30 * 86400 * 1000 };
    var ms = spans[view.timeRange];
    return ms ? now - ms : null;
  }

  function parseLocalInput(v) {
    if (!v) return null;
    var t = new Date(v).getTime();
    return isNaN(t) ? null : t;
  }

  function changeKindOf(c) {
    if (c.type === 'added') return 'added';
    if (c.type === 'removed') return 'removed';
    return 'modified';
  }

  function entryHasChangeKind(e, kind) {
    var d = e.details || {};
    if (d.changes && d.changes.length) {
      for (var i = 0; i < d.changes.length; i++) if (changeKindOf(d.changes[i]) === kind) return true;
      return false;
    }
    if (kind === 'added') return e.action === 'INSERT';
    if (kind === 'removed') return e.action === 'DELETE';
    if (kind === 'modified') return e.action === 'UPDATE';
    return false;
  }

  function entryFieldMatches(e, needle) {
    if ((e.storage_key || '').toLowerCase().indexOf(needle) !== -1) return true;
    var d = e.details || {};
    if (d.target && String(d.target).toLowerCase().indexOf(needle) !== -1) return true;
    if (d.changes) {
      for (var i = 0; i < d.changes.length; i++) {
        if (String(d.changes[i].field || '').toLowerCase().indexOf(needle) !== -1) return true;
      }
    }
    return false;
  }

  function entryMatches(e, ctx, ignoreCat) {
    if (!e || e.category === 'sync') return false;
    var cat = e.category || 'data';
    if (!ignoreCat && view.cat !== 'all' && cat !== view.cat) return false;
    if (view.app !== 'all' && e.app !== view.app) return false;
    if (view.action !== 'all' && e.action !== view.action) return false;
    if (view.actor !== 'all' && (e.actor_email || '') !== view.actor) return false;
    if (view.syncState === 'synced' && !e.synced) return false;
    if (view.syncState === 'pending' && e.synced) return false;
    if (view.device !== 'all' && (e.device_id || '') !== view.device) return false;

    if (ctx.cutoff !== null || ctx.fromMs !== null || ctx.toMs !== null) {
      var t = Date.parse(e.created_at);
      if (isNaN(t)) return false;
      if (ctx.cutoff !== null && t < ctx.cutoff) return false;
      if (ctx.fromMs !== null && t < ctx.fromMs) return false;
      if (ctx.toMs !== null && t > ctx.toMs) return false;
    }

    if (view.changeType !== 'all' && !entryHasChangeKind(e, view.changeType)) return false;
    if (ctx.fieldQ && !entryFieldMatches(e, ctx.fieldQ)) return false;

    if (ctx.q) {
      var hay = (String(e.summary || '') + ' ' + String(e.actor_email || '') + ' ' + String(e.app || '') + ' ' +
        String(e.action || '') + ' ' + cat + ' ' + String(e.storage_key || '') + ' ' + JSON.stringify(e.details || {})).toLowerCase();
      if (hay.indexOf(ctx.q) === -1) return false;
    }
    return true;
  }

  function sortFiltered(list) {
    var mode = view.sortBy;
    list.sort(function (a, b) {
      var ta = String(a.created_at || ''), tb = String(b.created_at || '');
      if (mode === 'oldest') return ta.localeCompare(tb);
      if (mode === 'user') {
        var ua = String(a.actor_email || '').toLowerCase(), ub = String(b.actor_email || '').toLowerCase();
        return ua === ub ? tb.localeCompare(ta) : ua.localeCompare(ub);
      }
      if (mode === 'app') {
        var aa = String(a.app || '').toLowerCase(), ab = String(b.app || '').toLowerCase();
        return aa === ab ? tb.localeCompare(ta) : aa.localeCompare(ab);
      }
      return tb.localeCompare(ta);
    });
  }

  function activeFilterCount() {
    var d = makeDefaultFilters('data'), n = 0;
    FILTER_KEYS.forEach(function (k) {
      if (k === 'dateFrom' || k === 'dateTo') {
        if (view.timeRange !== 'custom' && view[k]) n++;
        return;
      }
      if (view[k] !== d[k]) n++;
    });
    return n;
  }

  function ensureOption(sel, val, label) {
    if (!sel || val === undefined || val === null) return;
    var v = String(val), found = false;
    for (var i = 0; i < sel.options.length; i++) {
      if (sel.options[i].value === v) { found = true; break; }
    }
    if (!found) {
      var o = document.createElement('option');
      o.value = v;
      o.textContent = label !== undefined ? label : v;
      sel.appendChild(o);
    }
  }

  function distinctValues(key, mapFn) {
    var seen = {}, out = [];
    view.loaded.forEach(function (e) {
      var v = e[key];
      if (v === undefined || v === null || v === '') return;
      v = String(v);
      if (!seen[v]) { seen[v] = true; out.push(v); }
    });
    out.sort();
    return out.map(function (v) { return { value: v, label: mapFn ? mapFn(v) : v }; });
  }

  function rebuildSelect(selId, allLabel, items, currentVal) {
    var sel = $(selId);
    if (!sel) return;
    var html = '<option value="all">' + esc(allLabel) + '</option>';
    var present = false;
    items.forEach(function (it) {
      if (it.value === currentVal) present = true;
      html += '<option value="' + esc(it.value) + '">' + esc(it.label) + '</option>';
    });
    sel.innerHTML = html;
    if (currentVal !== 'all' && !present) ensureOption(sel, currentVal, currentVal);
    sel.value = currentVal;
  }

  function refreshFilterOptionLists() {
    var apps = [{ value: 'Workspace', label: 'Workspace' }, { value: 'Facture Suite', label: 'Facture Suite' },
      { value: 'MoneyFlow', label: 'MoneyFlow' }, { value: 'Vision Pro', label: 'Vision Pro' },
      { value: 'WorkSuite Pro', label: 'WorkSuite Pro' }];
    var known = {};
    apps.forEach(function (a) { known[a.value] = true; });
    distinctValues('app').forEach(function (it) { if (!known[it.value]) apps.push(it); });
    rebuildSelect('aracs-cloud-filter-app', 'All apps', apps, view.app);
    rebuildSelect('aracs-cloud-filter-action', 'All actions', distinctValues('action'), view.action);
    rebuildSelect('aracs-cloud-filter-actor', 'All users', distinctValues('actor_email'), view.actor);
    var myDev = '';
    try { myDev = NS.core.getDeviceId(); } catch (e) {}
    rebuildSelect('aracs-cloud-device', 'All devices', distinctValues('device_id', function (v) {
      return (v === myDev ? 'This device (' : 'Device ') + v.slice(0, 8) + ')';
    }), view.device);
  }

  function syncAdvVisibility() {
    var adv = $('aracs-cloud-adv');
    if (adv) adv.style.display = view.advOpen ? 'block' : 'none';
    var btn = $('aracs-cloud-toggle-adv');
    if (btn) btn.setAttribute('aria-expanded', view.advOpen ? 'true' : 'false');
    var st = $('aracs-cloud-stats');
    if (st) st.style.display = view.showStats ? 'block' : 'none';
    var sBtn = $('aracs-cloud-toggle-stats');
    if (sBtn) {
      sBtn.setAttribute('aria-expanded', view.showStats ? 'true' : 'false');
      sBtn.classList.toggle('aracs-cloud-btn-active', view.showStats);
    }
  }

  function syncFilterControls() {
    var map = {
      'aracs-cloud-search': view.search,
      'aracs-cloud-filter-app': view.app,
      'aracs-cloud-filter-action': view.action,
      'aracs-cloud-filter-actor': view.actor,
      'aracs-cloud-filter-cat': view.cat,
      'aracs-cloud-filter-time': view.timeRange,
      'aracs-cloud-date-from': view.dateFrom,
      'aracs-cloud-date-to': view.dateTo,
      'aracs-cloud-field': view.field,
      'aracs-cloud-changetype': view.changeType,
      'aracs-cloud-syncstate': view.syncState,
      'aracs-cloud-device': view.device,
      'aracs-cloud-sort': view.sortBy
    };
    Object.keys(map).forEach(function (id) {
      var el = $(id);
      if (!el) return;
      var tag = (el.tagName || '').toLowerCase();
      if (tag === 'select') ensureOption(el, map[id]);
      el.value = map[id] === undefined || map[id] === null ? '' : String(map[id]);
    });
    var ps = $('aracs-cloud-pagesize'); if (ps) ps.value = String(view.pageSize || 150);
    var cp = $('aracs-cloud-compact'); if (cp) cp.checked = !!view.compact;
    var listEl = $('aracs-cloud-list'); if (listEl) listEl.classList.toggle('aracs-cloud-compact-list', !!view.compact);
    syncAdvVisibility();
    updateCatChips({ data: 0, auth: 0, security: 0, preference: 0, all: 0 }, true);
  }

  function updateCatChips(counts, skipCounts) {
    var chips = root ? root.querySelectorAll('[data-cat-chip]') : [];
    for (var i = 0; i < chips.length; i++) {
      var c = chips[i], val = c.getAttribute('data-cat-chip');
      c.classList.toggle('aracs-cloud-cat-chip-on', val === view.cat);
      if (!skipCounts) {
        var nEl = c.querySelector('[data-cat-n]');
        if (nEl && counts[val] !== undefined) nEl.textContent = String(counts[val]);
      }
    }
  }

  function updateFilterBadge() {
    var n = activeFilterCount();
    var badge = $('aracs-cloud-filter-count');
    if (badge) { badge.textContent = String(n); badge.style.display = n ? '' : 'none'; }
    var topReset = $('aracs-cloud-reset-filters-top');
    if (topReset) topReset.style.display = n ? '' : 'none';
    var advBtn = $('aracs-cloud-toggle-adv');
    if (advBtn) advBtn.classList.toggle('aracs-cloud-btn-active', n > 0 || view.advOpen);
  }

  function loadAndRenderLogs() {
    if (!isViewUnlocked()) {
      lockLogsViewer({});
      return;
    }
    store.getAll().then(function (list) {
      if (!isViewUnlocked()) return;
      view.loaded = (list || []).filter(function (e) { return e.category !== 'sync'; });
      refreshFilterOptionLists();
      applyFilter();
    });
  }

  function applyFilter() {
    if (!isViewUnlocked()) return;
    var ctx = {
      cutoff: timeCutoffMs(Date.now()),
      fromMs: parseLocalInput(view.dateFrom),
      toMs: parseLocalInput(view.dateTo),
      fieldQ: String(view.field || '').trim().toLowerCase(),
      q: String(view.search || '').trim().toLowerCase()
    };
    var counts = { data: 0, auth: 0, security: 0, preference: 0, all: 0 };
    var filtered = [];
    for (var i = 0; i < view.loaded.length; i++) {
      var e = view.loaded[i];
      if (entryMatches(e, ctx, true)) {
        counts.all++;
        var cat = e.category || 'data';
        if (counts[cat] !== undefined) counts[cat]++;
      }
      if (entryMatches(e, ctx, false)) filtered.push(e);
    }
    sortFiltered(filtered);
    view.filtered = filtered;
    updateCatChips(counts, false);
    updateFilterBadge();
    if (view.showStats) renderStats();
    renderList();
    updateBulkBar();
  }

  function clearSelection() {
    view.selected = Object.create(null);
    updateBulkBar();
  }

  function updateBulkBar() {
    var ids = Object.keys(view.selected).filter(function (k) { return view.selected[k]; });
    var bar = $('aracs-cloud-bulkbar'), btn = $('aracs-cloud-del-selected');
    if (bar) bar.style.display = ids.length ? 'flex' : 'none';
    if (btn) btn.disabled = ids.length === 0;
    var c = $('aracs-cloud-sel-count');
    if (c) c.textContent = ids.length + ' log' + (ids.length === 1 ? '' : 's') + ' selected (password required to delete)';
  }

  function renderStatusBar() {
    if (!root || !view.open) return;
    var bar = $('aracs-cloud-statusbar');
    if (!bar) return;
    var cs = NS.state.cloud || { state: 'local', message: '' };
    var pillCls = 'aracs-cloud-pill', label = cs.message || 'Stored locally';
    if (cs.state === 'synced') { pillCls += ' aracs-cloud-pill-ok'; label = '● Cloud synced'; }
    else if (cs.state === 'syncing') { pillCls += ' aracs-cloud-pill-info'; label = '↻ Syncing…'; }
    else if (cs.state === 'no-table') { pillCls += ' aracs-cloud-pill-warn'; label = '⚠ Cloud sync unavailable'; }
    else if (cs.state === 'error') { pillCls += ' aracs-cloud-pill-err'; label = '⚠ Sync error'; }
    else { pillCls += ' aracs-cloud-pill-info'; label = '◌ Not synced (sign in)'; }

    var u = NS.state.user;
    var html = '<span class="' + pillCls + '" title="' + esc(cs.message || '') + '">' + esc(label) + '</span>' +
      '<span>Logs: <b>Kept — never auto-deleted</b></span>' +
      '<span>User: <b>' + esc(u && u.email ? u.email : 'not signed in') + '</b></span>' +
      (u
        ? '<button type="button" class="aracs-cloud-link-btn" data-status-signout="1">Sign out</button>'
        : '<button type="button" class="aracs-cloud-link-btn" data-status-signin="1">Sign in to sync</button>');

    if (cs.message && (cs.state === 'error' || cs.state === 'no-table')) {
      html += '<span style="font-size:11px;color:#7c5b12;flex-basis:100%">' + esc(cs.message) + '</span>';
    }
    bar.innerHTML = html;
  }

  function renderDetailsHtml(e) {
    var d = e.details || {};
    var h = '<div class="aracs-cloud-details"><div class="aracs-cloud-meta">' +
      '<span><b>Entry ID:</b> ' + esc(e.id) + '</span>' +
      '<span><b>Timestamp (ISO):</b> ' + esc(e.created_at) + '</span>' +
      '<span><b>User email:</b> ' + esc(e.actor_email || '') + '</span>' +
      '<span><b>User ID:</b> ' + esc(e.actor_id || '—') + '</span>' +
      '<span><b>App:</b> ' + esc(e.app) + '</span>' +
      '<span><b>Action / Category:</b> ' + esc(e.action) + ' / ' + esc(e.category || 'data') + '</span>' +
      '<span><b>Target / Storage key:</b> ' + esc(e.storage_key || (d.target || '—')) + '</span>' +
      '<span><b>Recorded on page:</b> ' + esc(d.page || '—') + '</span>' +
      '<span><b>Device ID:</b> ' + esc(e.device_id || '—') + '</span>' +
      '<span><b>Cloud status:</b> ' + (e.synced ? 'Synced to cloud' : 'Pending sync') + '</span>' +
    '</div>';

    if (d.changes && d.changes.length) {
      h += '<div style="font-size:11px;font-weight:800;color:#33536d;margin:4px 0 8px;text-transform:uppercase;letter-spacing:.04em">Detailed changes (' + d.changes.length + ' shown' +
        (d.totals && d.totals.changeCount > d.changes.length ? ' of ' + d.totals.changeCount : '') + ')</div>';
      for (var i = 0; i < d.changes.length; i++) {
        var c = d.changes[i];
        var tag = c.type === 'added' ? 'Added' : c.type === 'removed' ? 'Removed' : 'Modified';
        var tcls = c.type === 'added' ? 'aracs-cloud-b-insert' : c.type === 'removed' ? 'aracs-cloud-b-delete' : 'aracs-cloud-b-update';
        h += '<div class="aracs-cloud-change"><div class="aracs-cloud-change-head"><span>' + esc(c.field) + '</span>' +
          '<span class="aracs-cloud-badge ' + tcls + '">' + tag + '</span></div>' +
          '<div class="aracs-cloud-ba">' +
            '<div class="aracs-cloud-ba-col aracs-cloud-ba-before"><span class="aracs-cloud-ba-tag">Before</span>' + renderValHtml(c.before) + '</div>' +
            '<div class="aracs-cloud-ba-col aracs-cloud-ba-after"><span class="aracs-cloud-ba-tag">After</span>' + renderValHtml(c.after) + '</div>' +
          '</div></div>';
      }
      if (d.totals && d.totals.truncated) {
        h += '<div style="font-size:11px;color:#92400e;margin-top:6px">Very large diff — additional field changes beyond the first 350 were omitted from detail list (summary totals remain accurate).</div>';
      }
    } else {
      var copy = {};
      Object.keys(d).forEach(function (k) { if (k !== 'page') copy[k] = d[k]; });
      h += '<span class="aracs-cloud-ba-tag" style="color:#33536d">Event details</span><pre class="aracs-cloud-val">' + esc(JSON.stringify(copy, null, 2)) + '</pre>';
    }
    return h + '</div>';
  }

  function renderList() {
    var listEl = $('aracs-cloud-list'), footEl = $('aracs-cloud-foot');
    if (!listEl) return;
    listEl.classList.toggle('aracs-cloud-compact-list', !!view.compact);
    if (!isViewUnlocked()) { listEl.innerHTML = ''; if (footEl) footEl.innerHTML = ''; return; }
    var prevTop = listEl.scrollTop;
    var rows = view.filtered.slice(0, view.limit);
    var html = '';

    if (!rows.length) {
      if (view.loaded.length) {
        html = '<div class="aracs-cloud-empty">No entries match your current filters.' +
          (activeFilterCount() > 0 ? '<div style="margin-top:14px"><button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm" data-reset-filters="1">Reset all filters</button></div>' : '') +
          '</div>';
      } else {
        html = '<div class="aracs-cloud-empty">No audit logs recorded yet.<br>Modifications you make while signed in appear here with full before/after details — and are never deleted automatically.</div>';
      }
    } else {
      for (var i = 0; i < rows.length; i++) {
        var e = rows[i];
        var id = esc(e.id);
        var checked = view.selected[e.id] ? ' checked' : '';
        var expanded = view.expanded[e.id];
        var cls = 'aracs-cloud-row' + (view.selected[e.id] ? ' aracs-cloud-row-sel' : '');
        html += '<div class="' + cls + '">' +
          '<div class="aracs-cloud-row-head" data-row-id="' + id + '">' +
            '<input type="checkbox" class="aracs-cloud-check" data-check-id="' + id + '"' + checked + ' aria-label="Select log entry">' +
            '<div class="aracs-cloud-row-main">' +
              '<div class="aracs-cloud-row-top">' +
                '<span class="aracs-cloud-badge ' + badgeClass(e) + '">' + esc(e.action) + '</span>' +
                '<span class="aracs-cloud-badge aracs-cloud-b-app">' + esc(e.app) + '</span>' +
                (e.category && e.category !== 'data' ? '<span class="aracs-cloud-badge aracs-cloud-b-app">' + esc(e.category) + '</span>' : '') +
                '<span class="aracs-cloud-actor">' + esc(e.actor_email || 'unknown') + '</span>' +
                '<span class="aracs-cloud-time">' + esc(fmtTime(e.created_at)) + '</span>' +
              '</div>' +
              '<div class="aracs-cloud-summary">' + esc(e.summary) + '</div>' +
            '</div>' +
            '<div class="aracs-cloud-row-side">' +
              '<span class="aracs-cloud-sync-flag' + (e.synced ? ' ok' : '') + '">' + (e.synced ? '☁ Synced' : '◌ Not synced') + '</span>' +
              '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm aracs-cloud-btn-outline-danger" data-del-id="' + id + '" title="Delete this log entry (password required)">Delete</button>' +
            '</div>' +
          '</div>' +
          (expanded ? renderDetailsHtml(e) : '') +
        '</div>';
      }
      if (view.filtered.length > view.limit) {
        html += '<button type="button" class="aracs-cloud-more" data-load-more="1">Load more (' + (view.filtered.length - view.limit) + ' remaining — show ' + view.pageSize + ' more)</button>';
      }
    }
    listEl.innerHTML = html;
    listEl.scrollTop = prevTop;
    if (footEl) {
      footEl.innerHTML = '<span>Showing ' + rows.length + ' of ' + view.filtered.length + ' matching (' + view.loaded.length + ' loaded · never auto-deleted)</span>' +
        '<span>Click any row to see exact before/after values · Only password-verified deletion removes logs</span>';
    }
  }

  // --- Insights / statistics for the current filtered set ---
  function renderStats() {
    var host = $('aracs-cloud-stats');
    if (!host) return;
    if (!view.showStats || !isViewUnlocked()) { host.innerHTML = ''; return; }

    var total = view.filtered.length, users = {}, apps = {}, actions = {};
    var added = 0, modified = 0, removed = 0, minT = Infinity, maxT = -Infinity;

    view.filtered.forEach(function (e) {
      var u = e.actor_email || 'unknown';
      users[u] = (users[u] || 0) + 1;
      var a = e.app || '—';
      apps[a] = (apps[a] || 0) + 1;
      var act = e.action || '—';
      actions[act] = (actions[act] || 0) + 1;

      var d = e.details || {};
      if (d.changes && d.changes.length) {
        for (var i = 0; i < d.changes.length; i++) {
          var k = changeKindOf(d.changes[i]);
          if (k === 'added') added++; else if (k === 'removed') removed++; else modified++;
        }
      } else if (e.action === 'INSERT') added++;
      else if (e.action === 'DELETE') removed++;
      else if (e.action === 'UPDATE') modified++;

      var t = Date.parse(e.created_at);
      if (!isNaN(t)) { if (t < minT) minT = t; if (t > maxT) maxT = t; }
    });

    function card(label, val, sub) {
      return '<div class="aracs-cloud-stat-card"><div class="aracs-cloud-stat-label">' + esc(label) + '</div>' +
        '<div class="aracs-cloud-stat-val">' + esc(val) + '</div>' +
        (sub ? '<div class="aracs-cloud-stat-sub">' + esc(sub) + '</div>' : '') + '</div>';
    }
    function barGroup(title, obj, topN) {
      var keys = Object.keys(obj).sort(function (a, b) { return obj[b] - obj[a] || a.localeCompare(b); });
      var max = keys.length ? obj[keys[0]] : 1;
      var h = '<div class="aracs-cloud-stat-group"><div class="aracs-cloud-stat-group-title">' + esc(title) + '</div>';
      if (!keys.length) return h + '<div style="color:#7c92a4;font-size:11px">No matching entries</div></div>';
      keys.slice(0, topN).forEach(function (k) {
        var pct = max ? Math.max(4, Math.round((obj[k] / max) * 100)) : 0;
        h += '<div class="aracs-cloud-bar-row" title="' + esc(k + ': ' + obj[k]) + '">' +
          '<span class="aracs-cloud-bar-name">' + esc(k) + '</span>' +
          '<span class="aracs-cloud-bar-track"><span class="aracs-cloud-bar-fill" style="width:' + pct + '%"></span></span>' +
          '<span class="aracs-cloud-bar-n">' + obj[k] + '</span></div>';
      });
      return h + '</div>';
    }

    var spanText = isFinite(minT) ? (fmtTime(new Date(minT).toISOString()) + ' → ' + fmtTime(new Date(maxT).toISOString())) : '—';
    host.innerHTML =
      '<div class="aracs-cloud-stat-cards">' +
        card('Matching entries', total, Object.keys(users).length + ' user(s) · ' + Object.keys(apps).length + ' app(s)') +
        card('Added / Modified / Removed', added + ' / ' + modified + ' / ' + removed, 'Field-level change counts') +
        card('Users in results', Object.keys(users).length, Object.keys(actions).length + ' distinct action(s)') +
        card('Time span', isFinite(minT) ? fmtTime(new Date(minT).toISOString()).split(' ')[0] : '—', spanText) +
      '</div>' +
      '<div class="aracs-cloud-stat-cols">' +
        barGroup('By app', apps, 6) +
        barGroup('By user', users, 6) +
        barGroup('By action', actions, 6) +
      '</div>';
  }

  // --- Export (respects current filters and sort order) ---
  function exportJson() {
    if (!isViewUnlocked()) return;
    var data = view.filtered.map(function (e) {
      var copy = {};
      Object.keys(e).forEach(function (k) { if (k !== 'synced') copy[k] = e[k]; });
      return copy;
    });
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    a.href = url;
    a.download = 'aracs-audit-logs-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1000);
    NS.recordLog({
      category: 'data', action: 'EXPORT',
      summary: 'Exported ' + data.length + ' audit log entries as JSON backup',
      details: { format: 'json', count: data.length, filter: filterSnapshot() }
    });
  }

  function csvCell(v) {
    var s = v === null || v === undefined ? '' : (typeof v === 'string' ? v : JSON.stringify(v));
    if (/^[=+@]/.test(s)) s = "'" + s; // prevent spreadsheet formula injection
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function shortVal(v) {
    if (v === null || v === undefined) return '';
    var s = typeof v === 'string' ? v : JSON.stringify(v);
    return s.length > 140 ? s.slice(0, 137) + '…' : s;
  }

  function exportCsv() {
    if (!isViewUnlocked()) return;
    var head = ['id', 'created_at', 'actor_email', 'app', 'category', 'action', 'summary', 'storage_key', 'device_id', 'synced', 'change_count', 'changes'];
    var lines = [head.map(csvCell).join(',')];
    view.filtered.forEach(function (e) {
      var d = e.details || {}, changes = d.changes || [];
      var summaryChanges = changes.map(function (c) { return c.field + ': ' + shortVal(c.before) + ' -> ' + shortVal(c.after); }).join(' | ');
      lines.push([
        e.id, e.created_at, e.actor_email || '', e.app || '', e.category || 'data', e.action || '',
        e.summary || '', e.storage_key || d.target || '', e.device_id || '', e.synced ? 'yes' : 'no',
        String(changes.length), summaryChanges
      ].map(csvCell).join(','));
    });
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    a.href = url;
    a.download = 'aracs-audit-logs-' + stamp + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1000);
    NS.recordLog({
      category: 'data', action: 'EXPORT',
      summary: 'Exported ' + view.filtered.length + ' audit log entries as CSV spreadsheet',
      details: { format: 'csv', count: view.filtered.length, filter: filterSnapshot() }
    });
  }

  // --- Saved filter views (settings only — never log content) ---
  function readPresets() {
    try {
      var raw = NS.nativeLS.get(PRESETS_LS_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === 'object' ? obj : {};
    } catch (e) { return {}; }
  }

  function writePresets(map) {
    try { NS.nativeLS.set(PRESETS_LS_KEY, JSON.stringify(map || {})); } catch (e) {}
  }

  function refreshPresetSelect(selectName) {
    var sel = $('aracs-cloud-preset-select');
    if (!sel) return;
    var map = readPresets();
    var names = Object.keys(map).sort(function (a, b) { return a.localeCompare(b); });
    var html = '<option value="">Saved views…</option>';
    names.forEach(function (n) { html += '<option value="' + esc(n) + '">' + esc(n) + '</option>'; });
    sel.innerHTML = html;
    if (selectName && map[selectName]) sel.value = selectName;
    var delBtn = $('aracs-cloud-preset-del');
    if (delBtn) delBtn.disabled = !sel.value;
  }

  function renderPresetSelection(name) {
    var sel = $('aracs-cloud-preset-select');
    if (sel) sel.value = name || '';
    var delBtn = $('aracs-cloud-preset-del');
    if (delBtn) delBtn.disabled = !(sel && sel.value);
  }

  function saveCurrentPreset() {
    var inp = $('aracs-cloud-preset-name');
    var name = inp ? String(inp.value || '').trim() : '';
    if (!name) {
      toast('Enter a name for this filter view first.', 'error');
      if (inp) inp.focus();
      return;
    }
    var map = readPresets();
    map[name] = filterSnapshot();
    writePresets(map);
    refreshPresetSelect(name);
    if (inp) inp.value = '';
    toast('Filter view "' + name + '" saved.', 'success');
  }

  function deleteSelectedPreset() {
    var sel = $('aracs-cloud-preset-select');
    var name = sel ? sel.value : '';
    if (!name) return;
    var map = readPresets();
    delete map[name];
    writePresets(map);
    refreshPresetSelect('');
    toast('Saved view "' + name + '" deleted.', 'success');
  }

  // --- Status refresh for header buttons ---
  function refreshStatus() {
    var u = NS.state.user;
    var email = u && u.email ? u.email : '';
    var cs = (NS.state.cloud && NS.state.cloud.state) || 'local';
    var ok = !!u && (cs === 'synced' || cs === 'syncing' || cs === 'local');

    var who = $('aracs-cloud-who');
    if (who) {
      who.innerHTML = '<span class="aracs-cloud-dot' + (u ? ' ok' : '') + '"></span>' + esc(email || 'Not signed in');
      who.title = email ? ('Signed in as ' + email) : 'Not signed in — sign in to attribute and sync logs';
    }
    var barAuth = $('aracs-cloud-bar-auth');
    if (barAuth) barAuth.textContent = u ? 'Sign out' : 'Sign in';

    var dots = document.querySelectorAll('.aracs-cloud-app-dot');
    for (var i = 0; i < dots.length; i++) {
      dots[i].className = 'aracs-cloud-app-dot' + (ok ? ' ok' : '');
      dots[i].title = email ? ('Signed in: ' + email + ' · ' + (NS.state.cloud.message || '')) : 'Not signed in';
    }
    var whos = document.querySelectorAll('.aracs-cloud-app-who');
    for (var j = 0; j < whos.length; j++) {
      whos[j].textContent = email || 'Sign in';
      whos[j].title = email ? ('Signed in as ' + email) : 'Click Logs to sign in';
    }
    renderStatusBar();
  }

  function refreshLogs() {
    if (isViewUnlocked()) loadAndRenderLogs();
    refreshStatus();
  }

  function onExternalChange(type) {
    if (!NS.state.user || type === 'logout' || type === 'auth-reset') {
      // Lock/hide the viewer UI when signed out — NEVER delete the logs themselves.
      var m = $('aracs-cloud-logs-modal');
      if (view.open || view.unlocked || (m && m.classList.contains('aracs-cloud-open'))) {
        lockLogsViewer({});
      }
      refreshStatus();
      return;
    }
    refreshStatus();
    if (isViewUnlocked()) loadAndRenderLogs();
  }

  function doSignOutFlow() {
    lockLogsViewer({}); // closes viewer UI only; store and cloud logs stay intact
    NS.auth.signOut().then(function () {
      toast('Signed out of ARACS Workspace. Logs were kept (not deleted).', 'success');
      refreshStatus();
    });
  }

  function wireEvents() {
    var authForm = $('aracs-cloud-auth-form');
    if (authForm) authForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = ($('aracs-cloud-auth-email').value || '').trim();
      var pwEl = $('aracs-cloud-auth-pw');
      var pw = pwEl.value || '';
      showErr('aracs-cloud-auth-err', '');
      if (!email || !pw) { showErr('aracs-cloud-auth-err', 'Email and password are required.'); return; }
      var btn = $('aracs-cloud-auth-submit');
      btn.disabled = true; btn.textContent = 'Signing in…';
      NS.auth.signIn(email, pw).then(function (user) {
        pw = ''; pwEl.value = '';
        btn.disabled = false; btn.textContent = 'Sign In';
        closeAuth(true);
        toast('Signed in as ' + user.email, 'success');
        refreshStatus();
      }, function (err) {
        pw = ''; pwEl.value = '';
        btn.disabled = false; btn.textContent = 'Sign In';
        showErr('aracs-cloud-auth-err', (err && err.message) ? err.message : 'Sign-in failed. Check credentials.');
      });
    });

    var pwForm = $('aracs-cloud-pw-form');
    if (pwForm) pwForm.addEventListener('submit', handlePasswordSubmit);

    function onInput(id, fn) {
      var el = $(id);
      if (!el) return;
      var evt = (el.tagName || '').toLowerCase() === 'input' && el.type !== 'checkbox' ? 'input' : 'change';
      el.addEventListener(evt, function () { fn(el); view.limit = view.pageSize || 150; applyFilter(); });
    }

    onInput('aracs-cloud-search', function (el) { view.search = el.value; });
    onInput('aracs-cloud-filter-app', function (el) { view.app = el.value; });
    onInput('aracs-cloud-filter-cat', function (el) { view.cat = el.value; updateCatChips({ data: 0, auth: 0, security: 0, preference: 0, all: 0 }, true); });
    onInput('aracs-cloud-filter-action', function (el) { view.action = el.value; });
    onInput('aracs-cloud-filter-actor', function (el) { view.actor = el.value; });
    onInput('aracs-cloud-filter-time', function (el) {
      view.timeRange = el.value;
      if (view.timeRange === 'custom') {
        view.advOpen = true;
        syncAdvVisibility();
        var fromEl = $('aracs-cloud-date-from');
        if (fromEl) setTimeout(function () { try { fromEl.focus(); } catch (e) {} }, 40);
      } else {
        view.dateFrom = ''; view.dateTo = '';
        var f = $('aracs-cloud-date-from'), t = $('aracs-cloud-date-to');
        if (f) f.value = ''; if (t) t.value = '';
      }
    });
    onInput('aracs-cloud-date-from', function (el) {
      view.dateFrom = el.value;
      if (view.dateFrom || view.dateTo) view.timeRange = 'custom';
      var t = $('aracs-cloud-filter-time'); if (t) t.value = view.timeRange;
    });
    onInput('aracs-cloud-date-to', function (el) {
      view.dateTo = el.value;
      if (view.dateFrom || view.dateTo) view.timeRange = 'custom';
      var t = $('aracs-cloud-filter-time'); if (t) t.value = view.timeRange;
    });
    onInput('aracs-cloud-field', function (el) { view.field = el.value; });
    onInput('aracs-cloud-changetype', function (el) { view.changeType = el.value; });
    onInput('aracs-cloud-syncstate', function (el) { view.syncState = el.value; });
    onInput('aracs-cloud-device', function (el) { view.device = el.value; });
    onInput('aracs-cloud-sort', function (el) { view.sortBy = el.value; });
    onInput('aracs-cloud-pagesize', function (el) { view.pageSize = parseInt(el.value, 10) || 150; view.limit = view.pageSize; });

    var cp = $('aracs-cloud-compact');
    if (cp) cp.addEventListener('change', function () {
      view.compact = !!cp.checked;
      var listEl = $('aracs-cloud-list');
      if (listEl) listEl.classList.toggle('aracs-cloud-compact-list', view.compact);
    });

    var advBtn = $('aracs-cloud-toggle-adv');
    if (advBtn) advBtn.addEventListener('click', function () {
      view.advOpen = !view.advOpen;
      syncAdvVisibility();
      updateFilterBadge();
    });
    var stBtn = $('aracs-cloud-toggle-stats');
    if (stBtn) stBtn.addEventListener('click', function () {
      view.showStats = !view.showStats;
      syncAdvVisibility();
      renderStats();
    });
    var rst1 = $('aracs-cloud-reset-filters'), rst2 = $('aracs-cloud-reset-filters-top');
    if (rst1) rst1.addEventListener('click', function () { resetFilters(); });
    if (rst2) rst2.addEventListener('click', function () { resetFilters(); });

    $('aracs-cloud-sync-now').addEventListener('click', function () {
      if (!isViewUnlocked()) { openLogs(); return; }
      var b = $('aracs-cloud-sync-now');
      b.disabled = true; b.textContent = 'Syncing…';
      NS.auth.syncNow(true).then(function (r) {
        b.disabled = false; b.textContent = 'Sync now';
        if (!isViewUnlocked()) return;
        loadAndRenderLogs();
        if (r && r.ok) toast('Logs synced with cloud.', 'success');
        else if (r && r.reason === 'no-session') { lockLogsViewer({}); openAuth(false); }
        else if (r && r.reason === 'no-table') toast('Cloud sync service is unavailable on the server right now.', 'error');
        else toast('Sync not completed — check network and try again.', 'error');
      });
    });

    $('aracs-cloud-export').addEventListener('click', function () { if (isViewUnlocked()) exportJson(); });
    $('aracs-cloud-export-csv').addEventListener('click', function () { if (isViewUnlocked()) exportCsv(); });

    $('aracs-cloud-del-selected').addEventListener('click', function () {
      if (!isViewUnlocked()) return;
      var ids = Object.keys(view.selected).filter(function (k) { return view.selected[k]; });
      if (ids.length) NS.auth.requestDeleteAuditLogs(ids, 'selected');
    });

    $('aracs-cloud-clear-all').addEventListener('click', function () {
      if (!isViewUnlocked()) return;
      NS.auth.requestDeleteAuditLogs(null, 'clear all');
    });

    $('aracs-cloud-select-page').addEventListener('click', function () {
      view.filtered.slice(0, view.limit).forEach(function (e) { view.selected[e.id] = true; });
      renderList(); updateBulkBar();
    });
    $('aracs-cloud-select-matching').addEventListener('click', function () {
      view.filtered.forEach(function (e) { view.selected[e.id] = true; });
      renderList(); updateBulkBar();
    });
    $('aracs-cloud-clear-sel').addEventListener('click', function () { clearSelection(); renderList(); });

    var pSel = $('aracs-cloud-preset-select');
    if (pSel) pSel.addEventListener('change', function () {
      var name = pSel.value;
      var delBtn = $('aracs-cloud-preset-del');
      if (delBtn) delBtn.disabled = !name;
      if (!name) return;
      var map = readPresets(), p = map[name];
      if (!p || typeof p !== 'object') return;
      FILTER_KEYS.forEach(function (k) { if (p[k] !== undefined) view[k] = p[k]; });
      view.limit = view.pageSize || 150;
      view.selected = Object.create(null);
      syncFilterControls();
      applyFilter();
    });
    var pSave = $('aracs-cloud-preset-save');
    if (pSave) pSave.addEventListener('click', saveCurrentPreset);
    var pName = $('aracs-cloud-preset-name');
    if (pName) pName.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); saveCurrentPreset(); }
    });
    var pDel = $('aracs-cloud-preset-del');
    if (pDel) pDel.addEventListener('click', deleteSelectedPreset);

    $('aracs-cloud-list').addEventListener('change', function (ev) {
      var t = ev.target;
      if (t && t.getAttribute('data-check-id')) {
        var id = t.getAttribute('data-check-id');
        if (t.checked) view.selected[id] = true; else delete view.selected[id];
        renderList(); updateBulkBar();
      }
    });

    root.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;

      var closeBtn = t.closest('[data-cloud-close]');
      if (closeBtn) {
        var target = closeBtn.getAttribute('data-cloud-close');
        if (target === 'aracs-cloud-auth-modal') closeAuth(true);
        else if (target === 'aracs-cloud-logs-modal') closeLogs();
        else closeOverlay(target);
        return;
      }
      if (t.closest('[data-cloud-dismiss-auth]')) { closeAuth(true); return; }
      if (t.closest('[data-cloud-close-pw]')) {
        if (!pwState.busy) closePasswordModal();
        return;
      }

      var chip = t.closest('[data-cat-chip]');
      if (chip) {
        view.cat = chip.getAttribute('data-cat-chip');
        view.limit = view.pageSize || 150;
        var fCat = $('aracs-cloud-filter-cat'); if (fCat) fCat.value = view.cat;
        updateCatChips({ data: 0, auth: 0, security: 0, preference: 0, all: 0 }, true);
        applyFilter();
        return;
      }
      if (t.closest('[data-reset-filters]')) { resetFilters(); return; }

      var delBtn = t.closest('[data-del-id]');
      if (delBtn) {
        ev.stopPropagation();
        var id = delBtn.getAttribute('data-del-id');
        NS.auth.requestDeleteAuditLogs([id], 'single entry');
        return;
      }
      if (t.closest('.aracs-cloud-check') || t.closest('input[type=checkbox]')) return;
      if (t.closest('[data-load-more]')) { view.limit += view.pageSize || 150; renderList(); return; }
      if (t.closest('[data-status-signin]')) { openAuth(false); return; }
      if (t.closest('[data-status-signout]')) { doSignOutFlow(); return; }

      var head = t.closest('.aracs-cloud-row-head');
      if (head) {
        var rid = head.getAttribute('data-row-id');
        if (view.expanded[rid]) delete view.expanded[rid]; else view.expanded[rid] = true;
        renderList();
      }
    });

    // Escape closes our topmost modal first without leaking Escape into underlying apps.
    window.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      var pwEl = $('aracs-cloud-pw-modal'), authEl = $('aracs-cloud-auth-modal'), logsEl = $('aracs-cloud-logs-modal');
      if (pwEl && pwEl.classList.contains('aracs-cloud-open')) {
        ev.preventDefault(); ev.stopImmediatePropagation();
        if (!pwState.busy) closePasswordModal();
      } else if (authEl && authEl.classList.contains('aracs-cloud-open')) {
        ev.preventDefault(); ev.stopImmediatePropagation();
        closeAuth(true);
      } else if (logsEl && logsEl.classList.contains('aracs-cloud-open')) {
        ev.preventDefault(); ev.stopImmediatePropagation();
        closeLogs();
      }
    }, true);

    // Top window bar buttons (index.html)
    var openBtn = $('aracs-cloud-open-logs');
    if (openBtn) openBtn.addEventListener('click', function () { openLogs(); });
    var barAuth = $('aracs-cloud-bar-auth');
    if (barAuth) barAuth.addEventListener('click', function () { if (NS.state.user) doSignOutFlow(); else openAuth(false); });

    // Standalone app button (also inserted into app headers on init)
    var appBtn = $('aracs-cloud-app-logs-btn');
    if (appBtn) {
      appBtn.addEventListener('click', function () {
        openLogs();
      });
      if (!appBtn.querySelector('.aracs-cloud-app-dot')) {
        appBtn.insertAdjacentHTML('afterbegin', '<span class="aracs-cloud-app-dot"></span>');
      }
      if (appBtn.parentNode && !appBtn.parentNode.querySelector('.aracs-cloud-app-who')) {
        var who = document.createElement('span');
        who.className = 'aracs-cloud-app-who hidden lg:inline-block';
        who.style.cssText = 'color:inherit;font-size:11px;font-weight:600;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-right:2px;vertical-align:middle';
        appBtn.parentNode.insertBefore(who, appBtn);
      }
    }

    window.addEventListener('storage', function (ev) {
      if (ev.key && ev.key === NS.CFG.storageKey) {
        if (!ev.newValue) {
          NS.state.session = null;
          NS.state.user = null;
          lockLogsViewer({}); // hide viewer UI only; never delete logs
          refreshStatus();
          return;
        }
        if (NS.sb) NS.sb.auth.getSession().then(function (r) {
          var sess = (r.data && r.data.session) || null;
          if (!sess || !sess.user) {
            if (!NS.nativeLS.get(NS.CFG.storageKey || 'aracs_cloud_auth_session')) {
              NS.state.session = null; NS.state.user = null;
              lockLogsViewer({});
              refreshStatus();
            }
            return;
          }
          var prevId = NS.state.user ? NS.state.user.id : null;
          NS.state.session = sess;
          NS.state.user = sess.user || null;
          if (prevId && prevId !== NS.state.user.id) lockLogsViewer({});
          refreshStatus();
        });
      }
    });
  }

  NS.ui = {
    openLogs: openLogs,
    closeLogs: closeLogs,
    lockLogs: function () { lockLogsViewer({}); },
    purgeLogsUI: purgeLogsUI,
    openAuth: openAuth,
    promptPassword: promptPassword,
    toast: toast,
    refreshStatus: refreshStatus,
    refreshLogs: refreshLogs,
    resetFilters: resetFilters,
    clearSelection: clearSelection,
    onExternalChange: onExternalChange,
    _view: view
  };

  function boot() {
    buildRoot();
    // No store.clearAll() at boot: stored in-memory logs are never wiped automatically.
    NS.init();
    refreshStatus();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
