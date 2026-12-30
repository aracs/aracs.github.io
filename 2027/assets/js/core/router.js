import { getDir, getLocale, onLocaleChange, setLocale, t } from './i18n.js';
import { getUser, onAuthChange } from './supabase.js';
import { getProfile } from './state.js';
import { ASSETS, OFFICIAL_CONTACT } from '../config.js';
import { esc, icon } from './ui.js';

const routes = new Map();
let currentCleanup = null;
let shellMounted = false;
let profile = null;

export function route(path, page) { routes.set(path, page); }

export function parseRoute() {
  const raw = (location.hash || '#/').replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  return { path: path.replace(/\/+$/, '') || '/', params: new URLSearchParams(queryPart), full: raw };
}

export function navigate(path, { replace = false } = {}) {
  const target = `#${path.startsWith('/') ? path : `/${path}`}`;
  if (location.hash === target) { renderCurrent(); return; }
  if (replace) location.replace(target);
  else location.hash = target;
}

export function renderShell() {
  const navRoot = document.getElementById('navbar-root');
  const footerRoot = document.getElementById('footer-root');
  const dir = getDir();
  const locale = getLocale();
  const path = parseRoute().path;

  const navItems = [
    { href: '/', label: t('navigation.home') },
    { href: '/rules', label: t('navigation.rules') },
    { href: '/timeline', label: t('navigation.timeline') },
    { href: '/eligible', label: t('navigation.eligibleParticipants') },
    { href: '/live-draw', label: t('navigation.liveDraw') },
    { href: '/results', label: t('navigation.results') },
    { href: '/verify', label: t('navigation.verify') },
    { href: '/faq', label: t('navigation.faq') },
  ];

  const langSwitch = `<div class="lang-switch" role="group" aria-label="${esc(t('common.switchLanguage'))}">
    <button type="button" data-lang="ar" class="${locale === 'ar' ? 'active' : ''}">العربية</button>
    <button type="button" data-lang="en" class="${locale === 'en' ? 'active' : ''}">English</button>
  </div>`;

  const authLinks = profile
    ? `<a class="btn btn-primary btn-sm" href="#/dashboard">${icon('dashboard', 14)} ${esc(t('navigation.dashboard'))}</a>
       <button type="button" class="btn btn-outline btn-sm" data-action="logout" title="${esc(t('navigation.logout'))}">${icon('logout', 14)}</button>`
    : `<a class="btn btn-outline btn-sm" href="#/login">${esc(t('navigation.login'))}</a>
       <a class="btn btn-primary btn-sm" href="#/register">${esc(t('navigation.register'))}</a>`;

  navRoot.innerHTML = `<header class="site-header">
    <div class="container nav-inner">
      <a class="brand-link" href="#/">
        <img class="brand-logo" src="${ASSETS.logo}" alt="${esc(OFFICIAL_CONTACT.appName)}">
        <span class="brand-text"><span class="brand-title">${esc(t('common.appName'))}</span><span class="brand-sub">${esc(OFFICIAL_CONTACT.campaignName)}</span></span>
      </a>
      <nav class="nav-links" aria-label="Primary">
        ${navItems.map((item) => {
          const active = item.href === '/' ? path === '/' : path.startsWith(item.href);
          return `<a class="nav-link ${active ? 'active' : ''}" href="#${item.href}">${esc(item.label)}</a>`;
        }).join('')}
      </nav>
      <div class="nav-actions">${langSwitch}${authLinks}</div>
      <div class="nav-mobile-tools">${langSwitch}<button type="button" class="menu-toggle" data-action="toggle-menu" aria-label="Menu">${icon('menu', 20)}</button></div>
    </div>
    <div class="mobile-drawer" id="mobile-drawer" hidden>
      ${navItems.map((item) => `<a class="nav-link ${path === item.href ? 'active' : ''}" href="#${item.href}">${esc(item.label)}</a>`).join('')}
      <hr>
      <div class="stack">${authLinks.replace(/btn-sm/g, '')}</div>
    </div>
  </header>`;

  footerRoot.innerHTML = `<footer class="site-footer" dir="${dir}" aria-label="Global footer">
    <div class="footer-row">
      <span class="tech-id">© 2026 ${esc(OFFICIAL_CONTACT.appName)}</span>
      <span class="sep">|</span>
      <a href="${esc(OFFICIAL_CONTACT.websiteUrl)}" target="_blank" rel="noopener noreferrer">${esc(OFFICIAL_CONTACT.companyName)}</a>
      <span class="sep">|</span>
      <a href="${esc(OFFICIAL_CONTACT.partnerUrl)}" target="_blank" rel="noopener noreferrer">${esc(OFFICIAL_CONTACT.partnerName)}</a>
      <span>- ${esc(t('common.allRightsReserved'))}</span>
    </div>
    <div class="footer-row contact" dir="ltr">
      <a href="${esc(OFFICIAL_CONTACT.instagramUrl)}" target="_blank" rel="noopener noreferrer">${esc(OFFICIAL_CONTACT.instagramHandle)}</a>
      <span class="sep">|</span>
      <a href="${esc(OFFICIAL_CONTACT.whatsappUrl)}" target="_blank" rel="noopener noreferrer">${esc(OFFICIAL_CONTACT.phoneDisplay)}</a>
      <span class="sep">|</span>
      <a href="${esc(OFFICIAL_CONTACT.websiteUrl)}" target="_blank" rel="noopener noreferrer">${esc(OFFICIAL_CONTACT.websiteDisplay)}</a>
      <span class="sep">|</span>
      <a href="${esc(OFFICIAL_CONTACT.mailtoUrl)}">${esc(OFFICIAL_CONTACT.email)}</a>
    </div>
  </footer>`;

  if (!shellMounted) {
    document.addEventListener('click', (e) => {
      const langBtn = e.target.closest('[data-lang]');
      if (langBtn) { setLocale(langBtn.dataset.lang); return; }
      if (e.target.closest('[data-action="toggle-menu"]')) {
        const drawer = document.getElementById('mobile-drawer');
        if (drawer) drawer.hidden = !drawer.hidden;
        return;
      }
      if (e.target.closest('[data-action="logout"]')) {
        import('./supabase.js').then(async ({ auth }) => {
          await auth.signOut();
          profile = null;
          renderShell();
          navigate('/');
        });
        return;
      }
      const link = e.target.closest('a[href^="#/"]');
      if (link) {
        const drawer = document.getElementById('mobile-drawer');
        if (drawer) drawer.hidden = true;
      }
    });
    shellMounted = true;
  }
}

