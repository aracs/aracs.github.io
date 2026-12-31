import { ASSETS } from '../config.js';

const STORAGE_KEY = 'aracs_locale';
const catalogs = { ar: null, en: null };
let currentLocale = 'ar';
const listeners = new Set();

export function readInitialLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
    const match = document.cookie.match(/(?:^|;\s*)aracs_locale=(ar|en)/);
    if (match) return match[1];
  } catch { /* storage unavailable */ }
  const search = new URLSearchParams(location.hash.split('?')[1] || '').get('lang');
  return search === 'en' ? 'en' : 'ar';
}

export async function initI18n() {
  currentLocale = readInitialLocale();
  await Promise.all([loadCatalog('ar'), loadCatalog('en')]);
  applyDocumentLocale(currentLocale);
  return currentLocale;
}

async function loadCatalog(locale) {
  if (catalogs[locale]) return catalogs[locale];
  const res = await fetch(ASSETS.i18n(locale));
  if (!res.ok) throw new Error(`Unable to load ${locale} translations`);
  catalogs[locale] = await res.json();
  return catalogs[locale];
}

function applyDocumentLocale(locale) {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  const desc = dict()?.common?.metaDescription;
  const meta = document.querySelector('meta[name="description"]');
  if (meta && desc) meta.setAttribute('content', desc);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc && desc) ogDesc.setAttribute('content', desc);
  try {
    localStorage.setItem(STORAGE_KEY, locale);
    document.cookie = `aracs_locale=${locale}; path=/; max-age=${365 * 86400}; SameSite=Lax`;
  } catch { /* storage unavailable */ }
}

export function getLocale() { return currentLocale; }
export function getDir() { return currentLocale === 'ar' ? 'rtl' : 'ltr'; }
export function dict(locale = currentLocale) { return catalogs[locale] || catalogs.ar || {}; }

export function t(key, vars) {
  const parts = String(key).split('.');
  let node = dict();
  for (const part of parts) {
    if (node == null) break;
    node = node[part];
  }
  let out = typeof node === 'string' ? node : (node == null ? key : String(node));
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replaceAll(`{{${k}}}`, String(v)).replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
}

export function setLocale(next) {
  if (next !== 'ar' && next !== 'en') return;
  currentLocale = next;
  applyDocumentLocale(next);
  listeners.forEach((fn) => fn(next));
}

export function onLocaleChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
