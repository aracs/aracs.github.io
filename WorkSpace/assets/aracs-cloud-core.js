/*
 * ARACS Cloud — Core utilities: SHA-256, secret redaction, structured diff engine,
 * fast change hashing, and an in-memory-only audit log store.
 * Audit logs are NEVER persisted on local disk (memory + cloud while signed in).
 * Logs are not auto-deleted; they are removed only by an explicit user action.
 */
(function () {
  'use strict';
  var NS = (window.ARACSCloud = window.ARACSCloud || {});
  if (NS.__coreLoaded) return;
  NS.__coreLoaded = true;

  // Capture native localStorage methods before any hooks are installed.
  NS.nativeLS = {
    get: function (k) { try { return Storage.prototype.getItem.call(window.localStorage, k); } catch (e) { return null; } },
    set: function (k, v) { try { Storage.prototype.setItem.call(window.localStorage, k, String(v)); } catch (e) {} },
    remove: function (k) { try { Storage.prototype.removeItem.call(window.localStorage, k); } catch (e) {} }
  };

  // Remove legacy on-disk audit caches from earlier versions (privacy guarantee).
  try {
    NS.nativeLS.remove('aracs_cloud_fallback_logs');
    NS.nativeLS.remove('aracs_cloud_fallback_tombstones');
    NS.nativeLS.remove('sb-zdavsjheiupwmccpdatq-auth-token');
    if (window.indexedDB && indexedDB.deleteDatabase) {
      var delReq = indexedDB.deleteDatabase('ARACS_AuditDB');
      delReq.onsuccess = delReq.onerror = delReq.onblocked = function () {};
    }
  } catch (e) {}

  var CFG = window.ARACS_CLOUD_CONFIG || {};
  NS.CFG = CFG;
  NS.IS_TOP = (function () { try { return window.top === window.self; } catch (e) { return true; } })();
  NS.APP_NAME = (function () {
    var p = (location.pathname || '').toLowerCase();
    if (p.indexOf('facture-suite') !== -1) return 'Facture Suite';
    if (p.indexOf('moneyflow') !== -1) return 'MoneyFlow';
    if (p.indexOf('vision-pro') !== -1) return 'Vision Pro';
    if (p.indexOf('worksuite-pro') !== -1) return 'WorkSuite Pro';
    return 'Workspace';
  })();
  NS.SALT_PREFIX = CFG.deleteSaltPrefix || 'aracs-workspace-log-delete-v1:';
  NS.DELETE_HASH = CFG.deletePasswordHash || '';
  NS.state = NS.state || {
    user: null,
    session: null,
    logsUnlocked: false,
    logsViewerOpen: false,
    cloud: { state: 'local', message: 'Sign in to sync', lastSync: null, realtime: false }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(b);
    else for (var i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  function getDeviceId() {
    var k = 'aracs_cloud_device_id';
    var v = NS.nativeLS.get(k);
    if (!v) { v = uuid(); NS.nativeLS.set(k, v); }
    return v;
  }

  function cleanClone(v) {
    try { return JSON.parse(JSON.stringify(v)); } catch (e) { return String(v); }
  }

  // --- Pure JS SHA-256 fallback (for non-secure-context origins) ---
  function sha256Sync(input) {
    var utf8 = unescape(encodeURIComponent(String(input)));
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    function rr(x, n) { return (x >>> n) | (x << (32 - n)); }
    var bitLen = utf8.length * 8;
    utf8 += String.fromCharCode(0x80);
    while (utf8.length % 64 !== 56) utf8 += '\x00';
    var bytes = [];
    for (var i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i) & 255);
    var hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    for (var off = 0; off < bytes.length; off += 64) {
      var w = new Array(64);
      for (var t = 0; t < 16; t++) {
        var p = off + t * 4;
        w[t] = ((bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3]) >>> 0;
      }
      for (var t2 = 16; t2 < 64; t2++) {
        var s0 = rr(w[t2 - 15], 7) ^ rr(w[t2 - 15], 18) ^ (w[t2 - 15] >>> 3);
        var s1 = rr(w[t2 - 2], 17) ^ rr(w[t2 - 2], 19) ^ (w[t2 - 2] >>> 10);
        w[t2] = (w[t2 - 16] + s0 + w[t2 - 7] + s1) >>> 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (var t3 = 0; t3 < 64; t3++) {
        var S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t3] + w[t3]) >>> 0;
        var S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2b = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2b) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H.map(function (x) { return ('00000000' + x.toString(16)).slice(-8); }).join('');
  }

  function sha256Hex(text) {
    if (window.crypto && crypto.subtle && typeof TextEncoder !== 'undefined') {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      }).catch(function () { return sha256Sync(text); });
    }
    return Promise.resolve(sha256Sync(text));
  }

  // Fast non-crypto 53-bit string hash for local dirty-change detection (cyrb53).
  function fastHash(str) {
    str = String(str);
    var h1 = 0xdeadbeef ^ str.length, h2 = 0x41c6ce57 ^ str.length;
    for (var i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16) + ':' + str.length;
  }

  // --- Secret redaction ---
  var SECRET_KEY_RE = /password|passwd|pwd|passphrase|secret|token|apikey|api_key|api-key|service_role|authorization|access_key|private_key|credential/i;
  function isSecretField(k) { return SECRET_KEY_RE.test(String(k)); }

  function isSensitiveString(s) {
    return /sb_secret_|sb_secret|eyJhbGciOiJIUzI1Ni/i.test(s) || /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(s);
  }

  function redactSecrets(v, depth) {
    depth = depth || 0;
    if (depth > 8 || v == null) return v;
    if (typeof v === 'string') return isSensitiveString(v) ? '[REDACTED secret-like value]' : v;
    if (Array.isArray(v)) return v.map(function (x) { return redactSecrets(x, depth + 1); });
    if (typeof v === 'object') {
      var out = {};
      Object.keys(v).forEach(function (k) {
        out[k] = isSecretField(k) ? '[REDACTED]' : redactSecrets(v[k], depth + 1);
      });
      return out;
    }
    return v;
  }

  // --- Diff engine ---
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

  function parseMaybeJSON(s) {
    if (typeof s !== 'string') return s;
    var t = s.trim();
    if (!t) return s;
    try { return JSON.parse(t); } catch (e) { return s; }
  }

  function eqVal(a, b) {
    if (a === b) return true;
    if (a == null || b == null) return false;
    try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; }
  }

  function stripHtml(s) { return String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }

  function shortLabel(item) {
    if (!isObj(item)) return String(item == null ? '' : item).slice(0, 32);
    var cand = item.title || item.name || item.action || item.category || item.type || item.desc || item.note || item.email || item.id || item.timestamp;
    var s = stripHtml(cand == null ? '' : cand).slice(0, 34);
    return s || '';
  }

  function summarizeObj(obj) {
    if (!isObj(obj)) return clipVal(obj);
    var prefer = ['name', 'title', 'action', 'type', 'amount', 'qty', 'price', 'status', 'date', 'category', 'phone', 'email', 'note', 'notes'];
    var out = {}, count = 0;
    var keys = prefer.concat(Object.keys(obj));
    for (var i = 0; i < keys.length && count < 8; i++) {
      var k = keys[i];
      if (!(k in obj) || k in out) continue;
      if (isSecretField(k)) { out[k] = '[REDACTED]'; count++; continue; }
      var v = obj[k];
      if (v == null || typeof v === 'number' || typeof v === 'boolean') { out[k] = v; count++; continue; }
      if (typeof v === 'string') {
        if (/^(photo|image|avatar|picture|logo)$/i.test(k) && v.length > 60) out[k] = '[image/data, ' + v.length + ' chars]';
        else out[k] = clipVal(v);
        count++;
      }
    }
    return out;
  }

  function clipVal(v) {
    if (v == null || typeof v === 'number' || typeof v === 'boolean') return v === undefined ? null : v;
    if (typeof v === 'string') {
      if (/^data:/i.test(v) && v.length > 80) return '[embedded data, ' + v.length + ' chars]';
      if (isSensitiveString(v)) return '[REDACTED secret-like value]';
      return v.length > 900 ? v.slice(0, 900) + '… (' + v.length + ' chars)' : v;
    }
    var c;
    try { c = JSON.stringify(v); } catch (e) { c = String(v); }
    if (c.length > 1400) return c.slice(0, 1400) + '… (' + c.length + ' chars total)';
    try { return JSON.parse(c); } catch (e) { return c; }
  }

  function baseItemKey(item, idx) {
    if (!isObj(item)) return 'idx:' + idx;
    if (item.id !== undefined && item.id !== null && item.id !== '') return 'id:' + item.id;
    if (item.timestamp !== undefined) return 'ts:' + item.timestamp + '|' + (item.type || item.action || '');
    if (item.name || item.title) return 'nm:' + (item.name || item.title);
    return 'idx:' + idx;
  }

  function diffInto(before, after, path, changes, stats, opts, depth) {
    if (changes.length >= 350) { stats.truncated = true; return; }
    depth = depth || 0;
    if (depth > 9) {
      if (!eqVal(before, after)) { changes.push({ type: 'changed', field: path || '(root)', before: clipVal(before), after: clipVal(after) }); stats.modified++; }
      return;
    }

    var bothArr = Array.isArray(before) && Array.isArray(after);
    if (bothArr) {
      var recordLike = before.some(isObj) || after.some(isObj);
      if (!recordLike) {
        if (before.length > 30 || after.length > 30) {
          if (!eqVal(before, after)) { changes.push({ type: 'changed', field: path, before: clipVal(before), after: clipVal(after) }); stats.modified++; }
        } else {
          diffInto(before, after, path, changes, stats, opts, depth + 1);
        }
        return;
      }
      var seenB = {}, seenA = {};
      var aKeys = after.map(function (it, i) {
        var base = baseItemKey(it, i), n = (seenA[base] || 0);
        seenA[base] = n + 1;
        return n ? base + '#' + n : base;
      });
      bKeysLoop(before, seenB, after, aKeys);
      function bKeysLoop(bArr, sB, aArr, kA) {
        var bMap = {}, aMap = {};
        bArr.forEach(function (it, i) {
          var base = baseItemKey(it, i), n = (sB[base] || 0); sB[base] = n + 1;
          var k = n ? base + '#' + n : base;
          bMap[k] = it;
        });
        kA.forEach(function (k, i) { aMap[k] = aArr[i]; });
        Object.keys(bMap).forEach(function (k) {
          if (changes.length >= 350) { stats.truncated = true; return; }
          if (!(k in aMap)) {
            stats.removed++;
            changes.push({ type: 'removed', field: path + '[' + (shortLabel(bMap[k]) || k) + ']', before: clipVal(summarizeObj(bMap[k])), after: null });
          } else {
            var lbl = shortLabel(aMap[k]) || shortLabel(bMap[k]) || k;
            diffInto(bMap[k], aMap[k], path + '[' + lbl + ']', changes, stats, opts, depth + 1);
          }
        });
        Object.keys(aMap).forEach(function (k) {
          if (changes.length >= 350) { stats.truncated = true; return; }
          if (!(k in bMap)) {
            stats.added++;
            changes.push({ type: 'added', field: path + '[' + (shortLabel(aMap[k]) || k) + ']', before: null, after: clipVal(summarizeObj(aMap[k])) });
          }
        });
      }
      return;
    }

    if (Array.isArray(before) || Array.isArray(after)) {
      if (!eqVal(before, after)) {
        changes.push({ type: 'changed', field: path || '(value)', before: clipVal(before), after: clipVal(after) });
        stats.modified++;
      }
      return;
    }

    if (isObj(before) && isObj(after)) {
      var keys = {}, list = [];
      Object.keys(before).forEach(function (k) { if (!keys[k]) { keys[k] = 1; list.push(k); } });
      Object.keys(after).forEach(function (k) { if (!keys[k]) { keys[k] = 1; list.push(k); } });
      var ignore = opts && opts.ignoreKeys;
      list.forEach(function (k) {
        if (changes.length >= 350) { stats.truncated = true; return; }
        if (ignore && ignore.indexOf(k) !== -1) { stats.ignored++; return; }
        var kp = path ? path + '.' + k : k;
        if (isSecretField(k)) {
          if (!eqVal(before[k], after[k])) {
            stats.redacted++;
            changes.push({ type: 'changed', field: kp, before: '[REDACTED]', after: '[REDACTED]' });
          }
          return;
        }
        diffInto(before[k], after[k], kp, changes, stats, opts, depth + 1);
      });
      return;
    }

    if (!eqVal(before, after)) {
      changes.push({ type: 'changed', field: path || '(value)', before: clipVal(before), after: clipVal(after) });
      stats.modified++;
    }
  }

  function fmtShort(v) {
    if (v === null || v === undefined) return '∅';
    var s = typeof v === 'string' ? stripHtml(v) : JSON.stringify(v);
    return s.length > 55 ? s.slice(0, 55) + '…' : s;
  }

  function prettifyPath(p) {
    var map = {
      'fields.': 'Field ', 'items': 'Line items', 'presetsList': 'Item presets', 'categoriesList': 'Categories',
      'scheduleConfig': 'Schedule table', 'schedulePresetsList': 'Schedule presets',
      'transactions': 'Transactions', 'categoryBudgets': 'Category budgets', 'budget': 'Monthly budget',
      'logs': 'Logs', 'timelineLogs': 'Activity logs', 'payments': 'Payments', 'steps': 'Steps'
    };
    var out = p;
    Object.keys(map).forEach(function (k) {
      if (out.indexOf(k) === 0) out = map[k] + out.slice(k.length);
    });
    return out;
  }

  function buildDiff(beforeRaw, afterRaw, opts) {
    opts = opts || {};
    var before = opts.rawBefore !== undefined ? opts.rawBefore : parseMaybeJSON(beforeRaw);
    var after = opts.rawAfter !== undefined ? opts.rawAfter : parseMaybeJSON(afterRaw);
    var rootLabel = opts.rootLabel || '';
    if ((before === null || before === undefined) && (isObj(after) || Array.isArray(after))) before = Array.isArray(after) ? [] : {};
    if ((after === null || after === undefined) && (isObj(before) || Array.isArray(before)) && opts.removedKey) after = Array.isArray(before) ? [] : {};

    var changes = [];
    var stats = { added: 0, removed: 0, modified: 0, ignored: 0, redacted: 0, truncated: false };
    diffInto(before, after, rootLabel, changes, stats, { ignoreKeys: opts.ignoreKeys || [] }, 0);
    changes.forEach(function (c) { c.field = prettifyPath(c.field); });

    var action = opts.action || (stats.added > 0 && stats.removed === 0 && stats.modified === 0 ? 'INSERT' : (stats.removed > 0 && stats.added === 0 && stats.modified === 0 ? 'DELETE' : 'UPDATE'));
    var parts = [];
    if (stats.added) parts.push('+' + stats.added + ' added');
    if (stats.removed) parts.push('-' + stats.removed + ' removed');
    if (stats.modified) parts.push('~' + stats.modified + ' changed');
    if (stats.redacted) parts.push(stats.redacted + ' redacted');
    var frags = changes.filter(function (c) { return c.type === 'changed'; }).slice(0, 3).map(function (c) {
      var last = c.field.split('.').pop();
      return last + ': ' + fmtShort(c.before) + ' → ' + fmtShort(c.after);
    });
    if (!frags.length && changes.length) {
      frags = changes.slice(0, 2).map(function (c) { return (c.type === 'added' ? 'Added ' : 'Removed ') + c.field; });
    }
    var label = opts.summaryPrefix || opts.label || 'Modified data';
    var summary = label + (parts.length ? ' (' + parts.join(', ') + ')' : ' (no net field difference)') +
      (frags.length ? ': ' + frags.join('; ') + (changes.length > 3 ? '… (+' + (changes.length - 3) + ' more)' : '') : '');
    if (summary.length > 520) summary = summary.slice(0, 520) + '…';

    return {
      summary: summary,
      action: action,
      details: {
        target: opts.target || opts.label || null,
        totals: stats,
        changeCount: changes.length,
        changes: changes
      },
      hasChanges: changes.length > 0
    };
  }

  // --- In-memory-only audit log store ---
  // No IndexedDB, no localStorage. Kept in memory for the current page session;
  // logs are only removed when the user explicitly deletes them.
  var mem = new Map(), tombs = new Set();
  var store = {
    mode: function () { return 'memory'; },
    ready: function () { return Promise.resolve(true); },
    put: function (entry) {
      if (!entry || !entry.id || entry.category === 'sync') return Promise.resolve(entry || null);
      if (tombs.has(entry.id)) return Promise.resolve(entry);
      mem.set(entry.id, cleanClone(entry));
      return Promise.resolve(entry);
    },
    putAll: function (entries) {
      (entries || []).forEach(function (e) {
        if (e && e.id && e.category !== 'sync' && !tombs.has(e.id)) mem.set(e.id, cleanClone(e));
      });
      return Promise.resolve(entries || []);
    },
    getAll: function () {
      var arr = Array.from(mem.values());
      arr.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
      return Promise.resolve(arr);
    },
    getTombstoneSet: function () {
      var s = {};
      tombs.forEach(function (id) { s[id] = true; });
      return Promise.resolve(s);
    },
    deleteIds: function (ids, recordTombstones) {
      (ids || []).forEach(function (id) {
        mem.delete(id);
        if (recordTombstones) tombs.add(id);
      });
      return Promise.resolve();
    },
    has: function (id) { return mem.has(id); },
    clearAll: function () { mem.clear(); tombs.clear(); return Promise.resolve(); }
  };

  NS.core = {
    esc: esc,
    uuid: uuid,
    getDeviceId: getDeviceId,
    cleanClone: cleanClone,
    sha256Hex: sha256Hex,
    sha256Sync: sha256Sync,
    fastHash: fastHash,
    redactSecrets: redactSecrets,
    isSecretField: isSecretField,
    isObj: isObj,
    parseMaybeJSON: parseMaybeJSON,
    buildDiff: buildDiff,
    store: store
  };
})();
