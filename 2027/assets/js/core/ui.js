import { COMPETITION_TIMEZONE, SITE_URL } from '../config.js';
import { getLocale, t } from './i18n.js';

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function attr(value) { return esc(value); }

export function html(strings, ...values) {
  return strings.reduce((out, str, i) => out + str + (i < values.length ? String(values[i]) : ''), '');
}

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  rules: '<path d="M4 3h12l4 4v14H4z"/><path d="M16 3v4h4"/><path d="M8 12h8M8 16h6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M17 5a3 3 0 0 1 0 6"/><path d="M17 14c2.2 0 4 1.8 4 4"/>',
  sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0z"/><path d="M8 6H5a2 2 0 0 0 0 4h3M16 6h3a2 2 0 0 1 0 4h-3"/><path d="M12 14v4M8 21h8M10 18h4"/>',
  shield: '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 17v4h16v-4"/>',
  upload: '<path d="M12 21V9m0 0 4 4m-4-4-4 4"/><path d="M4 7V3h16v4"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H3V3h12v2"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M20 14v6H4V4h6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone: '<path d="M6 3h4l1 4-2 1a12 12 0 0 0 5 5l1-2 4 1v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M5 5 19 19M19 5 5 19"/>',
  play: '<path d="m7 4 13 8-13 8z"/>',
  fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  homeIcon: '<path d="M3 11 12 3l9 8v10H3z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 19a2 2 0 0 0 4 0"/>',
  arrow: '<path d="M5 12h14m0 0-6-6m6 6-6 6"/>',
  file: '<path d="M6 2h8l5 5v15H6z"/><path d="M14 2v5h5"/>',
  lightbulb: '<path d="M9 18h6M10 21h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  wrench: '<path d="M14 6a4 4 0 0 0 5 5l-8 8a2.8 2.8 0 0 1-4-4z"/>',
  test: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/>',
  heart: '<path d="M12 20s-8-4.7-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.3-8 10-8 10z"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  logout: '<path d="M9 21H4V3h5"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  dashboard: '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>',
};

export function icon(name, size = 18) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.shield}</svg>`;
}

export function statusBadge(code, label, dark = false) {
  const map = {
    REGISTRATION_OPEN: 'badge-emerald', ELIGIBLE: 'badge-emerald', FINAL_ELIGIBILITY_CONFIRMED: 'badge-emerald',
    VERIFIED: 'badge-emerald', SELECTED_WINNER: 'badge-emerald', RESULTS_PUBLISHED: 'badge-emerald',
    DRAW_COMPLETED: 'badge-emerald', APPROVED: 'badge-emerald',
    NOT_ELIGIBLE: 'badge-rose', FAILED: 'badge-rose', REJECTED: 'badge-rose',
    APPEAL_SUBMITTED: 'badge-amber', UNDER_REVIEW: 'badge-amber', PENDING: 'badge-amber',
    NEEDS_INFO: 'badge-amber', ADDITIONAL_INFO_REQUIRED: 'badge-amber',
    LIST_LOCKED: 'badge-teal', DRAW_COMMITTED: 'badge-teal', PRELIMINARY_LIST_PUBLISHED: 'badge-teal',
    FINAL_LIST_PUBLISHED: 'badge-teal', SUBMITTED: 'badge-teal',
  };
  const cls = dark ? 'badge-dark-teal' : (map[code] || 'badge');
  return `<span class="badge ${cls}"><span>${esc(label || code || '')}</span></span>`;
}

export function toast(message, type = 'info') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = String(message);
  root.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

export function formatNumber(value) {
  const n = Number(value || 0);
  return new Intl.NumberFormat(getLocale() === 'ar' ? 'ar-DZ' : 'en-US').format(n);
}

export function formatDate(iso, opts = { dateStyle: 'medium', timeStyle: 'short' }) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat(getLocale() === 'ar' ? 'ar-DZ' : 'en-GB', {
      ...opts, timeZone: COMPETITION_TIMEZONE,
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function startCountdown(targetIso, onTick) {
  if (!targetIso) return () => {};
  const tick = () => {
    const diff = new Date(targetIso).getTime() - Date.now();
    if (diff <= 0) {
      onTick({ days: 0, hours: 0, minutes: 0, seconds: 0, done: true });
      return true;
    }
    onTick({
      days: Math.floor(diff / 86_400_000),
      hours: Math.floor((diff % 86_400_000) / 3_600_000),
      minutes: Math.floor((diff % 3_600_000) / 60_000),
      seconds: Math.floor((diff % 60_000) / 1000),
      done: false,
    });
    return false;
  };
  if (tick()) return () => {};
  const id = setInterval(() => { if (tick()) clearInterval(id); }, 1000);
  return () => clearInterval(id);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t('common.copied'), 'success');
    return true;
  } catch {
    toast(String(text));
    return false;
  }
}

export function downloadFile(filename, content, mime = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function publicUrl(path = '') {
  return `${SITE_URL}#${path.startsWith('/') ? path : `/${path}`}`;
}

export function fileSize(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
