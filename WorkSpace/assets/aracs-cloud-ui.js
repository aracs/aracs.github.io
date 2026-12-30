/*
 * ARACS Cloud — UI layer: sign-in modal, audit logs viewer, password-protected
 * deletion dialog, toasts, and header buttons. Loads after aracs-cloud.js.
 */
(function () {
  'use strict';
  var NS = window.ARACSCloud;
  if (!NS || !NS.core || NS.__uiLoaded) return;
  NS.__uiLoaded = true;

  var esc = NS.core.esc, store = NS.core.store;
  var root = null;

  var view = {
    open: false,
    loaded: [],
    filtered: [],
    search: '',
    app: 'all',
    cat: 'data',
    limit: 150,
    selected: Object.create(null),
    expanded: Object.create(null),
    unlocked: false,
    unlockUserId: null
  };
  var pwState = { open: false, busy: false, opts: null };
  var viewSyncTimer = null;

  function $(id) { return document.getElementById(id); }

  function badgeClass(e) {
    if (e.category === 'security') return e.action === 'LOG_DELETE_DENIED' ? 'aracs-cloud-b-sec' : 'aracs-cloud-b-delete';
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
          '<div class="aracs-cloud-toolbar">' +
            '<input type="text" class="aracs-cloud-input" id="aracs-cloud-search" placeholder="Search user, summary, field…" autocomplete="off">' +
            '<select class="aracs-cloud-select" id="aracs-cloud-filter-app" aria-label="Filter by app">' +
              '<option value="all">All apps</option><option value="Workspace">Workspace</option>' +
              '<option value="Facture Suite">Facture Suite</option><option value="MoneyFlow">MoneyFlow</option>' +
              '<option value="Vision Pro">Vision Pro</option><option value="WorkSuite Pro">WorkSuite Pro</option>' +
            '</select>' +
            '<select class="aracs-cloud-select" id="aracs-cloud-filter-cat" aria-label="Filter by log type">' +
              '<option value="data">Data changes</option><option value="all">All log types</option>' +
              '<option value="security">Log deletions &amp; security</option><option value="auth">Sign-ins / Auth</option>' +
              '<option value="preference">UI preferences</option>' +
            '</select>' +
            '<div class="aracs-cloud-spacer"></div>' +
            '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm" id="aracs-cloud-export">Export JSON</button>' +
            '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm aracs-cloud-btn-outline-danger" id="aracs-cloud-del-selected" disabled>Delete selected</button>' +
            '<button type="button" class="aracs-cloud-btn aracs-cloud-btn-sm aracs-cloud-btn-outline-danger" id="aracs-cloud-clear-all">Clear all</button>' +
          '</div>' +
          '<div class="aracs-cloud-bulk" id="aracs-cloud-bulkbar" style="display:none">' +
            '<span id="aracs-cloud-sel-count">0 selected</span>' +
            '<button type="button" class="aracs-cloud-link-btn" id="aracs-cloud-select-page">Select all shown</button>' +
            '<button type="button" class="aracs-cloud-link-btn" id="aracs-cloud-clear-sel">Clear selection</button>' +
          '</div>' +
          '<div class="aracs-cloud-list" id="aracs-cloud-list"></div>' +
          '<div class="aracs-cloud-foot" id="aracs-cloud-foot"></div>' +
        '</div>' +
      '</div>' +

      '<div id="aracs-cloud-toasts"></div>';
    document.body.appendChild(root);

    wireEvents();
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
    pwState.opts = pwState.opts;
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

  // --- Logs viewer (password-gated, memory-only) ---
  function isViewUnlocked() {
    return !!(view.open && view.unlocked && view.unlockUserId && NS.state.user && NS.state.user.id === view.unlockUserId);
  }

  function lockAndPurgeLogs(opts) {
    opts = opts || {};
    view.open = false;
    view.unlocked = false;
    view.unlockUserId = null;
    view.loaded = [];
    view.filtered = [];
    view.search = '';
    view.app = 'all';
    view.cat = 'data';
    view.limit = 150;
    view.selected = Object.create(null);
    view.expanded = Object.create(null);
    NS.state.logsViewerOpen = false;
    NS.state.logsUnlocked = false;
    if (viewSyncTimer) { clearInterval(viewSyncTimer); viewSyncTimer = null; }

    var listEl = $('aracs-cloud-list'); if (listEl) listEl.innerHTML = '';
    var footEl = $('aracs-cloud-foot'); if (footEl) footEl.innerHTML = '';
    var barEl = $('aracs-cloud-bulkbar'); if (barEl) barEl.style.display = 'none';
    var sInp = $('aracs-cloud-search'); if (sInp) sInp.value = '';
    var fA = $('aracs-cloud-filter-app'); if (fA) fA.value = 'all';
    var fC = $('aracs-cloud-filter-cat'); if (fC) fC.value = 'data';
    closeOverlay('aracs-cloud-logs-modal');
    updateBulkBar();

    if (opts.closePassword || (pwState.open && optsIsViewPrompt())) closePasswordModal();
    if (opts.purgeStore !== false) { try { store.clearAll(); } catch (e) {} }
  }

  function unlockLogsForUser(user) {
    view.unlocked = true;
    view.unlockUserId = user.id;
    view.open = true;
    view.loaded = [];
    view.filtered = [];
    view.search = '';
    view.app = 'all';
    view.cat = 'data';
    view.limit = 150;
    view.selected = Object.create(null);
    view.expanded = Object.create(null);
    var sInp = $('aracs-cloud-search'); if (sInp) sInp.value = '';
    var fA = $('aracs-cloud-filter-app'); if (fA) fA.value = 'all';
    var fC = $('aracs-cloud-filter-cat'); if (fC) fC.value = 'data';
    NS.state.logsViewerOpen = true;
    NS.state.logsUnlocked = true;
    openOverlay('aracs-cloud-logs-modal');
    renderStatusBar();
    loadAndRenderLogs();

    if (NS.auth && NS.auth.syncNow) {
      NS.auth.syncNow(true).then(function () {
        if (isViewUnlocked()) loadAndRenderLogs();
      });
    }
    if (viewSyncTimer) clearInterval(viewSyncTimer);
    viewSyncTimer = setInterval(function () {
      if (!isViewUnlocked()) { lockAndPurgeLogs({ purgeStore: true }); return; }
      if (document.visibilityState !== 'hidden' && NS.auth && NS.auth.syncNow) NS.auth.syncNow(false);
    }, 12000);
  }

  function openLogs() {
    if (!NS.IS_TOP && window.top && window.top.ARACSCloud && window.top.ARACSCloud !== window.ARACSCloud) {
      try { window.top.ARACSCloud.ui.openLogs(); return; } catch (e) {}
    }
    // Every open starts locked and requires a fresh signed-in session + access password.
    lockAndPurgeLogs({ purgeStore: true, closePassword: true });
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
        headerSub: 'Audit logs are restricted — access is locked on close and sign-out',
        description: 'Audit logs are only visible after entering the access password. They are held in memory only and are wiped when closed or signed out.',
        label: 'Access password',
        placeholder: 'Enter access password',
        confirmText: 'Unlock Logs',
        errorText: 'Incorrect password. Access denied.',
        danger: false,
        onAuthorized: function () {
          return NS.auth.ensureFreshSession().then(function (freshUser) {
            if (!freshUser) {
              lockAndPurgeLogs({ purgeStore: true });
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
    lockAndPurgeLogs({ purgeStore: true, closePassword: true });
  }

  function purgeLogsUI(opts) {
    lockAndPurgeLogs(opts || { purgeStore: true, closePassword: true });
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
      '<span>Store: <b>In-memory only (wiped on close &amp; sign-out)</b></span>' +
      '<span>User: <b>' + esc(u && u.email ? u.email : 'not signed in') + '</b></span>' +
      (u
        ? '<button type="button" class="aracs-cloud-link-btn" data-status-signout="1">Sign out</button>'
        : '<button type="button" class="aracs-cloud-link-btn" data-status-signin="1">Sign in to sync</button>');

    if (cs.message && (cs.state === 'error' || cs.state === 'no-table')) {
      html += '<span style="font-size:11px;color:#7c5b12;flex-basis:100%">' + esc(cs.message) + '</span>';
    }
    bar.innerHTML = html;
  }

  function loadAndRenderLogs() {
    if (!isViewUnlocked()) {
      if (view.loaded.length || view.filtered.length) lockAndPurgeLogs({ purgeStore: true });
      return;
    }
    store.getAll().then(function (list) {
      if (!isViewUnlocked()) return;
      view.loaded = (list || []).filter(function (e) { return e.category !== 'sync'; });
      applyFilter();
    });
  }

  function applyFilter() {
    if (!isViewUnlocked()) return;
    var q = view.search.trim().toLowerCase();
    view.filtered = view.loaded.filter(function (e) {
      if (e.category === 'sync') return false;
      if (view.cat !== 'all' && (e.category || 'data') !== view.cat) return false;
      if (view.app !== 'all' && e.app !== view.app) return false;
      if (q) {
        var hay = (String(e.summary || '') + ' ' + String(e.actor_email || '') + ' ' + String(e.app || '') + ' ' + String(e.action || '') + ' ' + String(e.storage_key || '') + ' ' + JSON.stringify(e.details || {})).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    renderList();
    updateBulkBar();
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
    if (!isViewUnlocked()) { listEl.innerHTML = ''; if (footEl) footEl.innerHTML = ''; return; }
    var prevTop = listEl.scrollTop;
    var rows = view.filtered.slice(0, view.limit);
    var html = '';

    if (!rows.length) {
      html = '<div class="aracs-cloud-empty">' +
        (view.loaded.length ? 'No entries match your current search/filter. ' : 'No audit logs recorded yet.<br>Any modification you make in the apps will appear here with full before/after details.') +
        '</div>';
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
        html += '<button type="button" class="aracs-cloud-more" data-load-more="1">Load more (' + (view.filtered.length - view.limit) + ' remaining)</button>';
      }
    }
    listEl.innerHTML = html;
    listEl.scrollTop = prevTop;
    if (footEl) {
      footEl.innerHTML = '<span>Showing ' + rows.length + ' of ' + view.filtered.length + ' matching (' + view.loaded.length + ' in memory)</span>' +
        '<span>Click any row to see exact before/after values · Deleting logs always requires the password</span>';
    }
  }

  function exportJson() {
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
      details: { count: data.length, filter: { app: view.app, category: view.cat, search: view.search } }
    });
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
    if (type === 'logout' || type === 'auth-reset' || !NS.state.user) {
      if (view.open || view.loaded.length || type === 'logout' || type === 'auth-reset') {
        lockAndPurgeLogs({ purgeStore: true, closePassword: true });
      }
      refreshStatus();
      return;
    }
    refreshStatus();
    if (isViewUnlocked()) loadAndRenderLogs();
  }

  function doSignOutFlow() {
    lockAndPurgeLogs({ purgeStore: true, closePassword: true });
    NS.auth.signOut().then(function () {
      toast('Signed out of ARACS Workspace. Logs wiped from this device.', 'success');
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

    var search = $('aracs-cloud-search');
    if (search) search.addEventListener('input', function () { view.search = search.value; view.limit = 150; applyFilter(); });

    var fApp = $('aracs-cloud-filter-app');
    if (fApp) fApp.addEventListener('change', function () { view.app = fApp.value; view.limit = 150; applyFilter(); });

    var fCat = $('aracs-cloud-filter-cat');
    if (fCat) fCat.addEventListener('change', function () { view.cat = fCat.value; view.limit = 150; applyFilter(); });

    $('aracs-cloud-sync-now').addEventListener('click', function () {
      if (!isViewUnlocked()) { closeLogs(); openLogs(); return; }
      var b = $('aracs-cloud-sync-now');
      b.disabled = true; b.textContent = 'Syncing…';
      NS.auth.syncNow(true).then(function (r) {
        b.disabled = false; b.textContent = 'Sync now';
        if (!isViewUnlocked()) return;
        loadAndRenderLogs();
        if (r && r.ok) toast('Logs synced with cloud.', 'success');
        else if (r && r.reason === 'no-session') { lockAndPurgeLogs({ purgeStore: true }); openAuth(false); }
        else if (r && r.reason === 'no-table') toast('Cloud sync service is unavailable on the server right now.', 'error');
        else toast('Sync not completed — check network and console status.', 'error');
      });
    });

    $('aracs-cloud-export').addEventListener('click', function () { if (isViewUnlocked()) exportJson(); });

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
    $('aracs-cloud-clear-sel').addEventListener('click', function () { clearSelection(); renderList(); });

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

      var delBtn = t.closest('[data-del-id]');
      if (delBtn) {
        ev.stopPropagation();
        var id = delBtn.getAttribute('data-del-id');
        NS.auth.requestDeleteAuditLogs([id], 'single entry');
        return;
      }
      if (t.closest('.aracs-cloud-check') || t.closest('input[type=checkbox]')) return;
      if (t.closest('[data-load-more]')) { view.limit += 150; renderList(); return; }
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
          lockAndPurgeLogs({ purgeStore: true, closePassword: true });
          refreshStatus();
          return;
        }
        if (NS.sb) NS.sb.auth.getSession().then(function (r) {
          var sess = (r.data && r.data.session) || null;
          if (!sess || !sess.user) {
            if (!NS.nativeLS.get(NS.CFG.storageKey || 'aracs_cloud_auth_session')) {
              NS.state.session = null; NS.state.user = null;
              lockAndPurgeLogs({ purgeStore: true, closePassword: true });
              refreshStatus();
            }
            return;
          }
          var prevId = NS.state.user ? NS.state.user.id : null;
          NS.state.session = sess;
          NS.state.user = sess.user || null;
          if (!NS.state.user || (prevId && prevId !== NS.state.user.id)) {
            lockAndPurgeLogs({ purgeStore: true, closePassword: true });
          }
          refreshStatus();
        });
      }
    });
  }

  NS.ui = {
    openLogs: openLogs,
    closeLogs: closeLogs,
    lockLogs: function () { lockAndPurgeLogs({ purgeStore: true }); },
    purgeLogsUI: purgeLogsUI,
    openAuth: openAuth,
    promptPassword: promptPassword,
    toast: toast,
    refreshStatus: refreshStatus,
    refreshLogs: refreshLogs,
    clearSelection: clearSelection,
    onExternalChange: onExternalChange,
    _view: view
  };

  function boot() {
    buildRoot();
    store.clearAll();
    NS.init();
    refreshStatus();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