export async function refreshShellProfile() {
  profile = await getProfile(true);
  renderShell();
  return profile;
}

export async function renderCurrent() {
  const view = document.getElementById('view');
  const { path, params } = parseRoute();
  if (currentCleanup) { try { currentCleanup(); } catch { /* ignore */ } currentCleanup = null; }
  const page = routes.get(path) || routes.get('/404');
  view.innerHTML = `<div class="container section text-center muted">${esc(t('common.loading'))}</div>`;
  renderShell();
  try {
    const ctx = { path, params, navigate, profile };
    const markup = await page.render(ctx);
    view.innerHTML = markup;
    document.title = page.title ? `${page.title(ctx)} | ${OFFICIAL_CONTACT.appName}` : OFFICIAL_CONTACT.metaTitle;
    if (page.mount) {
      const cleanup = await page.mount(view, ctx);
      if (typeof cleanup === 'function') currentCleanup = cleanup;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  } catch (err) {
    view.innerHTML = `<div class="container section"><div class="alert alert-rose">${esc(err?.message || t('errors.INTERNAL_ERROR'))}</div></div>`;
  }
}

export function startRouter() {
  window.addEventListener('hashchange', renderCurrent);
  onLocaleChange(() => { renderShell(); renderCurrent(); });
  onAuthChange(() => { getProfile(true).then((p) => { profile = p; renderShell(); renderCurrent(); }); });
  getProfile().then((p) => { profile = p; renderShell(); if (!location.hash) location.replace('#/'); renderCurrent(); });
}
