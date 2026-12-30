/** OAK Serinity SPA — Shared helpers */

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now - offset).toISOString().split('T')[0];
}

export function formatDisplayDate(isoDate, lang = 'en') {
  if (!isoDate) return '';
  try {
    const [y, m, d] = String(isoDate).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoDate;
  }
}

export function formatDateTime(iso, lang = 'en') {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatBytes(bytes) {
  if (!bytes || !Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function generateReference() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `OAK-${stamp}-${rand}`;
}

export function normalizePhotos(entry) {
  if (Array.isArray(entry?.souvenirPhotos)) return entry.souvenirPhotos;
  if (entry?.souvenirPhoto) return [entry.souvenirPhoto];
  return [];
}

/** Get photo display URL: hosted URL first, then compressed dataUrl, then fallback */
export function photoSrc(photo) {
  return photo?.url || photo?.dataUrl || photo?.fallbackUrl ||
    'https://placehold.co/800x600/EAE4DA/2D2722?text=OAK+Souvenir';
}

export function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className =
      'pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-50 opacity-0 translate-y-2 transition-all duration-300 rounded-full bg-espresso text-paper px-5 py-2.5 text-xs tracking-wide shadow-lg';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('toast-visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('toast-visible'), 2600);
}
