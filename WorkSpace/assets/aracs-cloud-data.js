/*
 * ARACS Cloud — Live shared data sync engine for all 4 workspace apps.
 * Stores per-collection snapshots in the existing cloud table (category = 'sync')
 * so no extra database setup is needed. Never writes snapshots to the local
 * audit store and never shows them in the Logs viewer.
 *
 * Architecture: exactly one leader window per browser profile (chosen via Web Locks)
 * talks to the cloud (publish / pull / reconcile / realtime). Each app window only
 * detects local edits in its own app and broadcasts them over BroadcastChannel.
 * State applies are serialized per key so rapid edits never race or ping-pong.
 */
(function () {
  'use strict';
  var NS = window.ARACSCloud;
  if (!NS || !NS.core || NS.__dataLoaded) return;
  NS.__dataLoaded = true;

  var core = NS.core, nativeLS = NS.nativeLS;
  var TABLE = (NS.CFG && NS.CFG.table) || 'aracs_audit_logs';
  var TAB_ID = core.uuid();
  var MF_LS_KEY = 'aracs_moneyflow_smart_v4';
  var FACTURE_LS_KEY = 'aracs_facture_doc_v1';
  var META_LS_KEY = 'aracs_cloud_state_meta';
  var LEASE_KEY = 'aracs_sync_leader_lease_v1';
  var LOCK_NAME = 'aracs_data_sync_leader_v1';

  var FACTURE_FIELD_IDS = [
    'doc-title', 'inv-number', 'label-inv-date', 'inv-date', 'label-inv-due-date', 'inv-due-date',
    'comp-name', 'comp-addr1', 'comp-addr2', 'comp-contact', 'comp-tax',
    'client-name', 'client-addr1', 'client-addr2', 'client-tax',
    'label-col-desc', 'label-col-qty', 'label-col-price', 'label-col-total',
    'schedule-title-input', 'schedule-subtitle-input', 'tax-rate', 'currency',
    'label-notes', 'inv-notes', 'label-extra-notes', 'inv-extra-notes'
  ];

  var SYNC_DEFS = {
    'facture:doc': { app: 'Facture Suite', page: 'Facture Suite', label: 'Facture document', kind: 'facture' },
    'mf:main': { app: 'MoneyFlow', page: 'MoneyFlow', label: 'MoneyFlow transactions & budgets', kind: 'moneyflow' },
    'ws:contacts': { app: 'WorkSuite Pro', page: 'WorkSuite Pro', label: 'Client contacts', kind: 'lf', db: 'ARACS_WorkSuite_Pro', store: 'worksuite_data_v7', lfKey: 'contacts_v7', varName: 'contacts' },
    'ws:projects': { app: 'WorkSuite Pro', page: 'WorkSuite Pro', label: 'Project records', kind: 'lf', db: 'ARACS_WorkSuite_Pro', store: 'worksuite_data_v7', lfKey: 'projects_v7', varName: 'projects' },
    'ws:colors': { app: 'WorkSuite Pro', page: 'WorkSuite Pro', label: 'Category colors', kind: 'lf', db: 'ARACS_WorkSuite_Pro', store: 'worksuite_data_v7', lfKey: 'custom_colors_v2', varName: 'customColors' },
    'ws:activityTypes': { app: 'WorkSuite Pro', page: 'WorkSuite Pro', label: 'Activity types', kind: 'lf', db: 'ARACS_WorkSuite_Pro', store: 'worksuite_data_v7', lfKey: 'activity_types_v1', varName: 'activityTypes' },
    'vision:boards': { app: 'Vision Pro', page: 'Vision Pro', label: 'Vision boards', kind: 'lf', db: 'AracsVisionPro', store: 'vision_db_v1', lfKey: 'boards_v1', varName: 'boards' },
    'vision:items': { app: 'Vision Pro', page: 'Vision Pro', label: 'Vision items', kind: 'lf', db: 'AracsVisionPro', store: 'vision_db_v1', lfKey: 'items_v1', varName: 'visionItems' }
  };
  var ALL_KEYS = Object.keys(SYNC_DEFS);

  var STORAGE_TO_SYNC = {
    contacts_v7: ['ws:contacts'], projects_v7: ['ws:projects'],
    custom_colors_v2: ['ws:colors'], activity_types_v1: ['ws:activityTypes'],
    boards_v1: ['vision:boards'], items_v1: ['vision:items'],
    aracs_moneyflow_smart_v4: ['mf:main'],
    aracs_facture_doc_v1: ['facture:doc']
  };

  // --- Helpers ---
  function stableStringify(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
    if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
    var ks = Object.keys(v).sort(), parts = [];
    for (var i = 0; i < ks.length; i++) {
      if (v[ks[i]] === undefined) continue;
      parts.push(JSON.stringify(ks[i]) + ':' + stableStringify(v[ks[i]]));
    }
    return '{' + parts.join(',') + '}';
  }
  function hashVal(v) { return core.fastHash(stableStringify(v)); }

  function evalGet(expr) { try { return window.eval(expr); } catch (e) { return undefined; } }
  function safeRun(fnName) { try { if (typeof window[fnName] === 'function') window[fnName](); } catch (e) {} }
  function safeIcons() { try { if (window.lucide && window.lucide.createIcons) window.lucide.createIcons(); } catch (e) {} }

  function parseJSON(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }

  // --- localforage loader & isolated per-app instances ---
  var lfLoadPromise = null, lfInstances = {};
  function ensureLocalforage() {
    if (window.localforage) return Promise.resolve(window.localforage);
    if (lfLoadPromise) return lfLoadPromise;
    lfLoadPromise = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = (NS.IS_TOP ? 'assets/' : '../assets/') + 'vendor/localforage.min.js';
      s.onload = function () { resolve(window.localforage || null); };
      s.onerror = function () { resolve(null); };
      (document.head || document.documentElement).appendChild(s);
    });
    return lfLoadPromise;
  }
  function lfInst(db, store) {
    var ck = db + '/' + store;
    if (lfInstances[ck]) return Promise.resolve(lfInstances[ck]);
    return ensureLocalforage().then(function (lf) {
      if (!lf) return null;
      if (!lfInstances[ck]) {
        lfInstances[ck] = lf.createInstance({ name: db, storeName: store, driver: [lf.INDEXEDDB, lf.LOCALSTORAGE] });
      }
      return lfInstances[ck];
    });
  }

  // --- Facture snapshot read / apply ---
  function readFactureSnapshot() {
    var fields = {}, checked = {};
    for (var i = 0; i < FACTURE_FIELD_IDS.length; i++) {
      var id = FACTURE_FIELD_IDS[i];
      var el = document.getElementById(id);
      if (el) fields[id] = el.value;
    }
    var tg = document.getElementById('toggle-schedule-enabled');
    var sc = core.cleanClone(evalGet('scheduleConfig')) || {};
    checked['toggle-schedule-enabled'] = tg ? !!tg.checked : !!sc.enabled;
    if (fields['schedule-title-input'] !== undefined) sc.title = fields['schedule-title-input'];
    if (fields['schedule-subtitle-input'] !== undefined) sc.subtitle = fields['schedule-subtitle-input'];
    sc.enabled = checked['toggle-schedule-enabled'];
    return core.cleanClone({
      fields: fields,
      checked: checked,
      tab: evalGet('currentActiveTab') || 'standard',
      items: evalGet('items') || [],
      categoriesList: evalGet('categoriesList') || [],
      presetsList: evalGet('presetsList') || [],
      scheduleConfig: sc,
      schedulePresetsList: evalGet('schedulePresetsList') || []
    });
  }

  function applyFactureSnapshotInPage(val) {
    if (!val || typeof val !== 'object') return;
    NS.suppressFactureHooks = true;
    try {
      window.__aracsFacturePayload = {
        items: Array.isArray(val.items) ? core.cleanClone(val.items) : [],
        categoriesList: Array.isArray(val.categoriesList) ? core.cleanClone(val.categoriesList) : [],
        presetsList: Array.isArray(val.presetsList) ? core.cleanClone(val.presetsList) : [],
        scheduleConfig: val.scheduleConfig ? core.cleanClone(val.scheduleConfig) : undefined,
        schedulePresetsList: Array.isArray(val.schedulePresetsList) ? core.cleanClone(val.schedulePresetsList) : []
      };
      window.eval(
        'items = window.__aracsFacturePayload.items;' +
        'categoriesList = window.__aracsFacturePayload.categoriesList;' +
        'presetsList = window.__aracsFacturePayload.presetsList;' +
        'if (window.__aracsFacturePayload.scheduleConfig) scheduleConfig = window.__aracsFacturePayload.scheduleConfig;' +
        'schedulePresetsList = window.__aracsFacturePayload.schedulePresetsList;'
      );
      delete window.__aracsFacturePayload;
    } catch (e) {}

    var tab = val.tab === 'smart' ? 'smart' : 'standard';
    try {
      if (typeof window.switchTab === 'function') {
        var oldToast = window.showToast;
        window.showToast = function () {};
        try { window.switchTab(tab); } finally { window.showToast = oldToast; }
      }
    } catch (e) {}

    var fields = val.fields || {};
    Object.keys(fields).forEach(function (id) {
      var el = document.getElementById(id);
      if (el && typeof fields[id] === 'string') {
        try { el.value = fields[id]; } catch (e) {}
      }
    });

    var enabled = val.checked && typeof val.checked['toggle-schedule-enabled'] === 'boolean'
      ? val.checked['toggle-schedule-enabled']
      : !!(val.scheduleConfig && val.scheduleConfig.enabled !== false);
    var tg = document.getElementById('toggle-schedule-enabled');
    if (tg) tg.checked = enabled;
    try { if (typeof window.toggleScheduleActive === 'function') window.toggleScheduleActive(enabled); } catch (e) {}

    ['renderItemsInput', 'renderCategorySelectOptions', 'renderPresetCategoryFilters', 'renderPresetCards',
      'renderSchedulePresetButtons', 'renderScheduleControls', 'generateQRCode', 'updatePreview'].forEach(safeRun);
    safeIcons();
    NS.suppressFactureHooks = false;

    if (typeof NS.onFactureRemoteApplied === 'function') {
      try { NS.onFactureRemoteApplied(); } catch (e) {}
    }
  }

  // --- Local backing store read/write per key ---
  function readLocalValue(key) {
    var def = SYNC_DEFS[key];
    if (!def) return Promise.resolve(null);
    if (def.kind === 'facture') {
      if (NS.APP_NAME === 'Facture Suite') return Promise.resolve(readFactureSnapshot());
      return Promise.resolve(parseJSON(nativeLS.get(FACTURE_LS_KEY)));
    }
    if (def.kind === 'moneyflow') {
      var cur = (NS.APP_NAME === 'MoneyFlow' && evalGet('state')) ? evalGet('state') : parseJSON(nativeLS.get(MF_LS_KEY));
      if (!cur || typeof cur !== 'object') return Promise.resolve(null);
      return Promise.resolve({
        transactions: Array.isArray(cur.transactions) ? core.cleanClone(cur.transactions) : [],
        budget: cur.budget || 0,
        categoryBudgets: cur.categoryBudgets && typeof cur.categoryBudgets === 'object' ? core.cleanClone(cur.categoryBudgets) : {}
      });
    }
    return lfInst(def.db, def.store).then(function (inst) {
      var getP = inst ? inst.getItem(def.lfKey).then(function (v) { return v; }, function () { return null; }) : Promise.resolve(null);
      return Promise.resolve(getP).then(function (v) {
        if (v === null || v === undefined) {
          if (NS.APP_NAME === def.page) {
            var live = evalGet(def.varName);
            if (live !== undefined && live !== null) return core.cleanClone(live);
          }
          if (def.page === 'WorkSuite Pro') {
            var bak = parseJSON(nativeLS.get(def.lfKey + '_bak'));
            if (bak !== null) return bak;
          }
        }
        return v === undefined ? null : core.cleanClone(v);
      });
    });
  }

  function writeBackingStore(key, value) {
    var def = SYNC_DEFS[key];
    if (def.kind === 'facture') {
      nativeLS.set(FACTURE_LS_KEY, JSON.stringify(value));
      if (NS.APP_NAME === 'Facture Suite') applyFactureSnapshotInPage(value);
      return Promise.resolve();
    }
    if (def.kind === 'moneyflow') {
      var cur = parseJSON(nativeLS.get(MF_LS_KEY)) || {};
      cur.transactions = core.cleanClone(Array.isArray(value.transactions) ? value.transactions : []);
      cur.budget = value.budget || 0;
      cur.categoryBudgets = core.cleanClone(value.categoryBudgets && typeof value.categoryBudgets === 'object' ? value.categoryBudgets : {});
      if (!cur.theme) cur.theme = 'light';
      var raw = JSON.stringify(cur);
      nativeLS.set(MF_LS_KEY, raw);
      NS.remoteLsRaw[MF_LS_KEY] = raw;
      if (NS.APP_NAME === 'MoneyFlow') {
        try { window.eval('if (typeof load === "function") load(); if (typeof refresh === "function") refresh();'); } catch (e) {}
        safeIcons();
      }
      return Promise.resolve();
    }
    return lfInst(def.db, def.store).then(function (inst) {
      var clean = core.cleanClone(value);
      var writeP = inst ? inst.setItem(def.lfKey, clean) : Promise.resolve();
      return Promise.resolve(writeP).then(function () {
        if (def.page === 'WorkSuite Pro' || nativeLS.get(def.lfKey + '_bak') !== null) {
          try { nativeLS.set(def.lfKey + '_bak', JSON.stringify(clean)); } catch (e) {}
        }
        if (NS.APP_NAME !== def.page) return;
        try {
          window.__aracsRV = clean;
          window.eval(def.varName + ' = window.__aracsRV;');
          delete window.__aracsRV;
        } catch (e) {}
        if (def.page === 'WorkSuite Pro') {
          ['applyDynamicColors', 'renderFilters', 'renderColorPicker', 'renderColorManagerList',
            'renderQuickActionChips', 'render', 'renderProjectsTopBar', 'renderActivityTypesList',
            'updateStorageUsage'].forEach(safeRun);
          try {
            var hub = document.getElementById('projectsHubModal');
            if (hub && !hub.classList.contains('hidden')) safeRun('renderProjectKanban');
          } catch (e) {}
          safeIcons();
        } else if (def.page === 'Vision Pro') {
          try {
            window.eval(
              'try { boards.forEach(function(b){ if (!b.icon) b.icon = "layout-dashboard"; }); } catch(e) {}' +
              'if (boards && boards.length && !boards.some(function(b){ return b.id === currentBoardId; })) {' +
              '  currentBoardId = boards[0].id;' +
              '  try { localStorage.setItem("aracs_vision_current_board", currentBoardId); } catch(e) {}' +
              '}'
            );
          } catch (e) {}
          safeRun('updateUI');
          safeIcons();
        }
      });
    });
  }

  function isTrivialEmpty(key, val) {
    if (val === null || val === undefined) return true;
    switch (key) {
      case 'ws:contacts': case 'ws:projects': case 'vision:items':
        return Array.isArray(val) && val.length === 0;
      case 'ws:colors':
        return Array.isArray(val) ? val.length === 0 : (!val || (typeof val === 'object' && Object.keys(val).length === 0));
      case 'ws:activityTypes':
        return Array.isArray(val) && val.length === 0;
      case 'vision:boards':
        return !Array.isArray(val) || val.length === 0;
      case 'mf:main':
        return (!val.transactions || !val.transactions.length) && !(+val.budget) &&
          (!val.categoryBudgets || !Object.keys(val.categoryBudgets).length);
      case 'facture:doc':
        return !val || !val.fields || !Object.keys(val.fields).length;
      default:
        return false;
    }
  }

  // --- State tracking & leadership ---
  // Only app windows detect local edits, and ONLY for their own app's keys.
  var myKeys = ALL_KEYS.filter(function (k) { return SYNC_DEFS[k].page === NS.APP_NAME; });
  var metaStore = parseJSON(nativeLS.get(META_LS_KEY)) || {};

  var baselineSet = Object.create(null);       // true once initial baseline hash was recorded for this window
  var lastKnownHash = Object.create(null);     // hash of last snapshot applied/observed
  var lastLocalHash = Object.create(null);     // hash of live local state right after last apply/edit
  var lastPublishedHash = Object.create(null); // leader only: last hash confirmed on cloud
  var leaderDirty = Object.create(null);       // leader only: key -> { value, h, ts } unpublished local edit
  var processedIds = Object.create(null), processedOrder = [];
  var applyChains = Object.create(null), pubTimers = Object.create(null), pubRetryTimers = Object.create(null);
  var lastStateCursorMs = 0;
  var checkTimer = null, pollTimer = null;
  var localHashesPromise = null;
  var isLeader = false;
  var leadershipStarted = false, leaseStarted = false;
  var syncActiveForUser = null, reconcileInFlight = null, pullInFlight = null;

  var bc = null;
  try { if (window.BroadcastChannel) bc = new BroadcastChannel('aracs_data_bus_v1'); } catch (e) { bc = null; }

  function saveMeta() {
    if (!isLeader) return; // only the leader persists sync meta/dirty markers
    try {
      var onDisk = parseJSON(nativeLS.get(META_LS_KEY)) || {};
      ALL_KEYS.forEach(function (k) { onDisk[k] = metaStore[k] || { baseH: '', ts: 0 }; });
      metaStore = onDisk;
      nativeLS.set(META_LS_KEY, JSON.stringify(metaStore));
    } catch (e) {}
  }

  function markProcessed(id) {
    if (!id || processedIds[id]) return false;
    processedIds[id] = true;
    processedOrder.push(id);
    if (processedOrder.length > 3000) {
      var old = processedOrder.splice(0, 1000);
      old.forEach(function (oid) { delete processedIds[oid]; });
    }
    return true;
  }

  function enqueue(key, fn) {
    var prev = applyChains[key] || Promise.resolve();
    var next = prev.then(fn, fn);
    applyChains[key] = next.then(function () {}, function () {});
    return next;
  }

  function dispatchSyncedEvent() {
    try { window.dispatchEvent(new CustomEvent('aracs-state-synced')); } catch (e) {}
  }

  function bcSend(msg) {
    if (!bc) return;
    try { msg.tab = TAB_ID; bc.postMessage(msg); } catch (e) {}
  }

  function refreshLastLocalHash(key) {
    if (myKeys.indexOf(key) === -1) return Promise.resolve();
    return readLocalValue(key).then(function (v) {
      if (v !== null && v !== undefined) lastLocalHash[key] = hashVal(v);
    }, function () {});
  }

  // Apply value to backing store (+ live DOM if this window hosts the app). Must run inside enqueue.
  function applyLocalState(key, value, h, opts) {
    opts = opts || {};
    if (key === 'vision:boards' && (!Array.isArray(value) || !value.length)) return Promise.resolve(false);
    lastKnownHash[key] = h;
    if (opts.published) lastPublishedHash[key] = h;
    metaStore[key] = { baseH: h, ts: 0 };
    baselineSet[key] = true;
    return Promise.resolve(writeBackingStore(key, value)).then(function () {
      return refreshLastLocalHash(key);
    }).then(function () {
      saveMeta();
      dispatchSyncedEvent();
      return true;
    });
  }

  function setLeaderDirty(key, value, h, ts) {
    var prevBase = (metaStore[key] && metaStore[key].baseH) || '';
    leaderDirty[key] = { value: value, h: h, ts: ts };
    metaStore[key] = { baseH: prevBase, ts: ts, dirtyH: h };
    saveMeta();
    schedulePublish(key);
  }

  function clearLeaderDirty(key, h) {
    delete leaderDirty[key];
    metaStore[key] = { baseH: h, ts: 0 };
    saveMeta();
    bcSend({ type: 'published', key: key, h: h });
  }

  // BroadcastChannel message handling (same browser profile only)
  if (bc) {
    bc.onmessage = function (ev) {
      var d = ev.data || {};
      if (!d || d.tab === TAB_ID || !SYNC_DEFS[d.key]) return;
      var key = d.key, def = SYNC_DEFS[key];

      if (d.type === 'local-edit') {
        var ts = d.ts || Date.now();
        // Top window persists for unopened apps; hosting app window updates state + DOM.
        if (NS.IS_TOP || NS.APP_NAME === def.page) {
          enqueue(key, function () {
            if (lastKnownHash[key] === d.h && lastLocalHash[key] === d.h) return;
            return applyLocalState(key, d.value, d.h, { published: false });
          });
        }
        // Leader records the dirty snapshot for cloud publication (no local echo loop).
        if (isLeader) {
          enqueue(key, function () {
            var cur = leaderDirty[key];
            if (cur && cur.ts > ts) return;
            if (isLeader && lastPublishedHash[key] === d.h && !cur) {
              // Leader already published this exact hash; still align baseline.
              lastKnownHash[key] = d.h;
              lastLocalHash[key] = d.h;
              return;
            }
            setLeaderDirty(key, d.value, d.h, ts);
          });
        }
      } else if (d.type === 'apply-state') {
        if (NS.IS_TOP || NS.APP_NAME === def.page) {
          enqueue(key, function () {
            if (lastKnownHash[key] === d.h && lastLocalHash[key] === d.h) {
              metaStore[key] = { baseH: d.h, ts: 0 };
              return;
            }
            return applyLocalState(key, d.value, d.h, { published: true });
          });
        }
      } else if (d.type === 'published') {
        if (!isLeader) {
          if (metaStore[key]) { metaStore[key].baseH = d.h; metaStore[key].ts = 0; }
        }
      }
    };
  }

  function retryPublishLater(key) {
    if (pubRetryTimers[key] || !leaderDirty[key]) return;
    pubRetryTimers[key] = setTimeout(function () {
      delete pubRetryTimers[key];
      if (isLeader && NS.state.user && leaderDirty[key]) schedulePublish(key);
    }, 3500);
  }

  function schedulePublish(key) {
    if (!isLeader || !NS.state.user || !leaderDirty[key]) return;
    if (pubTimers[key]) return; // timer reads latest leaderDirty[key] when it fires
    pubTimers[key] = setTimeout(function () {
      delete pubTimers[key];
      if (!isLeader || !NS.state.user || !leaderDirty[key]) return;
      var entry = leaderDirty[key];
      publishStateKey(key, entry.value, { ts: entry.ts }).then(function (ok) {
        if (!isLeader || !NS.state.user || !leaderDirty[key]) return;
        if (ok) schedulePublish(key);
        else retryPublishLater(key);
      }, function () { retryPublishLater(key); });
    }, 550);
  }

  function publishStateKey(key, value, opts) {
    opts = opts || {};
    var client = NS.getClient ? NS.getClient() : null;
    var u = NS.state.user;
    if (!client || !u || !value) return Promise.resolve(false);
    var def = SYNC_DEFS[key];
    if (!def) return Promise.resolve(false);
    var h = hashVal(value);
    var ts = opts.ts || Date.now();
    var row = {
      id: core.uuid(),
      created_at: new Date().toISOString(),
      actor_id: u.id || null,
      actor_email: u.email || '',
      app: def.app,
      category: 'sync',
      action: 'STATE_SNAPSHOT',
      summary: 'Cloud data sync: ' + def.label,
      storage_key: 'state:' + key,
      device_id: core.getDeviceId(),
      details: { key: key, h: h, ts: ts, value: value }
    };
    return client.from(TABLE).insert(row).select('id, created_at').then(function (res) {
      if (res.error) {
        if (typeof NS.handleCloudError === 'function') NS.handleCloudError(res.error);
        return false;
      }
      lastPublishedHash[key] = h;
      if (res.data && res.data[0]) markProcessed(res.data[0].id);
      var rowTs = res.data && res.data[0] ? (Date.parse(res.data[0].created_at) || Date.now()) : Date.now();
      if (rowTs > lastStateCursorMs) lastStateCursorMs = rowTs;
      if (leaderDirty[key] && leaderDirty[key].h === h && leaderDirty[key].ts <= ts + 50) {
        clearLeaderDirty(key, h);
      } else if (!leaderDirty[key]) {
        metaStore[key] = { baseH: h, ts: 0 };
        saveMeta();
      }
      if (lastKnownHash[key] === undefined) lastKnownHash[key] = h;
      return true;
    }, function () { return false; });
  }

  function handleRemoteRow(row) {
    if (!isLeader) return; // non-leaders get ordered state via leader's BroadcastChannel
    if (!row || row.category !== 'sync' || !row.details) return;
    var key = row.details.key || String(row.storage_key || '').replace(/^state:/, '');
    if (!SYNC_DEFS[key] || row.details.value === undefined) return;
    var rowTs = Date.parse(row.created_at) || 0;
    if (rowTs > lastStateCursorMs) lastStateCursorMs = rowTs;
    if (!markProcessed(row.id)) return;

    var value = row.details.value;
    var h = row.details.h || hashVal(value);
    enqueue(key, function () {
      if (!isLeader || !NS.state.user) return;
      if (leaderDirty[key]) {
        if (leaderDirty[key].h === h) {
          lastKnownHash[key] = h;
          lastPublishedHash[key] = h;
          clearLeaderDirty(key, h);
          return;
        }
        // Unpublished local edit takes precedence; push it to converge cloud.
        schedulePublish(key);
        return;
      }
      if (h === lastKnownHash[key] && (!metaStore[key] || !metaStore[key].ts)) {
        lastPublishedHash[key] = h;
        metaStore[key] = { baseH: h, ts: 0 };
        return;
      }
      return applyLocalState(key, value, h, { published: true }).then(function () {
        bcSend({ type: 'apply-state', key: key, value: value, h: h });
      });
    });
  }

  function pullIncremental() {
    if (!isLeader) return Promise.resolve(false);
    if (pullInFlight) return pullInFlight;
    var client = NS.getClient ? NS.getClient() : null;
    if (!client || !NS.state.user) return Promise.resolve(false);
    var sinceIso = new Date(Math.max(0, lastStateCursorMs - 60000)).toISOString();
    pullInFlight = client.from(TABLE).select('id,created_at,storage_key,details')
      .eq('category', 'sync').gte('created_at', sinceIso)
      .order('created_at', { ascending: true }).limit(200)
      .then(function (res) {
        pullInFlight = null;
        if (res.error) { if (NS.handleCloudError) NS.handleCloudError(res.error); return false; }
        (res.data || []).forEach(handleRemoteRow);
        return true;
      }, function () { pullInFlight = null; return false; });
    return pullInFlight;
  }

  function fetchLatestForKey(key) {
    var client = NS.getClient ? NS.getClient() : null;
    if (!client) return Promise.resolve(null);
    return client.from(TABLE).select('id,created_at,storage_key,details')
      .eq('category', 'sync').eq('storage_key', 'state:' + key)
      .order('created_at', { ascending: false }).limit(1)
      .then(function (res) {
        if (res.error || !res.data || !res.data.length) return null;
        return res.data[0];
      }, function () { return null; });
  }

  function ensureWindowBaseline() {
    return Promise.all(myKeys.map(function (k) {
      if (baselineSet[k]) return Promise.resolve();
      return enqueue(k, function () {
        if (baselineSet[k]) return;
        return readLocalValue(k).then(function (v) {
          if (!baselineSet[k]) {
            var h = hashVal(v === undefined ? null : v);
            lastKnownHash[k] = h;
            lastLocalHash[k] = h;
            baselineSet[k] = true;
          }
        }, function () {});
      });
    }));
  }

  function ensureLocalHashes() {
    if (localHashesPromise) return localHashesPromise;
    localHashesPromise = Promise.resolve(NS.factureBootPromise || null).then(function () {
      // Initial baseline never counts pre-existing values as unsynced edits.
      return ensureWindowBaseline();
    });
    return localHashesPromise;
  }

  function reconcileState() {
    if (!isLeader) return Promise.resolve(false);
    var client = NS.getClient ? NS.getClient() : null;
    if (!client || !NS.state.user) return Promise.resolve(false);
    if (reconcileInFlight) return reconcileInFlight;
    var userId = NS.state.user.id;

    reconcileInFlight = ensureLocalHashes().then(function () {
      if (!isLeader || !NS.state.user || NS.state.user.id !== userId) return false;
      var startCursor = Date.now() - 15000;
      return Promise.all(ALL_KEYS.map(function (k) {
        return fetchLatestForKey(k).then(function (row) { return { key: k, row: row }; });
      })).then(function (results) {
        if (!isLeader || !NS.state.user || NS.state.user.id !== userId) return false;
        var chain = Promise.resolve();
        results.forEach(function (item) {
          var key = item.key, row = item.row;
          chain = chain.then(function () {
            return enqueue(key, function () {
              return readLocalValue(key).then(function (localVal) {
                var localH = localVal !== null && localVal !== undefined ? hashVal(localVal) : null;
                if (row && row.details && row.details.value !== undefined) {
                  var remoteVal = row.details.value;
                  var remoteH = row.details.h || hashVal(remoteVal);
                  var rowTs = Date.parse(row.created_at) || 0;
                  var remoteTs = (row.details && row.details.ts) || rowTs;
                  if (rowTs > lastStateCursorMs) lastStateCursorMs = rowTs;
                  markProcessed(row.id);

                  // Never clobber an in-memory unpublished local edit.
                  if (leaderDirty[key]) {
                    if (leaderDirty[key].h === remoteH) {
                      lastKnownHash[key] = remoteH;
                      lastLocalHash[key] = localH || remoteH;
                      lastPublishedHash[key] = remoteH;
                      clearLeaderDirty(key, remoteH);
                    } else {
                      schedulePublish(key);
                    }
                    return;
                  }

                  var savedMeta = (parseJSON(nativeLS.get(META_LS_KEY)) || {})[key];
                  var localDirtySaved = !!(savedMeta && savedMeta.ts > 0 && savedMeta.dirtyH && savedMeta.dirtyH === localH);

                  if (localH === remoteH) {
                    lastKnownHash[key] = remoteH;
                    lastLocalHash[key] = localH;
                    lastPublishedHash[key] = remoteH;
                    metaStore[key] = { baseH: remoteH, ts: 0 };
                    saveMeta();
                    return;
                  }
                  if (localDirtySaved && localVal !== null && savedMeta.ts > remoteTs) {
                    // Genuine unsynced local edit newer than cloud snapshot.
                    lastKnownHash[key] = localH;
                    lastLocalHash[key] = localH;
                    return publishStateKey(key, localVal, { force: true, ts: savedMeta.ts });
                  }
                  // Otherwise cloud snapshot wins and hydrates all local windows.
                  delete leaderDirty[key];
                  return applyLocalState(key, remoteVal, remoteH, { published: true }).then(function () {
                    bcSend({ type: 'apply-state', key: key, value: remoteVal, h: remoteH });
                  });
                }

                // No remote snapshot yet for this key.
                if (localVal !== null && localVal !== undefined && !isTrivialEmpty(key, localVal)) {
                  lastKnownHash[key] = localH;
                  lastLocalHash[key] = localH;
                  return publishStateKey(key, localVal, { force: true }).then(function (ok) {
                    if (!ok) setLeaderDirty(key, localVal, localH, Date.now());
                  });
                }
                lastKnownHash[key] = localH;
                metaStore[key] = { baseH: localH || '', ts: 0 };
                saveMeta();
              });
            });
          });
        });
        return chain.then(function () {
          lastStateCursorMs = Math.max(lastStateCursorMs, startCursor);
          startPolling();
          dispatchSyncedEvent();
          return true;
        });
      });
    }).then(function (out) {
      reconcileInFlight = null;
      return out;
    }, function () { reconcileInFlight = null; return false; });

    return reconcileInFlight;
  }

  function startPolling() {
    if (pollTimer || !isLeader) return;
    pollTimer = setInterval(function () {
      if (!isLeader || !NS.state.user) return;
      pullIncremental();
    }, 3500);
  }

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  function clearAllPubTimers() {
    ALL_KEYS.forEach(function (k) {
      if (pubTimers[k]) { clearTimeout(pubTimers[k]); delete pubTimers[k]; }
      if (pubRetryTimers[k]) { clearTimeout(pubRetryTimers[k]); delete pubRetryTimers[k]; }
    });
  }

  function onUserSignedIn() {
    var uid = NS.state.user && NS.state.user.id;
    if (!uid) return;
    if (isLeader) {
      if (syncActiveForUser === uid && (pollTimer || reconcileInFlight)) { startPolling(); return; }
      syncActiveForUser = uid;
      lastStateCursorMs = Date.now() - 15000;
      reconcileState();
      startPolling();
    } else {
      ensureWindowBaseline();
    }
  }

  function onUserSignedOut() {
    syncActiveForUser = null;
    stopPolling();
    clearAllPubTimers();
    leaderDirty = Object.create(null);
    pullInFlight = null;
    reconcileInFlight = null;
  }

  function reseedAllState() {
    if (!isLeader || !NS.state.user) return Promise.resolve(false);
    return Promise.all(ALL_KEYS.map(function (key) {
      return readLocalValue(key).then(function (val) {
        if (val === null || val === undefined) return false;
        if (key === 'vision:boards' && (!Array.isArray(val) || !val.length)) return false;
        if (key === 'facture:doc' && (!val || !val.fields || !Object.keys(val.fields).length)) return false;
        return enqueue(key, function () {
          delete leaderDirty[key];
          return publishStateKey(key, val, { force: true });
        });
      });
    })).then(function () { return true; });
  }

  // Local edit detection: ONLY in app windows, ONLY for that app's own keys.
  function checkLocalChanges(onlyKeys) {
    var keys = (onlyKeys && onlyKeys.length ? onlyKeys : myKeys).filter(function (k) {
      return myKeys.indexOf(k) !== -1 && SYNC_DEFS[k];
    });
    if (!keys.length) return Promise.resolve();
    var jobs = keys.map(function (key) {
      return enqueue(key, function () {
        return readLocalValue(key).then(function (val) {
          var h = hashVal(val === undefined ? null : val);
          if (!baselineSet[key]) {
            lastKnownHash[key] = h;
            lastLocalHash[key] = h;
            baselineSet[key] = true;
            return;
          }
          if (h === lastLocalHash[key] || h === lastKnownHash[key]) {
            lastLocalHash[key] = h;
            return;
          }
          if (val === null || val === undefined) {
            lastLocalHash[key] = h;
            return;
          }
          // Baseline update even while signed out so sign-out edits are not uploaded later.
          lastKnownHash[key] = h;
          lastLocalHash[key] = h;
          if (!NS.state.user) return;

          var ts = Date.now();
          dispatchSyncedEvent();
          bcSend({ type: 'local-edit', key: key, value: val, h: h, ts: ts });
          if (isLeader) {
            setLeaderDirty(key, val, h, ts);
          }
        }, function () {});
      });
    });
    return Promise.all(jobs);
  }

  function notifyStorageKey(storageKey) {
    var mapped = (STORAGE_TO_SYNC[storageKey] || []).filter(function (k) { return myKeys.indexOf(k) !== -1; });
    if (mapped.length) {
      if (checkTimer) clearTimeout(checkTimer);
      checkTimer = setTimeout(function () { checkTimer = null; checkLocalChanges(mapped); }, 250);
    }
  }

  // --- Leadership election (one sync leader per browser profile) ---
  function setLeader(next) {
    next = !!next;
    if (isLeader === next) return;
    isLeader = next;
    if (isLeader) {
      lastStateCursorMs = Math.max(lastStateCursorMs, Date.now() - 15000);
      if (NS.state.user) {
        syncActiveForUser = NS.state.user.id;
        reconcileState();
        startPolling();
      }
    } else {
      stopPolling();
      clearAllPubTimers();
    }
  }

  function initLeaseFallback() {
    if (leaseStarted) return;
    leaseStarted = true;
    function tick() {
      try {
        var now = Date.now();
        var cur = parseJSON(nativeLS.get(LEASE_KEY));
        if (!cur || cur.exp < now || cur.tab === TAB_ID) {
          nativeLS.set(LEASE_KEY, JSON.stringify({ tab: TAB_ID, exp: now + 8000 }));
          var chk = parseJSON(nativeLS.get(LEASE_KEY));
          setLeader(!!(chk && chk.tab === TAB_ID));
        } else {
          setLeader(false);
        }
      } catch (e) {}
    }
    tick();
    setInterval(tick, 3000);
  }

  function initLeadership() {
    if (leadershipStarted) return;
    leadershipStarted = true;
    if (navigator.locks && typeof navigator.locks.request === 'function') {
      try {
        navigator.locks.request(LOCK_NAME, { mode: 'exclusive' }, function () {
          setLeader(true);
          return new Promise(function () {}); // hold for page lifetime; auto-released on unload/close
        }).catch(function () { initLeaseFallback(); });
        return;
      } catch (e) {}
    }
    initLeaseFallback();
  }
  initLeadership();

  // Baseline local hashes early so hydrated state is never misread as a fresh edit.
  Promise.resolve(NS.factureBootPromise || null).then(function () {
    setTimeout(ensureWindowBaseline, 120);
  });
  setTimeout(function () { ensureWindowBaseline(); }, 600);

  // Periodic safety net for local edits that did not pass through hooked APIs.
  setInterval(function () {
    if (NS.state.user && myKeys.length) checkLocalChanges(myKeys);
  }, 2000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && NS.state.user) {
      if (isLeader) pullIncremental();
      if (myKeys.length) checkLocalChanges(myKeys);
    }
  });
  window.addEventListener('online', function () {
    if (NS.state.user && isLeader) {
      pullIncremental();
      ALL_KEYS.forEach(function (k) { if (leaderDirty[k]) schedulePublish(k); });
    }
  });

  NS.dataSync = {
    SYNC_DEFS: SYNC_DEFS,
    FACTURE_FIELD_IDS: FACTURE_FIELD_IDS,
    FACTURE_LS_KEY: FACTURE_LS_KEY,
    STORAGE_TO_SYNC: STORAGE_TO_SYNC,
    readFactureSnapshot: readFactureSnapshot,
    applyFactureSnapshotInPage: applyFactureSnapshotInPage,
    readLocalValue: readLocalValue,
    checkLocalChanges: checkLocalChanges,
    notifyStorageKey: notifyStorageKey,
    notifyFactureEdited: function () { notifyStorageKey('aracs_facture_doc_v1'); },
    publishStateKey: publishStateKey,
    handleRemoteRow: handleRemoteRow,
    pullIncremental: pullIncremental,
    reconcileState: reconcileState,
    reseedAllState: reseedAllState,
    ensureLocalHashes: ensureLocalHashes,
    onUserSignedIn: onUserSignedIn,
    onUserSignedOut: onUserSignedOut,
    writeBackingStore: writeBackingStore,
    isLeader: function () { return isLeader; }
  };
})();
