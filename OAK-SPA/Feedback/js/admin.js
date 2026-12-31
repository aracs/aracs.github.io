/** OAK Serinity SPA — Guestbook management dashboard */
import { ADMIN_I18N } from './i18n.js';
import { LOCAL_STORAGE_KEY } from './config.js';
import {
  checkConnection, fetchAllFeedback, deleteFeedback, subscribeToFeedback,
  isConfigured, signIn, signOut, getSession,
} from './client.js';
import { getOverallIconSvg, renderLeafRowHtml } from './icons.js';
import {
  escapeHtml, formatDisplayDate, formatDateTime, formatBytes, normalizePhotos, photoSrc, showToast,
} from './utils.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let lang = params.get('lang') === 'fr' ? 'fr' : 'en';
document.documentElement.lang = lang;

const state = {
  view: 'overview',
  cloud: [],
  local: [],
  online: false,
  search: '',
  rating: 'all',
  sort: 'newest',
  langFilter: 'all',
  dateFrom: '',
  dateTo: '',
  chips: new Set(),
  pendingDelete: null,
  unsubscribe: null,
  loadingCloud: false,
  dataVersion: 0,
  lightboxPhotos: [],
  lightboxIndex: -1,
  selectedEntryId: null,
  mediaList: [],
};

const dom = {
  authPanel: $('authPanel'),
  adminPanel: $('adminPanel'),
  signInForm: $('signInForm'),
  signInEmail: $('adminEmail'),
  signInPassword: $('adminPassword'),
  signInBtn: $('signInBtn'),
  signInError: $('signInError'),
  togglePasswordBtn: $('togglePasswordBtn'),
  adminUser: $('adminUser'),
  signOutBtn: $('signOutBtn'),
  langToggleBtn: $('langToggleBtn'),
  badge: $('connectionBadge'),
  offlineNotice: $('offlineNotice'),
  entries: $('entriesContainer'),
  recentList: $('recentList'),
  guests: $('guestsContainer'),
  media: $('mediaContainer'),
  detailModal: $('detailModal'),
  detailBody: $('detailBody'),
  lightbox: $('lightbox'),
  lightboxImg: $('lightboxImg'),
  lightboxCaption: $('lightboxCaption'),
  lightboxCounter: $('lightboxCounter'),
  lightboxDownload: $('lightboxDownload'),
};

function a(key) {
  return ADMIN_I18N[lang]?.[key] || ADMIN_I18N.en[key] || key;
}

function placeholderImage(label = 'OAK+Souvenir') {
  return `https://placehold.co/800x600/EAE4DA/2D2722?text=${encodeURIComponent(label)}`;
}

function applyStaticText() {
  document.querySelectorAll('[data-admin-i18n]').forEach((el) => {
    const key = el.getAttribute('data-admin-i18n');
    if (a(key) !== key) el.textContent = a(key);
  });
  document.querySelectorAll('[data-admin-i18n-placeholder]').forEach((el) => {
    el.placeholder = a(el.getAttribute('data-admin-i18n-placeholder'));
  });
  dom.togglePasswordBtn.textContent = dom.signInPassword.type === 'password' ? a('show') : a('hide');

  const fill = (id, options, current) => {
    const el = $(id);
    el.innerHTML = options.map(([value, label]) =>
      `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`
    ).join('');
    if (current !== undefined) el.value = current;
  };
  fill('ratingFilter', [
    ['all', a('filterAll')],
    ...[5, 4, 3, 2, 1].map((n) => [String(n), `${n} / 5`]),
  ], state.rating);
  fill('sortSelect', [
    ['newest', a('sortNewest')],
    ['oldest', a('sortOldest')],
    ['highest', a('sortHighest')],
    ['lowest', a('sortLowest')],
  ], state.sort);
  fill('langFilter', [
    ['all', a('filterAllLang')],
    ['en', a('langEn')],
    ['fr', a('langFr')],
  ], state.langFilter);
  $('mediaCount').textContent = a('mediaCount');
  $('statAvgTrend').textContent = a('kpiAllTime');
  $('statPhotoBytes').textContent = a('kpiAllTime');
  $('statNotePct').textContent = a('kpiAllTime');
}

function setBadge(online) {
  dom.badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${online ? 'bg-sage' : 'bg-clay'}"></span><span>${escapeHtml(online ? a('cloudBadge') : a('localBadge'))}</span>`;
  dom.offlineNotice.classList.toggle('hidden', online);
}

function loadLocalEntries() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return (Array.isArray(parsed) ? parsed : []).map((e) => ({ ...e, source: 'local' }));
  } catch {
    return [];
  }
}

function allEntries() {
  const ids = new Set(state.cloud.map((e) => e.id));
  const onlyLocal = state.local.filter((e) => !ids.has(e.id));
  return [...state.cloud, ...onlyLocal].sort(
    (x, y) => new Date(y.submittedAt || 0) - new Date(x.submittedAt || 0)
  );
}

/* ---------- Analytics ---------- */

