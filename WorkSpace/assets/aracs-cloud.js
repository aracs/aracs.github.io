/*
 * ARACS Cloud — Auth, cloud sync for audit logs, modification capture hooks,
 * and password gate logic. App data sync lives in aracs-cloud-data.js.
 * Audit logs are NEVER deleted automatically (not on close, sign-out, or unload).
 * They are only removed by an explicit password-verified user deletion.
 */
(function () {
  'use strict';
  var NS = window.ARACSCloud;
  if (!NS || !NS.core || NS.__logicLoaded) return;
  NS.__logicLoaded = true;

  var core = NS.core, store = core.store, CFG = NS.CFG;
  var TABLE = CFG.table || 'aracs_audit_logs';
  var DELETE_RPC = CFG.deleteRpc || 'delete_aracs_audit_logs';
  var TAB_ID = core.uuid();
  var DEVICE_ID = core.getDeviceId();
  var sb = null, rtChannel = null;
  var bc = null;
  try { if (window.BroadcastChannel) { bc = new BroadcastChannel('aracs_audit_bus_v1'); } } catch (e) { bc = null; }

  NS.remoteLsRaw = Object.create(null);
  NS.suppressFactureHooks = false;

  // Pre-hydrate user from stored session so early edits are attributed correctly.
  try {
    var rawSess = NS.nativeLS.get(CFG.storageKey || '');
    if (rawSess) {
      var parsed = JSON.parse(rawSess);
      var sessObj = parsed && (parsed.user ? parsed : (parsed.session && parsed.session.user ? parsed.session : (parsed.currentSession || null)));
      if (sessObj && sessObj.user) { NS.state.user = sessObj.user; NS.state.session = sessObj; }
    }
  } catch (e) {}

  var netFetch = null;
  function getNetFetch() {
    if (netFetch) return netFetch;
    netFetch = function (input, init) {
      init = init || {};
      var maxAttempts = 4;
      var baseTimeout = 20000;
      function attempt(n) {
        var ctrl = new AbortController();
        var abortedByTimeout = false;
        var outerSignal = init.signal;
        var onOuterAbort = function () { try { ctrl.abort(); } catch (e) {} };
        if (outerSignal) {
          if (outerSignal.aborted) ctrl.abort();
          else outerSignal.addEventListener('abort', onOuterAbort, { once: true });
        }
        var timer = setTimeout(function () { abortedByTimeout = true; try { ctrl.abort(); } catch (e) {} }, baseTimeout);
        var opts = {};
        for (var k in init) if (Object.prototype.hasOwnProperty.call(init, k)) opts[k] = init[k];
        opts.signal = ctrl.signal;
        return fetch(input, opts).then(function (res) {
          clearTimeout(timer);
          if (outerSignal) outerSignal.removeEventListener('abort', onOuterAbort);
          if ((res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) && n < maxAttempts) {
            return new Promise(function (r) { setTimeout(r, 400 * Math.pow(2, n - 1) + Math.random() * 250); }).then(function () { return attempt(n + 1); });
          }
          return res;
        }, function (err) {
          clearTimeout(timer);
          if (outerSignal) outerSignal.removeEventListener('abort', onOuterAbort);
          var abortedByUser = outerSignal && outerSignal.aborted;
          if (abortedByUser) throw err;
          if (n < maxAttempts) {
            var delay = 350 * Math.pow(2, n - 1) + Math.floor(Math.random() * 200);
            return new Promise(function (r) { setTimeout(r, delay); }).then(function () { return attempt(n + 1); });
          }
          throw err;
        });
      }
      return attempt(1);
    };
    return netFetch;
  }

  function initClient() {
    if (sb) return sb;
    if (!window.supabase || !window.supabase.createClient || !CFG.url) return null;
    sb = window.supabase.createClient(CFG.url, CFG.publishableKey || CFG.anonKey, {
      auth: {
        storageKey: CFG.storageKey || 'aracs_cloud_auth_session',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false
      },
      global: {
        fetch: getNetFetch()
      }
    });
    NS.sb = sb;
    return sb;
  }
  initClient();

  NS.getClient = function () { return initClient(); };

  function setCloud(state, message) {
    NS.state.cloud = {
      state: state,
      message: message || '',
      lastSync: NS.state.cloud && NS.state.cloud.lastSync,
      realtime: !!(NS.state.cloud && NS.state.cloud.realtime)
    };
    if (NS.ui && NS.ui.refreshStatus) { try { NS.ui.refreshStatus(); } catch (e) {} }
  }
  NS.setCloud = setCloud;

  function isMissingCloudObj(err) {
    if (!err) return false;
    var code = String(err.code || '');
    var msg = String(err.message || err.msg || '');
    return code === 'PGRST205' || code === 'PGRST202' || code === '404' ||
      /could not find the table|could not find the function|does not exist|schema cache/i.test(msg);
  }

  NS.handleCloudError = function (err) {
    if (isMissingCloudObj(err)) setCloud('no-table', 'Cloud sync service is not available on the server.');
  };

  function notifyUI(type) {
    if (NS.ui && NS.ui.onExternalChange) { try { NS.ui.onExternalChange(type || 'refresh'); } catch (e) {} }
  }
  function notifyLocalUIOnly() { notifyUI('local-refresh'); }

  function applySessionToState(sess) {
    NS.state.session = sess || null;
    NS.state.user = sess && sess.user ? sess.user : null;
  }

  function handleSignedOutCleanup() {
    NS.state.session = null;
    NS.state.user = null;
    NS.state.logsUnlocked = false;
    NS.state.logsViewerOpen = false;
    // NEVER clear the log store on sign-out: logs are kept in memory and in the cloud.
    // Only lock/close the viewer UI so rows are hidden until signed in + password unlock.
    teardownRealtime();
    if (NS.dataSync) { try { NS.dataSync.onUserSignedOut(); } catch (e) {} }
    if (NS.ui && NS.ui.purgeLogsUI) { try { NS.ui.purgeLogsUI({ closePassword: true }); } catch (e) {} }
    setCloud('local', 'Sign in to sync across devices');
    notifyLocalUIOnly();
  }

  // --- Cross-tab bus ---
  if (bc) {
    bc.onmessage = function (ev) {
      var d = ev.data || {};
      if (!d || d.tab === TAB_ID) return;
      if (d.type === 'logout') {
        var client = initClient();
        var fallback = function () { handleSignedOutCleanup(); };
        if (client) {
          client.auth.getSession().then(function (r) {
            var sess = (r.data && r.data.session) || null;
            if (!sess || !sess.user) handleSignedOutCleanup();
            else { applySessionToState(sess); if (NS.ui && NS.ui.refreshStatus) NS.ui.refreshStatus(); }
          }, fallback);
        } else fallback();
      } else if (d.type === 'auth') {
        var c2 = initClient();
        if (!c2) return;
        c2.auth.getSession().then(function (r) {
          var sess = (r.data && r.data.session) || null;
          if (!sess || !sess.user) {
            if (!NS.nativeLS.get(CFG.storageKey || 'aracs_cloud_auth_session')) handleSignedOutCleanup();
            return;
          }
          var prevId = NS.state.user ? NS.state.user.id : null;
          applySessionToState(sess);
          if (prevId && prevId !== sess.user.id) {
            // Lock viewer on account switch without deleting any logs.
            if (NS.ui && NS.ui.purgeLogsUI) { try { NS.ui.purgeLogsUI({ closePassword: true }); } catch (e) {} }
          }
          ensureRealtime();
          syncNow(false);
          if (NS.dataSync) NS.dataSync.onUserSignedIn();
          if (NS.ui && NS.ui.refreshStatus) NS.ui.refreshStatus();
        });
      } else if (d.type === 'logs-changed') {
        if (NS.state.logsViewerOpen && NS.state.user) syncNow(false);
        else if (NS.ui && NS.ui.onExternalChange) notifyUI('logs-external');
      } else if (d.type === 'reseed-request') {
        if (NS.state.user && NS.dataSync) NS.dataSync.reseedAllState();
      }
    };
  }

  // No pagehide/unload purge: logs are never deleted automatically.

  function toRemoteRow(e) {
    return {
      id: e.id,
      created_at: e.created_at,
      actor_id: e.actor_id || null,
      actor_email: e.actor_email || '',
      app: e.app || 'Workspace',
      category: e.category || 'data',
      action: e.action || 'UPDATE',
      summary: e.summary || '',
      storage_key: e.storage_key || null,
      device_id: e.device_id || null,
      details: e.details || {}
    };
  }

  // --- Audit log capture (in-memory only, only while signed in) ---
  function recordLog(opts) {
    opts = opts || {};
    if (!NS.state.user) return Promise.resolve(null); // never accumulate logs while signed out
    try {
      var u = NS.state.user;
      var cleanDet = core.cleanClone(core.redactSecrets(opts.details || {}));
      if (!cleanDet || typeof cleanDet !== 'object') cleanDet = { note: String(cleanDet) };
      cleanDet.page = (location.pathname.split('/').pop() || 'index.html');
      var cat = opts.category || 'data';
      if (cat === 'sync') return Promise.resolve(null);
      var entry = {
        id: core.uuid(),
        created_at: new Date().toISOString(),
        actor_id: opts.actorId !== undefined ? opts.actorId : (u ? u.id : null),
        actor_email: opts.actorEmail || (u && u.email ? u.email : 'not signed in'),
        app: opts.app || NS.APP_NAME,
        category: cat,
        action: opts.action || 'UPDATE',
        summary: String(opts.summary || 'Data modified').slice(0, 700),
        storage_key: opts.storageKey || null,
        device_id: DEVICE_ID,
        details: cleanDet,
        synced: false
      };
      return store.put(entry).then(function () {
        schedulePush();
        return entry;
      });
    } catch (err) {
      return Promise.resolve(null);
    }
  }
  NS.recordLog = recordLog;

  // --- Auth ---
  function signIn(email, password) {
    var client = initClient();
    if (!client) return Promise.reject(new Error('Cloud sync client is not available.'));
    return client.auth.signInWithPassword({ email: String(email || '').trim(), password: String(password || '') }).then(function (res) {
      if (res.error) throw res.error;
      applySessionToState(res.data.session);
      if (NS.ui && NS.ui.refreshStatus) NS.ui.refreshStatus();
      ensureRealtime();
      if (bc) { try { bc.postMessage({ type: 'auth', tab: TAB_ID }); } catch (e) {} }
      // Queue AUTH_SIGN_IN locally (pushed in background) and resolve UI immediately.
      recordLog({
        category: 'auth',
        action: 'AUTH_SIGN_IN',
        summary: 'Signed in to ARACS Workspace as ' + res.data.user.email,
        details: { userId: res.data.user.id, email: res.data.user.email }
      });
      setTimeout(function () {
        if (!NS.state.user || NS.state.user.id !== res.data.user.id) return;
        syncNow(false).catch(function () { return { ok: false }; });
      }, 250);
      if (NS.dataSync) NS.dataSync.onUserSignedIn();
      return res.data.user;
    });
  }

  function directAuthLog(entry) {
    var client = initClient();
    if (!client || !entry) return Promise.resolve();
    var timeout = new Promise(function (resolve) { setTimeout(resolve, 3000); });
    var req = client.from(TABLE).insert(entry).then(function () {}, function () {});
    return Promise.race([req, timeout]);
  }

  function signOut() {
    var client = initClient();
    var prevUser = NS.state.user;
    // Audit the sign-out directly to the cloud (never left behind in local memory).
    var writeP = prevUser ? directAuthLog(toRemoteRow({
      id: core.uuid(),
      created_at: new Date().toISOString(),
      actor_id: prevUser.id,
      actor_email: prevUser.email || '',
      app: NS.APP_NAME,
      category: 'auth',
      action: 'AUTH_SIGN_OUT',
      summary: 'Signed out of ARACS Workspace (' + (prevUser.email || '') + ')',
      storage_key: null,
      device_id: DEVICE_ID,
      details: { userId: prevUser.id }
    })) : Promise.resolve();

    // Lock the logs viewer UI immediately without deleting logs — do not wait on network.
    handleSignedOutCleanup();
    if (bc) { try { bc.postMessage({ type: 'logout', tab: TAB_ID }); } catch (e) {} }

    var p = writeP.then(function () {
      if (!client) return Promise.resolve();
      return client.auth.signOut({ scope: 'local' }).catch(function () { return client.auth.signOut().catch(function () {}); });
    });
    return p.then(function () {
      NS.nativeLS.remove(CFG.storageKey || 'aracs_cloud_auth_session');
      handleSignedOutCleanup();
      if (NS.ui && NS.ui.refreshStatus) NS.ui.refreshStatus();
      return true;
    });
  }

  // --- Realtime channel (subscribed only while signed in) ---
  function ensureRealtime() {
    var client = initClient();
    if (!client || !NS.state.user || rtChannel) return;
    try {
      rtChannel = client.channel('aracs-live-' + TAB_ID.slice(0, 12))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: TABLE }, function (payload) {
          var row = payload && payload.new;
          if (!row || !NS.state.user) return;
          if (row.category === 'sync') {
            if (NS.dataSync) NS.dataSync.handleRemoteRow(row);
            return;
          }
          var copy = {};
          Object.keys(row).forEach(function (k) { copy[k] = row[k]; });
          copy.synced = true;
          store.put(copy).then(function (res) {
            if (res && NS.state.logsViewerOpen && NS.ui) notifyUI('live-log');
          });
        })
        .subscribe(function (status) {
          if (status === 'SUBSCRIBED') {
            NS.state.cloud.realtime = true;
            if (NS.ui && NS.ui.refreshStatus) NS.ui.refreshStatus();
          }
        });
    } catch (e) { rtChannel = null; }
  }

  function teardownRealtime() {
    if (!rtChannel) return;
    var ch = rtChannel;
    rtChannel = null;
    NS.state.cloud.realtime = false;
    try { if (sb) sb.removeChannel(ch); else ch.unsubscribe(); } catch (e) {}
  }

  // --- Audit log sync (never touches category = 'sync' state snapshots) ---
  var syncInFlight = null, pushTimer = null;

  function schedulePush() {
    if (!NS.state.user) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { pushTimer = null; syncNow(false); }, 1800);
  }

  function isSyncLeader() {
    var key = 'aracs_cloud_leader', now = Date.now();
    try {
      var cur = JSON.parse(NS.nativeLS.get(key) || 'null');
      if (!cur || cur.id === TAB_ID || now - cur.ts > 30000) {
        NS.nativeLS.set(key, JSON.stringify({ id: TAB_ID, ts: now }));
        return true;
      }
      return false;
    } catch (e) { return true; }
  }

  // Fetches all non-sync audit rows from the cloud in pages so history beyond
  // 600/1000 rows is never lost on reload/re-login. Sets complete=false if capped.
  function fetchAllRemoteLogs(client) {
    var pageSize = 1000, maxPages = 25, all = [], complete = true;
    function next(page) {
      return client.from(TABLE).select('*').neq('category', 'sync')
        .order('created_at', { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1)
        .then(function (res) {
          if (res.error) return { error: res.error };
          var rows = res.data || [];
          for (var i = 0; i < rows.length; i++) if (rows[i] && rows[i].category !== 'sync') all.push(rows[i]);
          if (rows.length === pageSize) {
            if (page + 1 < maxPages) return next(page + 1);
            complete = false;
          }
          return { rows: all, complete: complete };
        });
    }
    return next(0);
  }

  function syncNow(manual) {
    if (syncInFlight) return syncInFlight;
    var client = initClient();
    if (!client) { setCloud('error', 'Cloud sync client is unavailable'); return Promise.resolve({ ok: false, reason: 'no-client' }); }

    syncInFlight = client.auth.getSession().then(function (r) {
      var sess = (r.data && r.data.session) || null;
      if (!sess || !sess.user) {
        if (!NS.nativeLS.get(CFG.storageKey || 'aracs_cloud_auth_session')) handleSignedOutCleanup();
        return { ok: false, reason: 'no-session' };
      }
      applySessionToState(sess);

      setCloud('syncing', 'Syncing with cloud…');
      return store.getAll().then(function (all) {
        var pending = all.filter(function (e) { return !e.synced && e.category !== 'sync'; });
        var chain = Promise.resolve(true);

        function pushChunk(i) {
          if (i >= pending.length) return Promise.resolve(true);
          var chunk = pending.slice(i, i + 100);
          return client.from(TABLE).upsert(chunk.map(toRemoteRow), { onConflict: 'id', ignoreDuplicates: true }).then(function (res) {
            if (res.error) {
              if (isMissingCloudObj(res.error)) {
                setCloud('no-table', 'Cloud sync service is not available on the server.');
                return false;
              }
              setCloud('error', 'Cloud sync is temporarily unavailable — retrying automatically.');
              return false;
            }
            var marked = chunk.map(function (e) { e.synced = true; return e; });
            return store.putAll(marked).then(function () { return pushChunk(i + 100); });
          }, function () {
            setCloud('error', 'Offline — logs will sync when the connection returns.');
            return false;
          });
        }

        return pushChunk(0).then(function (pushedOk) {
          if (!pushedOk && NS.state.cloud.state === 'no-table') return { ok: false, reason: 'no-table' };
          return fetchAllRemoteLogs(client).then(function (out) {
            if (out.error) {
              if (isMissingCloudObj(out.error)) {
                setCloud('no-table', 'Cloud sync service is not available on the server.');
                return { ok: false, reason: 'no-table' };
              }
              setCloud('error', 'Cloud read error — will retry.');
              return { ok: false, reason: 'pull-error' };
            }
            var remote = out.rows, complete = out.complete;
            return Promise.all([store.getTombstoneSet(), store.getAll()]).then(function (pair) {
              var tomb = pair[0], localList = pair[1], localMap = {}, remoteIds = {};
              localList.forEach(function (e) { localMap[e.id] = e; });
              var toPut = [];
              remote.forEach(function (row) {
                if (row.category === 'sync') return;
                remoteIds[row.id] = true;
                if (tomb[row.id]) return;
                var loc = localMap[row.id];
                // Never overwrite an unpushed local entry with a remote row.
                if (!loc || loc.synced) {
                  var copy = {};
                  Object.keys(row).forEach(function (k) { copy[k] = row[k]; });
                  copy.synced = true;
                  toPut.push(copy);
                }
              });
              var staleIds = [];
              if (complete) {
                localList.forEach(function (e) { if (e.synced && !remoteIds[e.id] && e.category !== 'sync') staleIds.push(e.id); });
              }
              return store.putAll(toPut).then(function () {
                return staleIds.length ? store.deleteIds(staleIds, false) : null;
              }).then(function () {
                NS.state.cloud.lastSync = new Date().toISOString();
                setCloud('synced', 'Synced with cloud (' + remote.length + ' log entries)');
                notifyUI('sync');
                if (bc && manual) { try { bc.postMessage({ type: 'logs-changed', tab: TAB_ID }); } catch (e) {} }
                return { ok: true, count: remote.length };
              });
            });
          });
        });
      });
    }).catch(function () {
      setCloud('error', 'Sync failed — will retry automatically.');
      return { ok: false, reason: 'exception' };
    }).then(function (out) {
      syncInFlight = null;
      return out;
    }, function (err) {
      syncInFlight = null;
      throw err;
    });

    return syncInFlight;
  }

  setInterval(function () {
    if (NS.state.user && document.visibilityState !== 'hidden' && isSyncLeader()) syncNow(false);
  }, 25000);

  // --- Password verification & protected log deletion ---
  function verifyDeletePassword(pw) {
    return core.sha256Hex(NS.SALT_PREFIX + String(pw == null ? '' : pw)).then(function (hex) {
      return hex.toLowerCase() === String(NS.DELETE_HASH || '').toLowerCase();
    });
  }

  function logDeniedAttempt(opts, reason) {
    var isView = opts && opts.purpose === 'view';
    return recordLog({
      category: 'security',
      action: isView ? 'LOG_ACCESS_DENIED' : 'LOG_DELETE_DENIED',
      summary: isView
        ? 'Blocked audit log access attempt — wrong password (password itself is never logged)'
        : 'Blocked log-deletion attempt — wrong password (password itself is never logged)',
      details: { target: (opts && (opts.description || opts.title)) || 'audit logs', reason: reason || 'invalid_password' }
    });
  }

  function requestDeleteAuditLogs(idsOrNull, scopeLabel) {
    if (!NS.state.user) { if (NS.ui) NS.ui.toast('Sign in to delete logs.', 'error'); return; }
    store.getAll().then(function (all) {
      var targetCount = idsOrNull ? all.filter(function (e) { return idsOrNull.indexOf(e.id) !== -1; }).length : all.length;
      var desc = idsOrNull
        ? ('Delete ' + targetCount + ' selected audit log entr' + (targetCount === 1 ? 'y' : 'ies') + '? This cannot be undone.')
        : ('Delete ALL ' + targetCount + ' audit logs on this device and in the cloud? This cannot be undone.');

      NS.ui.promptPassword({
        title: 'Password required to delete logs',
        description: desc,
        scopeNote: scopeLabel || '',
        label: 'Log-deletion password',
        confirmText: 'Verify & Delete Logs',
        errorText: 'Incorrect password. Logs were NOT deleted.',
        danger: true,
        onAuthorized: function (pw) {
          return performAuditLogDeletion(idsOrNull, pw).then(function (out) {
            NS.ui.toast('Deleted ' + out.deletedCount + ' log(s). ' + out.remoteNote, 'success');
            return out;
          });
        }
      });
    });
  }

  var NIL_UUID = '00000000-0000-0000-0000-000000000000';

  function mapDeleteRpcError(err) {
    err = err || {};
    var code = String(err.code || '');
    if (code === '28000' || /invalid log-deletion password/i.test(err.message || '')) {
      return new Error('Incorrect password. Nothing was deleted on the server.');
    }
    if (code === '42501' || /not authenticated|permission denied/i.test(err.message || '')) {
      return new Error('Not authorized — sign in again and retry. Nothing was deleted.');
    }
    if (isMissingCloudObj(err)) {
      return new Error('Cloud log deletion service is unavailable. Nothing was deleted.');
    }
    return new Error('Could not delete logs on server (' + (err.message || 'request failed') + '). Nothing was deleted.');
  }

  function fetchAllRemoteLogIds() {
    var ids = [], pageSize = 1000, page = 0;
    function nextPage() {
      return sb.from(TABLE).select('id').order('created_at', { ascending: true })
        .range(page * pageSize, (page + 1) * pageSize - 1)
        .then(function (res) {
          if (res.error) throw mapDeleteRpcError(res.error);
          var rows = res.data || [];
          for (var i = 0; i < rows.length; i++) if (rows[i].id) ids.push(rows[i].id);
          page++;
          if (rows.length === pageSize && page < 50) return nextPage();
          return ids;
        });
    }
    return nextPage();
  }

  // The database safe-update guard rejects unconditional DELETEs (p_ids = null),
  // so clear-all passes explicit row IDs in batches. At least one RPC call is always
  // made (even when 0 IDs match) so the password is verified before any deletion.
  function deleteRemoteIdsBatched(ids, pw) {
    var chunks = [];
    if (!ids.length) chunks.push([NIL_UUID]);
    else for (var i = 0; i < ids.length; i += 400) chunks.push(ids.slice(i, i + 400));
    var totalDeleted = 0, chain = Promise.resolve();
    chunks.forEach(function (chunk) {
      chain = chain.then(function () {
        return sb.rpc(DELETE_RPC, { p_password: pw, p_ids: chunk }).then(function (res) {
          if (res.error) throw mapDeleteRpcError(res.error);
          if (res.data && typeof res.data.deleted === 'number') totalDeleted += res.data.deleted;
          return true;
        });
      });
    });
    return chain.then(function () { return totalDeleted; });
  }

  function performAuditLogDeletion(idsOrNull, pw) {
    if (!sb || !NS.state.user) return Promise.reject(new Error('You must be signed in to delete logs.'));
    return store.getAll().then(function (all) {
      var targets = idsOrNull ? all.filter(function (e) { return idsOrNull.indexOf(e.id) !== -1; }) : all;
      var ids = targets.map(function (e) { return e.id; });
      setCloud('syncing', 'Deleting logs via protected server function…');

      var fetchIdsP = idsOrNull === null ? fetchAllRemoteLogIds() : Promise.resolve(ids);
      return fetchIdsP.then(function (remoteIds) {
        return deleteRemoteIdsBatched(remoteIds, pw);
      }).catch(function (err) {
        var mapped = (err && err.message && /^Incorrect password|^Not authorized|^Cloud log|^Could not delete/.test(err.message))
          ? err : mapDeleteRpcError(err);
        if (NS.state.logsViewerOpen && NS.state.user) syncNow(false);
        throw mapped;
      }).then(function (delRemote) {
        var localDone = idsOrNull === null ? store.clearAll() : store.deleteIds(ids, true);
        return Promise.resolve(localDone).then(function () {
          var summaryCount = idsOrNull === null ? Math.max(targets.length, delRemote) : targets.length;
          var remoteNote = 'Deleted ' + delRemote + ' cloud rows.';
          NS.state.cloud.lastSync = new Date().toISOString();

          // Clear-all also removes sync snapshot rows from the shared table:
          // reseed current app data snapshots immediately so data sync continues uninterrupted.
          if (idsOrNull === null && NS.dataSync) {
            NS.dataSync.reseedAllState();
            if (bc) { try { bc.postMessage({ type: 'reseed-request', tab: TAB_ID }); } catch (e) {} }
          }

          return recordLog({
            category: 'security',
            action: 'LOG_DELETE',
            summary: 'Deleted ' + summaryCount + ' audit log(s) — password verified (requested by ' + (NS.state.user && NS.state.user.email ? NS.state.user.email : 'user') + ')',
            details: { deletedCount: summaryCount, scope: idsOrNull === null ? 'all' : 'selected' }
          }).then(function () {
            try {
              if (NS.ui && NS.ui.resetFilters) NS.ui.resetFilters({ category: 'all', silent: true });
              else if (NS.ui && NS.ui._view) { NS.ui._view.cat = 'all'; NS.ui._view.search = ''; }
            } catch (e) {}
            if (NS.ui) { NS.ui.clearSelection(); NS.ui.refreshLogs(); }
            notifyUI('logs-deleted');
            if (bc) { try { bc.postMessage({ type: 'logs-changed', tab: TAB_ID }); } catch (e) {} }
            return { deletedCount: summaryCount, remoteNote: remoteNote };
          });
        });
      });
    });
  }

  // --- Storage capture hooks ---
  var SKIP_SUBSTR = ['sb-', 'supabase'];
  function shouldSkipLocalKey(k) {
    k = String(k || '');
    if (!k) return true;
    if (k.indexOf('aracs_cloud') === 0 || k.indexOf('aracs-cloud') === 0) return true;
    if (k === 'aracs_facture_doc_v1') return true;
    if (k.slice(-4) === '_bak') return true;
    for (var i = 0; i < SKIP_SUBSTR.length; i++) if (k.indexOf(SKIP_SUBSTR[i]) === 0) return true;
    return false;
  }

  var UI_PREF_KEYS = {
    aracs_theme_v7: 1, aracs_theme_v6: 1, aracs_moneyflow_theme: 1, aracs_view_mode_v7: 1,
    aracs_show_projects_on_cards: 1, aracs_ribbon_pinned: 1, aracs_vision_current_board: 1,
    aracs_vision_view_mode: 1, aracs_vision_sort_by: 1
  };

  function storageMeta(k) {
    if (k === 'aracs_moneyflow_smart_v4') return { app: 'MoneyFlow', label: 'MoneyFlow records', ignoreKeys: ['theme'] };
    if (k === 'contacts_v7') return { app: 'WorkSuite Pro', label: 'Client contacts', ignoreKeys: [] };
    if (k === 'projects_v7') return { app: 'WorkSuite Pro', label: 'Project records', ignoreKeys: [] };
    if (k === 'custom_colors_v2') return { app: 'WorkSuite Pro', label: 'Category colors', ignoreKeys: [] };
    if (k === 'activity_types_v1') return { app: 'WorkSuite Pro', label: 'Activity types', ignoreKeys: [] };
    if (k === 'boards_v1') return { app: 'Vision Pro', label: 'Vision boards', ignoreKeys: [] };
    if (k === 'items_v1') return { app: 'Vision Pro', label: 'Vision items', ignoreKeys: [] };
    if (UI_PREF_KEYS[k] || /theme/i.test(k)) return { app: NS.APP_NAME, label: k, category: 'preference', action: 'PREFERENCE' };
    return { app: NS.APP_NAME, label: k, ignoreKeys: [] };
  }

  var lsPending = {};
  function scheduleLsDiff(k, beforeRaw, afterRaw, removedKey) {
    if (!NS.state.user) return;
    var p = lsPending[k];
    if (!p) {
      p = lsPending[k] = { before: beforeRaw, after: afterRaw, removed: !!removedKey, timer: null };
    } else {
      p.after = afterRaw;
      p.removed = !!removedKey;
    }
    if (p.timer) clearTimeout(p.timer);
    p.timer = setTimeout(function () {
      delete lsPending[k];
      try {
        if (NS.remoteLsRaw[k] !== undefined && NS.remoteLsRaw[k] === p.after) { delete NS.remoteLsRaw[k]; return; }
        if (p.before === p.after || !NS.state.user) return;
        var meta = storageMeta(k);
        var d = core.buildDiff(p.before, p.after, {
          rootLabel: '', label: meta.label, summaryPrefix: meta.label,
          ignoreKeys: meta.ignoreKeys, removedKey: p.removed, action: meta.action
        });
        if (!d.hasChanges) return;
        recordLog({ app: meta.app, category: meta.category || 'data', action: d.action, summary: d.summary, storageKey: k, details: d.details });
      } catch (e) {}
    }, 750);
  }

  function installLocalStorageHooks() {
    if (Storage.prototype.setItem.__aracsHooked) return;
    var origSet = Storage.prototype.setItem, origRemove = Storage.prototype.removeItem, origClear = Storage.prototype.clear;

    var wrappedSet = function (k, v) {
      var sKey = String(k);
      var intercept = false, prev = null;
      try { intercept = this === window.localStorage && !shouldSkipLocalKey(sKey); } catch (e) { intercept = false; }
      if (intercept) prev = NS.nativeLS.get(sKey);
      var out = origSet.apply(this, arguments);
      if (intercept) {
        if (NS.remoteLsRaw[sKey] !== undefined && NS.remoteLsRaw[sKey] === String(v)) delete NS.remoteLsRaw[sKey];
        else { try { scheduleLsDiff(sKey, prev, String(v), false); } catch (e) {} }
        if (NS.dataSync) { try { NS.dataSync.notifyStorageKey(sKey); } catch (e) {} }
      }
      return out;
    };
    var wrappedRemove = function (k) {
      var sKey = String(k);
      var intercept = false, prev = null;
      try { intercept = this === window.localStorage && !shouldSkipLocalKey(sKey); } catch (e) { intercept = false; }
      if (intercept) prev = NS.nativeLS.get(sKey);
      var out = origRemove.apply(this, arguments);
      if (intercept) {
        if (prev !== null) { try { scheduleLsDiff(sKey, prev, null, true); } catch (e) {} }
        if (NS.dataSync) { try { NS.dataSync.notifyStorageKey(sKey); } catch (e) {} }
      }
      return out;
    };
    var wrappedClear = function () {
      var intercept = false, beforeMap = {};
      try { intercept = this === window.localStorage; } catch (e) { intercept = false; }
      if (intercept) {
        for (var i = 0; i < this.length; i++) {
          var kk = this.key(i);
          if (!shouldSkipLocalKey(kk)) beforeMap[kk] = NS.nativeLS.get(kk);
        }
      }
      var out = origClear.apply(this, arguments);
      if (intercept) {
        var ks = Object.keys(beforeMap);
        if (ks.length && NS.state.user) {
          recordLog({
            category: 'data', action: 'DELETE', storageKey: 'localStorage.clear()',
            summary: 'Cleared all localStorage app data (' + ks.length + ' keys: ' + ks.slice(0, 5).join(', ') + (ks.length > 5 ? '…' : '') + ')',
            details: { clearedKeys: ks }
          });
        }
        if (NS.dataSync) { try { NS.dataSync.notifyStorageKey('aracs_moneyflow_smart_v4'); } catch (e) {} }
      }
      return out;
    };
    wrappedSet.__aracsHooked = true;
    Storage.prototype.setItem = wrappedSet;
    Storage.prototype.removeItem = wrappedRemove;
    Storage.prototype.clear = wrappedClear;
  }

  var lfPending = {};
  function installLocalforageHooks() {
    var lf = window.localforage;
    if (!lf || lf.__aracsLfHooked || typeof lf.setItem !== 'function') return;
    var origSet = lf.setItem, origGet = lf.getItem, origRemove = lf.removeItem;
    lf.__aracsLfHooked = true;

    function scheduleLf(key, beforeVal, afterVal, removed) {
      var p = lfPending[key];
      if (!p) p = lfPending[key] = { before: core.cleanClone(beforeVal), after: null, removed: false, timer: null };
      p.after = core.cleanClone(afterVal);
      p.removed = removed;
      if (p.timer) clearTimeout(p.timer);
      p.timer = setTimeout(function () {
        delete lfPending[key];
        try {
          if (!NS.state.user) return;
          var meta = storageMeta(key);
          var d = core.buildDiff(p.before, p.after, {
            rawBefore: p.before === undefined ? null : p.before,
            rawAfter: p.after === undefined ? null : p.after,
            rootLabel: '', label: meta.label, summaryPrefix: meta.label,
            ignoreKeys: meta.ignoreKeys, removedKey: p.removed, action: p.removed ? 'DELETE' : undefined
          });
          if (!d.hasChanges) return;
          recordLog({ app: meta.app, category: 'data', action: d.action, summary: d.summary, storageKey: key, details: d.details });
        } catch (e) {}
      }, 650);
    }

    lf.setItem = function (key, value, cb) {
      var k = String(key);
      if (shouldSkipLocalKey(k)) return origSet.apply(this, arguments);
      var self = this;
      var p = origGet.call(self, key).then(function (prev) {
        return origSet.call(self, key, value).then(function (res) {
          try { scheduleLf(k, prev, value, false); } catch (e) {}
          try { if (NS.dataSync) NS.dataSync.notifyStorageKey(k); } catch (e) {}
          return res;
        });
      });
      if (typeof cb === 'function') p.then(function (v) { cb(null, v); }, function (err) { cb(err); });
      return p;
    };

    lf.removeItem = function (key, cb) {
      var k = String(key);
      if (shouldSkipLocalKey(k)) return origRemove.apply(this, arguments);
      var self = this;
      var p = origGet.call(self, key).then(function (prev) {
        return origRemove.call(self, key).then(function (res) {
          if (prev !== null && prev !== undefined) { try { scheduleLf(k, prev, null, true); } catch (e) {} }
          try { if (NS.dataSync) NS.dataSync.notifyStorageKey(k); } catch (e) {}
          return res;
        });
      });
      if (typeof cb === 'function') p.then(function (v) { cb(null, v); }, function (err) { cb(err); });
      return p;
    };
  }

  // --- Facture Suite capture + local persistence ---
  var facturePending = null, factureBaseline = null, factureDiffHoldUntil = 0, factureLocalSaveTimer = null;

  function persistFactureLocalNow() {
    if (NS.APP_NAME !== 'Facture Suite' || NS.suppressFactureHooks || !NS.dataSync) return;
    try { NS.nativeLS.set(NS.dataSync.FACTURE_LS_KEY, JSON.stringify(NS.dataSync.readFactureSnapshot())); } catch (e) {}
  }

  function scheduleFactureLocalSave() {
    if (factureLocalSaveTimer) return;
    factureLocalSaveTimer = setTimeout(function () {
      factureLocalSaveTimer = null;
      persistFactureLocalNow();
      if (NS.dataSync) NS.dataSync.notifyFactureEdited();
    }, 250);
  }

  function readFactureState() {
    if (NS.dataSync) return NS.dataSync.readFactureSnapshot();
    return { fields: {} };
  }

  NS.onFactureRemoteApplied = function () {
    factureDiffHoldUntil = Date.now() + 2500;
    if (facturePending && facturePending.timer) clearTimeout(facturePending.timer);
    facturePending = null;
    persistFactureLocalNow();
    factureBaseline = readFactureState();
  };

  function refreshFactureBaseline() {
    if (NS.APP_NAME === 'Facture Suite' && !facturePending && !NS.suppressFactureHooks) factureBaseline = readFactureState();
  }

  function queueFactureDiff(beforeSnap, label, delay) {
    if (NS.APP_NAME !== 'Facture Suite' || NS.suppressFactureHooks || Date.now() < factureDiffHoldUntil) return;
    scheduleFactureLocalSave();
    try {
      if (!facturePending) {
        facturePending = { before: beforeSnap || readFactureState(), labels: [], timer: null };
      }
      if (facturePending.labels.indexOf(label) === -1) facturePending.labels.push(label);
      if (facturePending.timer) clearTimeout(facturePending.timer);
      facturePending.timer = setTimeout(function () {
        var p = facturePending;
        facturePending = null;
        var curr = readFactureState();
        factureBaseline = curr;
        if (Date.now() < factureDiffHoldUntil) return;
        var specific = p.labels.filter(function (l) { return l !== 'Edit invoice fields'; });
        var labelText = (specific.length ? specific : p.labels).join(' + ');
        var d = core.buildDiff(p.before, curr, {
          rawBefore: p.before, rawAfter: curr, rootLabel: '', label: labelText, summaryPrefix: labelText
        });
        if (!d.hasChanges) return;
        recordLog({ app: 'Facture Suite', category: 'data', action: d.action, summary: d.summary, storageKey: 'facture-doc', details: d.details });
      }, delay || 900);
    } catch (e) {}
  }

  function wrapFn(globalName, label, mode) {
    var orig = window[globalName];
    if (typeof orig !== 'function' || orig.__aracsWrapped) return;
    var wrapped;
    if (mode === 'export') {
      wrapped = function () {
        try {
          var numEl = document.getElementById('inv-number'), cliEl = document.getElementById('client-name'), docEl = document.getElementById('doc-title');
          recordLog({
            app: NS.APP_NAME, category: 'data', action: 'EXPORT',
            summary: 'Exported document to PDF (' + (numEl ? numEl.value : '') + ', client: ' + (cliEl ? cliEl.value : '') + ')',
            details: { docTitle: docEl ? docEl.value : '', invoiceNumber: numEl ? numEl.value : '', client: cliEl ? cliEl.value : '', type: 'PDF' }
          });
        } catch (e) {}
        return orig.apply(this, arguments);
      };
    } else {
      wrapped = function () {
        if (NS.suppressFactureHooks) return orig.apply(this, arguments);
        var beforeSnap = (mode === 'preview') ? (facturePending ? facturePending.before : (factureBaseline || readFactureState())) : readFactureState();
        var out = orig.apply(this, arguments);
        queueFactureDiff(beforeSnap, label, mode === 'preview' ? 950 : 140);
        return out;
      };
    }
    wrapped.__aracsWrapped = true;
    window[globalName] = wrapped;
  }

  function installFactureHooks() {
    if (NS.APP_NAME !== 'Facture Suite') return;
    wrapFn('updatePreview', 'Edit invoice fields', 'preview');
    wrapFn('addItem', 'Add line item', 'mut');
    wrapFn('removeItem', 'Remove line item', 'mut');
    wrapFn('toggleScheduleActive', 'Toggle schedule table', 'mut');
    wrapFn('addScheduleColumn', 'Add schedule column', 'mut');
    wrapFn('removeScheduleColumn', 'Remove schedule column', 'mut');
    wrapFn('addScheduleRow', 'Add schedule row', 'mut');
    wrapFn('removeScheduleRow', 'Remove schedule row', 'mut');
    wrapFn('handlePresetFormSubmit', 'Save item preset', 'mut');
    wrapFn('deletePreset', 'Delete item preset', 'mut');
    wrapFn('handleSchedulePresetFormSubmit', 'Save schedule preset', 'mut');
    wrapFn('deleteSchedulePreset', 'Delete schedule preset', 'mut');
    wrapFn('handleCategoryFormSubmit', 'Save category', 'mut');
    wrapFn('deleteCategory', 'Delete category', 'mut');
    wrapFn('applySchedulePresetById', 'Apply schedule preset', 'mut');
    wrapFn('applyPresetById', 'Apply preset to invoice', 'mut');
    wrapFn('applyPreset', 'Apply preset to invoice', 'mut');
    wrapFn('generatePDF', 'Export PDF', 'export');
    if (!factureBaseline && !NS.suppressFactureHooks) factureBaseline = readFactureState();
  }

  NS.factureBootPromise = null;
  function setupFactureBoot() {
    if (NS.APP_NAME !== 'Facture Suite') return;
    NS.factureBootPromise = new Promise(function (resolve) {
      function run() {
        setTimeout(function () {
          try {
            var saved = null;
            try { saved = JSON.parse(NS.nativeLS.get(NS.dataSync.FACTURE_LS_KEY) || 'null'); } catch (e) {}
            installFactureHooks();
            if (saved && saved.fields && NS.dataSync) {
              NS.suppressFactureHooks = true;
              try { NS.dataSync.applyFactureSnapshotInPage(saved); } finally { NS.suppressFactureHooks = false; }
            }
            factureBaseline = readFactureState();
            persistFactureLocalNow();
          } catch (e) {}

          document.addEventListener('input', function (ev) {
            if (NS.suppressFactureHooks || !ev.target || (ev.target.closest && ev.target.closest('#aracs-cloud-root'))) return;
            var id = ev.target.id || '';
            if (/^(preset-form-|sch-preset-form-|category-form-|edit-)/.test(id)) return;
            scheduleFactureLocalSave();
            queueFactureDiff(facturePending ? facturePending.before : (factureBaseline || readFactureState()), 'Edit invoice fields', 950);
          }, true);
          document.addEventListener('change', function (ev) {
            if (NS.suppressFactureHooks || !ev.target || (ev.target.closest && ev.target.closest('#aracs-cloud-root'))) return;
            if (ev.target.id === 'toggle-schedule-enabled') scheduleFactureLocalSave();
          }, true);
          document.addEventListener('focusin', refreshFactureBaseline, true);
          document.addEventListener('pointerdown', refreshFactureBaseline, true);

          resolve();
          if (NS.state.user && NS.dataSync) NS.dataSync.onUserSignedIn();
        }, 80);
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
      else run();
    });
  }

  // --- WorkSuite Pro log-entry deletion password protection ---
  var wsGuardBypass = false;
  function installWorkSuiteLogGuards() {
    if (NS.APP_NAME !== 'WorkSuite Pro') return;
    ['deleteClientLog', 'deleteProjectLog'].forEach(function (fnName) {
      var orig = window[fnName];
      if (typeof orig !== 'function' || orig.__aracsGuarded) return;
      var guarded = function () {
        if (wsGuardBypass) return orig.apply(this, arguments);
        var args = arguments;
        var desc, ctxInfo = {};
        if (fnName === 'deleteClientLog') {
          ctxInfo.contactIndex = args[0];
          ctxInfo.sortedLogIndex = args[1];
          try {
            var c = evalContact(args[0]);
            if (c) ctxInfo.clientName = c.name || '';
          } catch (e) {}
          desc = 'WorkSuite client interaction log' + (ctxInfo.clientName ? ' for client "' + ctxInfo.clientName + '"' : ' entry');
        } else {
          ctxInfo.index = args[0];
          desc = 'WorkSuite project activity log #' + (Number(args[0]) + 1);
        }
        NS.ui.promptPassword({
          title: 'Password required to delete log',
          description: 'You are deleting 1 protected log: ' + desc + '. Enter the password to continue.',
          label: 'Password',
          confirmText: 'Verify & Delete Log',
          errorText: 'Incorrect password. Log was NOT deleted.',
          danger: true,
          onAuthorized: function () {
            wsGuardBypass = true;
            try { orig.apply(window, args); } finally { wsGuardBypass = false; }
            if (fnName === 'deleteProjectLog' && typeof window.showToast === 'function') {
              try { window.showToast('Activity log removed'); } catch (e) {}
            }
            setTimeout(function () {
              if (NS.dataSync) NS.dataSync.notifyStorageKey(fnName === 'deleteClientLog' ? 'contacts_v7' : 'projects_v7');
            }, 300);
            return recordLog({
              app: 'WorkSuite Pro', category: 'security', action: 'LOG_DELETE_PROTECTED',
              summary: 'Deleted protected WorkSuite log entry after password verification: ' + desc,
              details: { target: desc, context: ctxInfo }
            });
          }
        });
      };
      guarded.__aracsGuarded = true;
      window[fnName] = guarded;
    });
  }
  function evalContact(idx) {
    try { return window.eval('contacts[' + Number(idx) + ']'); } catch (e) { return null; }
  }

  function installAllHooks() {
    installLocalStorageHooks();
    installLocalforageHooks();
    installFactureHooks();
    installWorkSuiteLogGuards();
  }

  NS.auth = {
    initClient: initClient,
    signIn: signIn,
    signOut: signOut,
    verifyDeletePassword: verifyDeletePassword,
    logDeniedAttempt: logDeniedAttempt,
    requestDeleteAuditLogs: requestDeleteAuditLogs,
    syncNow: syncNow,
    ensureRealtime: ensureRealtime,
    handleSignedOutCleanup: handleSignedOutCleanup,
    ensureFreshSession: function () {
      var client = initClient();
      if (!client) return Promise.resolve(null);
      return client.auth.getSession().then(function (r) {
        var sess = (r.data && r.data.session) || null;
        if (!sess || !sess.user) { if (NS.state.user) handleSignedOutCleanup(); return null; }
        applySessionToState(sess);
        return NS.state.user;
      }, function () { return NS.state.user || null; });
    },
    installAllHooks: installAllHooks,
    store: store
  };

  NS.init = function () {
    setupFactureBoot();
    installAllHooks();
    setTimeout(installAllHooks, 1200);
    setTimeout(installAllHooks, 3500);

    var client = initClient();
    if (client) {
      client.auth.getSession().then(function (r) {
        var sess = (r.data && r.data.session) || NS.state.session;
        applySessionToState(sess);
        if (NS.ui && NS.ui.refreshStatus) NS.ui.refreshStatus();
        var dismissed = false;
        try { dismissed = !!sessionStorage.getItem('aracs_cloud_auth_prompt_dismissed'); } catch (e) {}
        if (NS.IS_TOP && !NS.state.user && !dismissed) {
          setTimeout(function () { if (NS.ui && NS.ui.openAuth && NS.IS_TOP && !NS.state.user) NS.ui.openAuth(true); }, 450);
        }
        if (NS.state.user) {
          ensureRealtime();
          var ready = NS.factureBootPromise || Promise.resolve();
          ready.then(function () {
            if (!NS.state.user) return;
            syncNow(false);
            if (NS.dataSync) NS.dataSync.onUserSignedIn();
          });
        }
      });
      client.auth.onAuthStateChange(function (event, session) {
        var prevId = NS.state.user ? NS.state.user.id : null;
        NS.state.session = session || null;
        NS.state.user = session ? session.user : null;
        var nowId = NS.state.user ? NS.state.user.id : null;
        if (NS.ui && NS.ui.refreshStatus) NS.ui.refreshStatus();
        if (event === 'SIGNED_OUT') {
          if (!NS.nativeLS.get(CFG.storageKey || 'aracs_cloud_auth_session')) handleSignedOutCleanup();
          return;
        }
        if (!nowId && prevId) { handleSignedOutCleanup(); return; }
        if (prevId && prevId !== nowId) {
          if (NS.ui && NS.ui.purgeLogsUI) { try { NS.ui.purgeLogsUI({ closePassword: true }); } catch (e) {} }
        }
        if (prevId !== nowId) notifyAllAuth();
        if ((event === 'SIGNED_IN' || prevId !== nowId) && nowId) {
          ensureRealtime();
          schedulePush();
          if (NS.dataSync) NS.dataSync.onUserSignedIn();
        }
      });
    }

    window.addEventListener('storage', function (ev) {
      if (ev.key !== (CFG.storageKey || 'aracs_cloud_auth_session')) return;
      if (!ev.newValue) { handleSignedOutCleanup(); return; }
      if (client) client.auth.getSession().then(function (r) {
        var sess = (r.data && r.data.session) || null;
        if (!sess || !sess.user) {
          if (!NS.nativeLS.get(CFG.storageKey || 'aracs_cloud_auth_session')) handleSignedOutCleanup();
          return;
        }
        var prevId = NS.state.user ? NS.state.user.id : null;
        applySessionToState(sess);
        if (prevId && prevId !== sess.user.id) {
          if (NS.ui && NS.ui.purgeLogsUI) { try { NS.ui.purgeLogsUI({ closePassword: true }); } catch (e) {} }
        }
        ensureRealtime();
        if (NS.ui && NS.ui.refreshStatus) NS.ui.refreshStatus();
        if (NS.dataSync) NS.dataSync.onUserSignedIn();
      });
    });

    function notifyAllAuth() {
      if (bc) { try { bc.postMessage({ type: 'auth', tab: TAB_ID }); } catch (e) {} }
    }
  };
})();