function computeAnalytics(entries) {
  const ratings = entries.map((e) => Number(e.overallRating)).filter((n) => n >= 1 && n <= 5);
  const avg = ratings.length ? ratings.reduce((s, n) => s + n, 0) / ratings.length : 0;
  const photos = entries.flatMap(normalizePhotos);
  const notes = entries.filter((e) => (e.note || '').trim());
  const withIntent = entries.filter((e) => (e.returnIntent || '').trim());
  const returnYes = withIntent.filter((e) => /yes|certainly|oui|certainement|likely/i.test(e.returnIntent));
  const showcase = entries.filter((e) => e.allowShowcase);

  const ratingDist = [5, 4, 3, 2, 1].map((n) => ({ rating: n, count: ratings.filter((r) => r === n).length }));
  const ritualMap = new Map();
  const detailMap = new Map();
  for (const e of entries) {
    for (const r of e.rituals || []) ritualMap.set(r, (ritualMap.get(r) || 0) + 1);
    for (const s of e.serviceRatings || []) {
      const cur = detailMap.get(s.title) || { sum: 0, n: 0 };
      cur.sum += Number(s.score) || 0;
      cur.n += 1;
      detailMap.set(s.title, cur);
    }
  }
  const rituals = [...ritualMap.entries()].map(([title, count]) => ({ title, count }))
    .sort((x, y) => y.count - x.count);
  const details = [...detailMap.entries()].map(([title, v]) => ({ title, avg: v.sum / v.n, n: v.n }))
    .sort((x, y) => y.avg - x.avg);

  // Last 14 days (local dates)
  const days = [];
  const today = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push({
      key,
      label: d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: '2-digit', month: 'short' }),
      count: 0,
    });
  }
  const dayMap = new Map(days.map((d) => [d.key, d]));
  for (const e of entries) {
    const key = String(e.submittedAt || '').slice(0, 10);
    if (dayMap.has(key)) dayMap.get(key).count += 1;
  }

  return {
    count: entries.length,
    avg,
    photos,
    photoBytes: photos.reduce((s, p) => s + (Number(p.bytes) || 0), 0),
    notes: notes.length,
    returnPct: withIntent.length ? Math.round((returnYes.length / withIntent.length) * 100) : null,
    showcasePct: entries.length ? Math.round((showcase.length / entries.length) * 100) : 0,
    ratingDist,
    rituals,
    details,
    days,
  };
}

function renderBarChart(target, rows, total, emptyText) {
  if (!rows.length) {
    target.innerHTML = `<p class="text-xs text-bark italic py-3">${escapeHtml(emptyText)}</p>`;
    return;
  }
  const max = Math.max(...rows.map((r) => r.value), 1);
  target.innerHTML = rows.map((r) => `
    <div class="flex items-center gap-3 min-w-0">
      <span class="chart-label w-24 sm:w-32 shrink-0 truncate" title="${escapeHtml(r.label)}">${escapeHtml(r.label)}</span>
      <div class="chart-track"><div class="chart-fill ${r.tone || ''}" style="width:${Math.round((r.value / max) * 100)}%"></div></div>
      <span class="chart-label w-12 text-right shrink-0 tabular-nums">${r.display ?? r.value}</span>
    </div>`).join('');
}

function renderCharts(entries) {
  const s = computeAnalytics(entries);

  $('statCount').textContent = String(s.count);
  $('statAvg').textContent = s.avg ? s.avg.toFixed(1) + ' / 5' : '—';
  $('statPhotos').textContent = String(s.photos.length);
  $('statNotes').textContent = String(s.notes);
  $('statReturn').textContent = s.returnPct === null ? '—' : s.returnPct + '%';
  $('statShowcase').textContent = s.count ? s.showcasePct + '%' : '—';
  $('statPhotoBytes').textContent = s.photoBytes ? formatBytes(s.photoBytes) + ' total' : a('kpiAllTime');
  $('statNotePct').textContent = s.count ? Math.round((s.notes / s.count) * 100) + '% of reflections' : a('kpiAllTime');
  $('ratingChartTotal').textContent = `${s.count}`;
  $('ritualChartTotal').textContent = `${s.rituals.length}`;

  renderBarChart(
    $('ratingChart'),
    s.ratingDist.map((r) => ({ label: `${r.rating} / 5`, value: r.count, display: `${r.count}`, tone: r.rating >= 4 ? '' : 'clay' })),
    s.count, a('chartEmpty')
  );
  renderBarChart(
    $('ritualChart'),
    s.rituals.map((r) => ({ label: r.title, value: r.count, display: `${r.count}` })),
    s.count, a('chartEmpty')
  );
  renderBarChart(
    $('detailChart'),
    s.details.map((d) => ({ label: d.title, value: d.avg, display: d.avg.toFixed(1), tone: d.avg >= 4 ? '' : 'clay' })),
    s.count, a('chartEmpty')
  );

  const maxDay = Math.max(...s.days.map((d) => d.count), 1);
  $('activityChart').innerHTML = s.days.map((d) => {
    const height = Math.round((d.count / maxDay) * 100);
    return `<div class="flex-1 min-w-0 flex flex-col items-center gap-1 group" title="${escapeHtml(d.label)}: ${d.count}">
      <div class="w-full rounded-t-md transition-all ${d.count ? 'bg-sage group-hover:bg-oak' : 'bg-stone'}" style="height:${Math.max(height, 4)}%"></div>
      <span class="text-[9px] text-bark truncate w-full text-center">${d.count ? escapeHtml(d.label.split(' ')[0]) : ''}</span>
    </div>`;
  }).join('');

  $('recentList').innerHTML = entries.slice(0, 3).length
    ? entries.slice(0, 3).map((entry) => `
      <button type="button" data-open-detail="${escapeHtml(entry.id)}" class="text-left rounded-xl border border-sand bg-linen/70 hover:border-oak p-4 transition-colors min-w-0">
        <div class="flex items-center justify-between gap-2">
          <span class="font-serif text-xl text-espresso truncate">${escapeHtml(entry.guestName)}</span>
          <span class="text-oak shrink-0">${getOverallIconSvg(Number(entry.overallRating) || 3, 'w-5 h-5')}</span>
        </div>
        <p class="text-[10px] uppercase tracking-[0.12em] text-bark mt-1 truncate">${escapeHtml(formatDisplayDate(entry.visitDate, lang))} · ${escapeHtml(entry.id)}</p>
        <p class="text-xs text-oak/90 italic mt-2 line-clamp-2">${entry.note ? '“' + escapeHtml(entry.note) + '”' : escapeHtml(a('noNote'))}</p>
      </button>`).join('')
    : `<div class="col-span-full text-xs text-bark italic py-4">${escapeHtml(a('empty'))}</div>`;
}

/* ---------- Filtering ---------- */

function filteredEntries(entries) {
  const q = state.search.trim().toLowerCase();
  const rows = entries.filter((entry) => {
    if (state.rating !== 'all' && Number(entry.overallRating) !== Number(state.rating)) return false;
    if (state.langFilter !== 'all' && entry.language !== state.langFilter) return false;
    if (state.chips.has('showcase') && !entry.allowShowcase) return false;
    if (state.chips.has('photos') && normalizePhotos(entry).length === 0) return false;
    if (state.chips.has('notes') && !(entry.note || '').trim()) return false;
    const day = String(entry.visitDate || entry.submittedAt || '').slice(0, 10);
    if (state.dateFrom && day < state.dateFrom) return false;
    if (state.dateTo && day > state.dateTo) return false;
    if (!q) return true;
    const haystack = [
      entry.id, entry.guestName, entry.note, entry.returnIntent, entry.overallLabel,
      ...(entry.rituals || []),
      ...normalizePhotos(entry).map((p) => p.caption),
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  });
  const time = (e) => new Date(e.submittedAt || 0).getTime();
  if (state.sort === 'oldest') rows.sort((x, y) => time(x) - time(y));
  else if (state.sort === 'highest') rows.sort((x, y) => (Number(y.overallRating) || 0) - (Number(x.overallRating) || 0) || time(y) - time(x));
  else if (state.sort === 'lowest') rows.sort((x, y) => (Number(x.overallRating) || 0) - (Number(y.overallRating) || 0) || time(y) - time(x));
  else rows.sort((x, y) => time(y) - time(x));
  return rows;
}

/* ---------- Reflection cards ---------- */

function photoFigure(ph, entry, extraClass = '') {
  const src = photoSrc(ph);
  const fallback = ph.fallbackUrl || placeholderImage();
  return `<figure class="bg-linen p-2.5 pb-3 rounded-xl border border-sand shadow-polaroid flex flex-col min-w-0 ${extraClass}">
    <button type="button" class="photo-trigger relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-stone group" data-entry-id="${escapeHtml(entry.id)}" aria-label="${escapeHtml(a('openPhoto'))}">
      <img src="${escapeHtml(src)}" data-fallback="${escapeHtml(fallback)}" alt="${escapeHtml(ph.caption || a('photoAlt'))}" loading="lazy"
        class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
    </button>
    <figcaption class="mt-2 px-0.5 min-w-0">
      <p class="font-serif italic text-sm text-espresso truncate">${escapeHtml(ph.caption || 'OAK Serinity')}</p>
      <p class="text-[10px] uppercase tracking-wider text-bark truncate">${escapeHtml(ph.meta || '')}${ph.bytes ? ' · ' + escapeHtml(formatBytes(ph.bytes)) : ''}</p>
    </figcaption>
  </figure>`;
}

function renderEntryCard(entry) {
  const photos = normalizePhotos(entry);
  const services = Array.isArray(entry.serviceRatings) ? entry.serviceRatings : [];
  const deleting = state.pendingDelete === entry.id;

  const ritualsHtml = (entry.rituals || []).length
    ? `<div class="flex flex-wrap gap-1.5">${entry.rituals.map((r) =>
        `<span class="rounded-full bg-linen border border-sand px-2.5 py-1 text-[11px] text-oak">${escapeHtml(r)}</span>`).join('')}</div>`
    : `<p class="text-xs text-bark italic">${escapeHtml(a('noRituals'))}</p>`;

  const servicesHtml = services.length
    ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
        ${services.map((s) => `<div class="flex items-center justify-between gap-2 text-xs">
          <span class="text-bark truncate">${escapeHtml(s.title)}</span>
          ${renderLeafRowHtml(Number(s.score) || 0, 'w-4 h-4 shrink-0')}
        </div>`).join('')}
      </div>`
    : `<p class="text-xs text-bark italic">${escapeHtml(a('noRatings'))}</p>`;

  const noteHtml = (entry.note || '').trim()
    ? `<blockquote class="border-l-2 border-sage pl-4 py-0.5 font-serif italic text-lg sm:text-xl text-espresso leading-relaxed break-words">“${escapeHtml(entry.note)}”</blockquote>`
    : `<p class="text-xs text-bark italic">${escapeHtml(a('noNote'))}</p>`;

  const badge = entry.source === 'cloud'
    ? `<span class="rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider border border-sage/40 bg-sage-soft text-sage">${escapeHtml(a('cloudBadge'))}</span>`
    : `<span class="rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider border border-sand bg-linen text-bark">${escapeHtml(a('localBadge'))}</span>`;

  return `
    <article class="rounded-2xl border border-sand bg-paper p-4 sm:p-6 shadow-paper space-y-4 min-w-0" data-entry-id="${escapeHtml(entry.id)}">
      <div class="flex flex-wrap items-start justify-between gap-3 border-b border-sand/70 pb-4">
        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="font-serif text-2xl sm:text-3xl text-espresso break-words">${escapeHtml(entry.guestName)}</h2>
            ${badge}
          </div>
          <p class="text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-bark break-words">${escapeHtml(entry.id)} · ${escapeHtml(formatDisplayDate(entry.visitDate, lang))} · ${escapeHtml(formatDateTime(entry.submittedAt, lang))} · ${entry.language === 'fr' ? 'FR' : 'EN'}</p>
          <p class="text-xs text-sage">${escapeHtml(a('showcase'))}: ${entry.allowShowcase ? escapeHtml(a('yes')) : escapeHtml(a('no'))}${entry.returnIntent ? ` · ${escapeHtml(a('returnIntent'))}: ${escapeHtml(entry.returnIntent)}` : ''}</p>
        </div>
        <div class="flex items-center gap-2 sm:gap-3">
          <div class="rounded-2xl bg-linen border border-sand px-3 py-2 flex items-center gap-2">
            <span class="text-oak">${getOverallIconSvg(Number(entry.overallRating) || 3, 'w-7 h-7')}</span>
            <span class="text-[11px] uppercase tracking-[0.14em] text-sage font-medium">${escapeHtml(entry.overallLabel)}</span>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="space-y-4 min-w-0">
          <div><p class="text-[10px] uppercase tracking-[0.16em] text-bark mb-2">${escapeHtml(a('rituals'))}</p>${ritualsHtml}</div>
          <div><p class="text-[10px] uppercase tracking-[0.16em] text-bark mb-2">${escapeHtml(a('detailRatings'))}${entry.averageDetailScore ? ` · ${escapeHtml(String(entry.averageDetailScore))}/5` : ''}</p>${servicesHtml}</div>
        </div>
        <div class="min-w-0">
          <p class="text-[10px] uppercase tracking-[0.16em] text-bark mb-2">${escapeHtml(a('note'))}</p>
          ${noteHtml}
        </div>
      </div>

      ${photos.length ? `<div class="pt-3 border-t border-sand/70">
        <p class="text-[10px] uppercase tracking-[0.16em] text-bark mb-3">${escapeHtml(a('souvenirs'))} (${photos.length})</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">${photos.map((ph) => photoFigure(ph, entry)).join('')}</div>
      </div>` : ''}

      <div class="flex flex-wrap items-center gap-2 pt-1">
        <button type="button" class="btn-outline" data-open-detail="${escapeHtml(entry.id)}">${escapeHtml(a('openDetails'))}</button>
        <button type="button" class="btn-outline ml-auto ${deleting ? 'btn-danger' : ''}" data-delete="${escapeHtml(entry.id)}">${deleting ? escapeHtml(a('yes') + ' · ' + a('delete')) : escapeHtml(a('delete'))}</button>
      </div>
    </article>`;
}

function renderGuests(entries) {
  const q = $('guestSearch').value.trim().toLowerCase();
  const groups = new Map();
  for (const e of entries) {
    const name = (e.guestName || 'Anonymous Guest').trim();
    const key = name.toLowerCase();
    const g = groups.get(key) || { name, entries: [] };
    g.entries.push(e);
    groups.set(key, g);
  }
  const list = [...groups.values()]
    .filter((g) => !q || g.name.toLowerCase().includes(q) || g.entries.some((e) => (e.note || '').toLowerCase().includes(q)))
    .sort((x, y) => y.entries.length - x.entries.length || x.name.localeCompare(y.name));

  dom.guests.innerHTML = list.length ? list.map((g) => {
    const ratings = g.entries.map((e) => Number(e.overallRating)).filter((n) => n >= 1 && n <= 5);
    const avg = ratings.length ? (ratings.reduce((s, n) => s + n, 0) / ratings.length).toFixed(1) : '—';
    const latest = g.entries[0];
    const photoCount = g.entries.reduce((s, e) => s + normalizePhotos(e).length, 0);
    return `<article class="panel-card space-y-3">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="font-serif text-2xl text-espresso truncate">${escapeHtml(g.name)}</h3>
          <p class="text-[11px] text-bark">${g.entries.length} ${escapeHtml(a('visits'))} · ${photoCount} ${escapeHtml(a('statsPhotos').toLowerCase())}</p>
        </div>
        <div class="text-right shrink-0">
          <span class="text-oak">${getOverallIconSvg(Number(latest.overallRating) || 3, 'w-6 h-6')}</span>
          <p class="text-[11px] text-sage font-medium">${avg} / 5</p>
        </div>
      </div>
      ${latest.note ? `<p class="text-xs text-oak/90 italic line-clamp-2 break-words">“${escapeHtml(latest.note)}”</p>` : ''}
      <div class="flex items-center justify-between gap-2 pt-2 border-t border-sand/70">
        <span class="text-[10px] uppercase tracking-wider text-bark">${escapeHtml(a('lastVisit'))}: ${escapeHtml(formatDisplayDate(latest.visitDate, lang))}</span>
        <button type="button" class="text-xs text-oak underline underline-offset-2 min-h-[36px]" data-guest-filter="${escapeHtml(g.name)}">${escapeHtml(a('viewEntries'))}</button>
      </div>
    </article>`;
  }).join('') : `<div class="panel-card text-xs text-bark italic">${escapeHtml(a('noGuests'))}</div>`;
}

function renderMedia(entries) {
  const q = $('mediaSearch').value.trim().toLowerCase();
  const list = [];
  for (const e of entries) {
    for (const ph of normalizePhotos(e)) {
      const hay = [ph.caption, ph.meta, e.guestName, e.id].join(' ').toLowerCase();
      if (!q || hay.includes(q)) list.push({ photo: ph, entry: e });
    }
  }
  state.mediaList = list;
  dom.media.innerHTML = list.length ? list.map((item, index) => {
    const src = photoSrc(item.photo);
    const fallback = item.photo.fallbackUrl || placeholderImage();
    return `<figure class="panel-card !p-2.5 space-y-2 min-w-0">
      <button type="button" class="photo-trigger relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-stone group" data-media-index="${index}" aria-label="${escapeHtml(a('openPhoto'))}">
        <img src="${escapeHtml(src)}" data-fallback="${escapeHtml(fallback)}" alt="${escapeHtml(item.photo.caption || a('photoAlt'))}" loading="lazy"
          class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
      </button>
      <figcaption class="px-1 pb-0.5 min-w-0">
        <p class="font-serif italic text-base text-espresso truncate">${escapeHtml(item.photo.caption || 'OAK Serinity')}</p>
        <p class="text-[10px] text-bark truncate">${escapeHtml(item.entry.guestName)} · ${escapeHtml(formatDisplayDate(item.entry.visitDate, lang))}</p>
        ${item.photo.bytes ? `<p class="text-[10px] text-bark/70">${escapeHtml(formatBytes(item.photo.bytes))}</p>` : ''}
      </figcaption>
    </figure>`;
  }).join('') : `<div class="panel-card col-span-full text-xs text-bark italic">${escapeHtml(a('noMedia'))}</div>`;
}

function updateNavCounts(entries) {
  $('navCountOverview').textContent = String(entries.length);
  $('navCountReflections').textContent = String(entries.length);
  $('navCountGuests').textContent = String(new Set(entries.map((e) => (e.guestName || '').trim().toLowerCase())).size);
  $('navCountSouvenirs').textContent = String(entries.reduce((sum, e) => sum + normalizePhotos(e).length, 0));
}

function render() {
  const entries = allEntries();
  renderCharts(entries);
  const visible = filteredEntries(entries);
  $('resultCount').textContent = `${visible.length} ${a('results')}`;

  dom.entries.innerHTML = visible.length
    ? visible.map(renderEntryCard).join('')
    : `<div class="panel-card text-center text-sm text-bark py-14">${escapeHtml(a('empty'))}</div>`;

  renderGuests(entries);
  renderMedia(entries);
  updateNavCounts(entries);
  document.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.classList.toggle('active', state.chips.has(chip.dataset.filter));
  });
}

function setView(view) {
  state.view = view;
  document.querySelectorAll('.admin-view').forEach((el) => {
    el.classList.toggle('hidden', el.id !== `view-${view}`);
  });
  document.querySelectorAll('[data-view]').forEach((el) => {
    el.classList.toggle('active', el.dataset.view === view);
  });
  if (window.scrollY > 180) window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- Detail drawer & lightbox ---------- */

function openDetail(id) {
  const entry = allEntries().find((e) => e.id === id);
  if (!entry) return;
  state.selectedEntryId = id;
  const photos = normalizePhotos(entry);
  const services = Array.isArray(entry.serviceRatings) ? entry.serviceRatings : [];

  dom.detailBody.innerHTML = `
    <div class="flex items-center justify-between gap-3 mb-6">
      <p class="text-[11px] uppercase tracking-[0.2em] text-bark">${escapeHtml(a('openDetails'))}</p>
      <button type="button" class="btn-outline !min-h-[38px]" data-close-detail>${escapeHtml(a('close'))} ✕</button>
    </div>
    <div class="space-y-6">
      <div class="border-b border-sand pb-5 flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="font-serif text-4xl text-espresso break-words">${escapeHtml(entry.guestName)}</h2>
          <p class="text-[11px] uppercase tracking-[0.14em] text-bark mt-1 break-words">${escapeHtml(entry.id)} · ${escapeHtml(formatDisplayDate(entry.visitDate, lang))} · ${escapeHtml(formatDateTime(entry.submittedAt, lang))}</p>
          <p class="text-xs text-sage mt-1">${escapeHtml(a('showcase'))}: ${entry.allowShowcase ? escapeHtml(a('yes')) : escapeHtml(a('no'))}${entry.returnIntent ? ` · ${escapeHtml(a('returnIntent'))}: ${escapeHtml(entry.returnIntent)}` : ''}</p>
        </div>
        <div class="rounded-2xl bg-paper border border-sand px-4 py-2 flex items-center gap-2">
          <span>${getOverallIconSvg(Number(entry.overallRating) || 3, 'w-8 h-8')}</span>
          <span class="text-[11px] uppercase tracking-[0.14em] text-sage font-medium">${escapeHtml(entry.overallLabel)}</span>
        </div>
      </div>

      <div>
        <p class="text-[11px] uppercase tracking-[0.16em] text-bark mb-2">${escapeHtml(a('rituals'))}</p>
        ${(entry.rituals || []).length ? `<div class="flex flex-wrap gap-1.5">${entry.rituals.map((r) => `<span class="rounded-full bg-paper border border-sand px-3 py-1 text-xs text-oak">${escapeHtml(r)}</span>`).join('')}</div>` : `<p class="text-xs text-bark italic">${escapeHtml(a('noRituals'))}</p>`}
      </div>

      <div>
        <p class="text-[11px] uppercase tracking-[0.16em] text-bark mb-2">${escapeHtml(a('detailRatings'))}${entry.averageDetailScore ? ` · ${escapeHtml(String(entry.averageDetailScore))}/5` : ''}</p>
        ${services.length ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">${services.map((s) => `<div class="flex items-center justify-between gap-2 text-xs"><span class="text-bark truncate">${escapeHtml(s.title)}</span>${renderLeafRowHtml(Number(s.score) || 0, 'w-4 h-4')}</div>`).join('')}</div>` : `<p class="text-xs text-bark italic">${escapeHtml(a('noRatings'))}</p>`}
      </div>

      <div>
        <p class="text-[11px] uppercase tracking-[0.16em] text-bark mb-2">${escapeHtml(a('note'))}</p>
        ${(entry.note || '').trim() ? `<blockquote class="border-l-2 border-sage pl-4 py-1 font-serif italic text-2xl text-espresso leading-relaxed break-words">“${escapeHtml(entry.note)}”</blockquote>` : `<p class="text-xs text-bark italic">${escapeHtml(a('noNote'))}</p>`}
      </div>

      <div>
        <p class="text-[11px] uppercase tracking-[0.16em] text-bark mb-3">${escapeHtml(a('souvenirs'))} (${photos.length})</p>
        ${photos.length ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${photos.map((ph, i) => photoFigure(ph, entry, '!shadow-none')).join('')}</div>` : `<p class="text-xs text-bark italic">${escapeHtml(a('noPhotos'))}</p>`}
      </div>

      <div class="flex flex-wrap items-center gap-2 pt-3 border-t border-sand">
        <button type="button" class="btn-outline" data-download-entry="${escapeHtml(entry.id)}">${escapeHtml(a('exportJson'))}</button>
        <button type="button" class="btn-outline ml-auto ${state.pendingDelete === entry.id ? 'btn-danger' : ''}" data-delete="${escapeHtml(entry.id)}">${state.pendingDelete === entry.id ? escapeHtml(a('yes') + ' · ' + a('delete')) : escapeHtml(a('delete'))}</button>
      </div>
    </div>`;
  dom.detailModal.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
}

function closeDetail() {
  dom.detailModal.classList.add('hidden');
  state.selectedEntryId = null;
  if (dom.lightbox.classList.contains('hidden')) document.body.classList.remove('overflow-hidden');
}

function openLightbox(photos, index, entry) {
  if (!photos.length) return;
  state.lightboxPhotos = photos;
  state.lightboxIndex = ((index % photos.length) + photos.length) % photos.length;
  state.lightboxEntry = entry || null;
  updateLightbox();
  dom.lightbox.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
}

function updateLightbox() {
  const ph = state.lightboxPhotos[state.lightboxIndex];
  if (!ph) return;
  dom.lightboxImg.src = photoSrc(ph);
  dom.lightboxImg.dataset.fallback = ph.fallbackUrl || placeholderImage();
  dom.lightboxCaption.textContent = [ph.caption || 'OAK Serinity', state.lightboxEntry?.guestName, ph.bytes ? formatBytes(ph.bytes) : ''].filter(Boolean).join(' · ');
  dom.lightboxCounter.textContent = a('photoOf')
    .replace('{n}', String(state.lightboxIndex + 1))
    .replace('{total}', String(state.lightboxPhotos.length));
  dom.lightboxDownload.href = photoSrc(ph);
  dom.lightboxDownload.download = `${ph.caption || 'oak-souvenir'}.jpg`;
}

function closeLightbox() {
  dom.lightbox.classList.add('hidden');
  if (dom.detailModal.classList.contains('hidden')) document.body.classList.remove('overflow-hidden');
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportJson(onlyEntry = null) {
  const data = onlyEntry
    ? allEntries().find((e) => e.id === onlyEntry)
    : filteredEntries(allEntries());
  downloadFile(onlyEntry ? `oak-reflection-${onlyEntry}.json` : 'oak-serinity-guestbook.json',
    JSON.stringify(data, null, 2), 'application/json');
  showToast(a('exportJson'));
}

function exportCsv() {
  const entries = filteredEntries(allEntries());
  const cols = [
    'reference', 'submittedAt', 'guestName', 'visitDate', 'language', 'overallRating',
    'overallLabel', 'returnIntent', 'rituals', 'serviceRatings', 'averageDetailScore',
    'note', 'allowShowcase', 'allowPhotoShowcase', 'photos', 'source',
  ];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [cols.join(',')];
  for (const e of entries) {
    const photos = normalizePhotos(e).map((p) => `${p.caption || ''} (${p.url || p.dataUrl || ''})`).join(' | ');
    rows.push(cols.map((c) => cell(
      c === 'rituals' ? (e.rituals || []).join(' | ') :
      c === 'serviceRatings' ? (e.serviceRatings || []).map((s) => `${s.title}:${s.score}`).join(' | ') :
      c === 'photos' ? photos : e[c]
    )).join(','));
  }
  downloadFile('oak-serinity-guestbook.csv', '\uFEFF' + rows.join('\r\n'), 'text/csv;charset=utf-8');
  showToast(a('exportCsv'));
}

async function handleDelete(id) {
  const entry = allEntries().find((e) => e.id === id);
  if (!entry) return;
  if (state.pendingDelete !== id) {
    state.pendingDelete = id;
    render();
    if (state.selectedEntryId === id) openDetail(id);
    return;
  }

  state.pendingDelete = null;
  try {
    if (entry.source === 'cloud') {
      await deleteFeedback(entry);
      state.dataVersion += 1;
      state.cloud = state.cloud.filter((e) => e.id !== id);
    }
    const local = loadLocalEntries().filter((e) => e.id !== id);
    try { localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(local)); } catch { /* quota */ }
    state.local = local;
    showToast(a('deleted'));
    if (state.selectedEntryId === id) closeDetail();
    render();
  } catch (err) {
    console.error(err);
    showToast(a('deleteFailed'));
    render();
  }
}

async function loadCloud() {
  if (state.loadingCloud) return;
  state.loadingCloud = true;
  const version = state.dataVersion;
  try {
    if (!isConfigured()) throw new Error('Connection not configured');
    await checkConnection();
    const rows = await fetchAllFeedback();
    if (version !== state.dataVersion) return;
    state.cloud = rows;
    state.online = true;
  } catch (err) {
    console.warn('Connection unavailable:', err);
    if (version === state.dataVersion) state.online = false;
  } finally {
    state.loadingCloud = false;
  }
  state.local = loadLocalEntries();
  setBadge(state.online);
  render();

  if (state.online && !state.unsubscribe) {
    try {
      state.unsubscribe = await subscribeToFeedback(() => loadCloud());
    } catch (err) {
      console.warn('Live updates unavailable:', err);
    }
  }
}

/* ---------- Auth gating ---------- */

function showDashboard(session) {
  dom.authPanel.classList.add('hidden');
  dom.adminPanel.classList.remove('hidden');
  dom.signOutBtn.classList.remove('hidden');
  dom.signOutBtn.classList.add('inline-flex');
  dom.adminUser.classList.remove('hidden');
  dom.adminUser.textContent = session?.user?.email || '';
  dom.badge.classList.remove('hidden');
  loadCloud();
}

function showSignIn(message = '') {
  if (state.unsubscribe) {
    state.unsubscribe();
    state.unsubscribe = null;
  }
  state.cloud = [];
  state.online = false;
  state.dataVersion += 1;
  dom.adminPanel.classList.add('hidden');
  dom.authPanel.classList.remove('hidden');
  dom.signOutBtn.classList.add('hidden');
  dom.signOutBtn.classList.remove('inline-flex');
  dom.adminUser.classList.add('hidden');
  dom.signInError.classList.toggle('hidden', !message);
  dom.signInError.textContent = message;
  dom.badge.classList.add('hidden');
}

function bindEvents() {
  dom.signInForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    dom.signInError.classList.add('hidden');
    dom.signInBtn.disabled = true;
    dom.signInBtn.textContent = a('signingIn');
    try {
      const session = await signIn(dom.signInEmail.value, dom.signInPassword.value);
      dom.signInPassword.value = '';
      showDashboard(session);
    } catch (err) {
      dom.signInError.textContent = a('signInFailed');
      dom.signInError.classList.remove('hidden');
      console.warn('Sign-in failed:', err);
    } finally {
      dom.signInBtn.disabled = false;
      dom.signInBtn.textContent = a('signInBtn');
    }
  });

  dom.togglePasswordBtn.addEventListener('click', () => {
    dom.signInPassword.type = dom.signInPassword.type === 'password' ? 'text' : 'password';
    dom.togglePasswordBtn.textContent = dom.signInPassword.type === 'password' ? a('show') : a('hide');
  });

  dom.signOutBtn.addEventListener('click', async () => {
    try { await signOut(); } catch (err) { console.warn('Sign-out failed:', err); }
    showSignIn();
  });

  dom.langToggleBtn.addEventListener('click', () => {
    lang = lang === 'en' ? 'fr' : 'en';
    document.documentElement.lang = lang;
    applyStaticText();
    render();
    if (state.lightboxIndex >= 0) updateLightbox();
  });

  document.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-view]');
    if (viewBtn) { setView(viewBtn.dataset.view); return; }

    const goto = e.target.closest('[data-goto]');
    if (goto) { setView(goto.dataset.goto); return; }

    const guestFilter = e.target.closest('[data-guest-filter]');
    if (guestFilter) {
      state.search = guestFilter.dataset.guestFilter;
      $('searchInput').value = state.search;
      setView('reflections');
      render();
      return;
    }

    const chip = e.target.closest('[data-filter]');
    if (chip) {
      const key = chip.dataset.filter;
      if (state.chips.has(key)) state.chips.delete(key);
      else state.chips.add(key);
      render();
      return;
    }

    const openDetail = e.target.closest('[data-open-detail]');
    if (openDetail) { openDetailById(openDetail.dataset.openDetail); return; }

    const del = e.target.closest('[data-delete]');
    if (del) { handleDelete(del.dataset.delete); return; }

    const dlEntry = e.target.closest('[data-download-entry]');
    if (dlEntry) { exportJson(dlEntry.dataset.downloadEntry); return; }

    const photoTrigger = e.target.closest('.photo-trigger');
    if (photoTrigger) {
      const entryId = photoTrigger.dataset.entryId;
      const entry = allEntries().find((x) => x.id === entryId);
      if (entry) {
        const photos = normalizePhotos(entry);
        const siblings = [...(photoTrigger.parentElement?.parentElement?.querySelectorAll('.photo-trigger') || [])];
        const idx = siblings.indexOf(photoTrigger);
        openLightbox(photos, idx >= 0 ? idx : 0, entry);
      } else if (photoTrigger.dataset.mediaIndex !== undefined) {
        const item = state.mediaList[Number(photoTrigger.dataset.mediaIndex)];
        if (item) openLightbox(state.mediaList.map((m) => m.photo), Number(photoTrigger.dataset.mediaIndex), item.entry);
      }
      return;
    }

    if (e.target.closest('[data-close-detail]') || e.target === dom.detailModal) { closeDetail(); return; }
    if (e.target === dom.lightbox || e.target.closest('#lightboxClose')) { closeLightbox(); return; }
    if (e.target.closest('#lightboxPrev')) { state.lightboxIndex -= 1; updateLightbox(); return; }
    if (e.target.closest('#lightboxNext')) { state.lightboxIndex += 1; updateLightbox(); }
  });

  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img.tagName === 'IMG' && img.dataset.fallback && img.src !== img.dataset.fallback) {
      const fb = img.dataset.fallback;
      delete img.dataset.fallback;
      img.src = fb;
    }
  }, true);

  document.addEventListener('keydown', (e) => {
    if (!dom.lightbox.classList.contains('hidden')) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') { state.lightboxIndex -= 1; updateLightbox(); }
      else if (e.key === 'ArrowRight') { state.lightboxIndex += 1; updateLightbox(); }
      return;
    }
    if (e.key === 'Escape' && !dom.detailModal.classList.contains('hidden')) closeDetail();
  });

  $('refreshBtn').addEventListener('click', () => { loadCloud(); showToast(a('refresh')); });
  $('sidebarRefreshBtn').addEventListener('click', () => { loadCloud(); showToast(a('refresh')); });
  $('exportJsonBtn').addEventListener('click', () => exportJson());
  $('sidebarExportBtn').addEventListener('click', () => exportJson());
  $('exportCsvBtn').addEventListener('click', exportCsv);
  $('clearFiltersBtn').addEventListener('click', () => {
    state.search = ''; state.rating = 'all'; state.sort = 'newest'; state.langFilter = 'all';
    state.dateFrom = ''; state.dateTo = ''; state.chips.clear();
    $('searchInput').value = ''; $('ratingFilter').value = 'all'; $('sortSelect').value = 'newest';
    $('langFilter').value = 'all'; $('dateFrom').value = ''; $('dateTo').value = '';
    render();
  });

  const bindInput = (id, key) => $(id).addEventListener('input', (e) => {
    state[key] = e.target.value;
    render();
  });
  bindInput('searchInput', 'search');
  bindInput('guestSearch', 'guestSearch');
  bindInput('mediaSearch', 'mediaSearch');
  bindInput('dateFrom', 'dateFrom');
  bindInput('dateTo', 'dateTo');
  $('ratingFilter').addEventListener('change', (e) => { state.rating = e.target.value; render(); });
  $('sortSelect').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
  $('langFilter').addEventListener('change', (e) => { state.langFilter = e.target.value; render(); });
}

function openDetailById(id) { openDetail(id); }

applyStaticText();
bindEvents();
setView('overview');

(async () => {
  try {
    const session = await getSession();
    if (session) showDashboard(session);
    else showSignIn();
  } catch (err) {
    console.warn('Session check failed:', err);
    showSignIn();
  }
})();
