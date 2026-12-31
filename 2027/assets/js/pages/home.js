import { getCompetition, getStatistics } from '../core/state.js';
import { getLocale, t } from '../core/i18n.js';
import { ASSETS, OFFICIAL_CONTACT } from '../config.js';
import { esc, formatNumber, icon, startCountdown, statusBadge } from '../core/ui.js';

let currentData = null;

function targetDate(comp) {
  const s = comp?.settings || {};
  if (comp?.status === 'REGISTRATION_OPEN') return s.registration_close_at;
  if (comp?.status === 'UPCOMING' || comp?.status === 'DRAFT' || !comp) {
    return s.registration_open_at || '2026-12-31T09:00:00+01:00';
  }
  return s.draw_at || '2027-01-03T20:00:00+01:00';
}

function countdownLabel(comp) {
  if (comp?.status === 'REGISTRATION_OPEN') return t('home.countdownToRegistration');
  if (comp?.status === 'UPCOMING' || comp?.status === 'DRAFT' || !comp) return t('home.countdownToLaunch');
  return t('home.countdownToDraw');
}

function socialLinks(comp) {
  const s = comp?.settings || {};
  return [
    { label: 'Instagram', url: s.social_instagram_url || OFFICIAL_CONTACT.instagramUrl },
    { label: 'Aracs Tech', url: OFFICIAL_CONTACT.websiteUrl },
    { label: 'NeoChip Club', url: OFFICIAL_CONTACT.partnerUrl },
    { label: 'Facebook', url: s.social_facebook_url },
    { label: 'LinkedIn', url: s.social_linkedin_url },
    { label: 'TikTok', url: s.social_tiktok_url },
  ].filter((x) => x.url);
}

export async function render() {
  const [comp, stats] = await Promise.all([getCompetition(), getStatistics()]);
  currentData = { comp, stats };
  const status = comp?.status || 'UPCOMING';
  const statusLabel = t(`competition.statuses.${status}`);
  const arrow = getLocale() === 'ar' ? '←' : '→';

  const steps = [1, 2, 3, 4, 5].map((n) => ({
    num: `0${n}`,
    title: t(`home.step${n}Title`),
    body: t(`home.step${n}Body`),
    icon: ['plus', 'heart', 'users', 'send', 'send'][n - 1],
  }));
  const prizeItems = [1, 2, 3, 4, 5, 6].map((n) => ({
    title: t(`prize.item${n}Title`),
    body: t(`prize.item${n}Body`),
    icon: ['lightbulb', 'layers', 'cpu', 'sparkles', 'wrench', 'test'][n - 1],
  }));
  const flowSteps = [1, 2, 3, 4, 5, 6].map((n) => ({
    label: t(`home.flow${n}`),
    icon: ['send', 'check', 'users', 'lock', 'shield', 'sparkles'][n - 1],
  }));

  return `
  <section class="hero aracs-grid-bg">
    <div class="container hero-inner">
      <div class="stack" style="gap:1.4rem">
        <div class="hero-eyebrow">
          ${statusBadge(status, statusLabel, true)}
          <span class="text-sm text-teal fw-bold">${esc(t('home.heroBadge'))}</span>
        </div>
        <h1 class="hero-title">${esc(t('home.heroHeadline'))}</h1>
        <p class="hero-message">${esc(t('home.heroMessage'))}</p>
        <p class="hero-subtitle">${esc(t('home.heroSubtitle'))}</p>
        <div class="hero-cta">
          <a class="btn btn-teal btn-lg" href="#/apply">${esc(t('home.primaryCta'))} <span>${arrow}</span></a>
          <a class="btn btn-ghost-light btn-lg" href="#/rules">${esc(t('home.secondaryCta'))}</a>
        </div>
      </div>
      <div class="countdown-card">
        <div class="countdown-head">
          <img src="${ASSETS.logo}" alt="${esc(OFFICIAL_CONTACT.companyName)}" style="height:64px;width:auto;background:#fff;border-radius:.75rem;padding:.4rem">
          <div style="text-align:end">
            <div class="text-xs" style="color:#cbd5e1">${esc(t('common.companyName'))}</div>
            <div class="fw-bold">${esc(t('common.appName'))}</div>
            <div class="text-xs text-teal">${esc(t('common.companySlogan'))}</div>
          </div>
        </div>
        <div class="stack" style="gap:.7rem">
          <div class="text-xs fw-bold text-center" style="color:#cbd5e1" id="countdown-label">${esc(countdownLabel(comp))}</div>
          <div class="countdown-grid" id="countdown-grid">
            ${[['days', t('home.countdownDays')], ['hours', t('home.countdownHours')], ['minutes', t('home.countdownMinutes')], ['seconds', t('home.countdownSeconds')]]
              .map(([k, label]) => `<div class="countdown-cell"><div class="countdown-value" data-cd="${k}">00</div><div class="countdown-label">${esc(label)}</div></div>`)
              .join('')}
          </div>
          <p class="text-xs text-center" style="color:#94a3b8">${esc(t('common.timezone'))}</p>
        </div>
      </div>
    </div>
  </section>

  <section class="stats-strip">
    <div class="container stats-grid">
      ${[
        [t('home.statsRegistered'), formatNumber(stats.totalRegistered)],
        [t('home.statsEligible'), formatNumber(stats.totalEligible)],
        [t('home.statsWilayas'), formatNumber(stats.wilayasRepresented)],
        [t('home.statsStatus'), statusLabel],
      ].map(([label, value]) => `<div class="stat-item"><div class="stat-value">${esc(value)}</div><div class="stat-label">${esc(label)}</div></div>`).join('')}
    </div>
  </section>

  <section class="section">
    <div class="container stack" style="gap:2.5rem">
      <div style="max-width:48rem">
        <h2 class="section-title">${esc(t('home.aboutTitle'))}</h2>
        <p class="muted">${esc(t('home.aboutLead'))}</p>
      </div>
      <div class="grid grid-3">
        ${[1, 2, 3].map((n) => `
          <div class="card stack">
            <div class="icon-box">${icon(['lightbulb', 'users', 'shield'][n - 1], 20)}</div>
            <h3 class="fw-bold text-navy">${esc(t(`home.aboutPoint${n}Title`))}</h3>
            <p class="text-sm muted">${esc(t(`home.aboutPoint${n}Body`))}</p>
          </div>`).join('')}
      </div>
    </div>
  </section>

  <section class="section aracs-grid-bg-light" style="background-color:var(--aracs-surface);border-block:1px solid var(--aracs-border)">
    <div class="container stack" style="gap:2.5rem">
      <div style="max-width:40rem">
        <h2 class="section-title">${esc(t('home.stepsTitle'))}</h2>
        <p class="muted">${esc(t('home.stepsSubtitle'))}</p>
      </div>
      <div class="grid grid-5">
        ${steps.map((s) => `
          <div class="card stack" style="gap:.8rem">
            <div class="row-between"><span class="step-num tech-id">${s.num}</span><span style="color:var(--aracs-teal)">${icon(s.icon, 20)}</span></div>
            <h3 class="fw-bold text-navy">${esc(s.title)}</h3>
            <p class="text-sm muted">${esc(s.body)}</p>
          </div>`).join('')}
      </div>
      <div class="row">
        <span class="text-sm fw-bold text-navy">${esc(t('home.socialLinksTitle'))}:</span>
        ${socialLinks(comp).map((s) => `<a class="social-pill" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)} ${icon('external', 13)}</a>`).join('')}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container stack" style="gap:2.5rem">
      <div style="max-width:48rem">
        <h2 class="section-title">${esc(t('prize.title'))}</h2>
        <p class="muted">${esc(t('prize.subtitle'))}</p>
      </div>
      <div class="grid grid-3">
        ${prizeItems.map((p) => `
          <div class="card stack" style="gap:.6rem">
            <span style="color:var(--aracs-blue)">${icon(p.icon, 24)}</span>
            <h3 class="fw-bold text-navy">${esc(p.title)}</h3>
            <p class="text-sm muted">${esc(p.body)}</p>
          </div>`).join('')}
      </div>
      <p class="alert alert-surface">${esc(t('prize.note'))}</p>
    </div>
  </section>

  <section class="section transparency">
    <div class="container stack" style="gap:2.5rem">
      <div style="max-width:40rem">
        <h2 class="section-title">${esc(t('home.transparencyTitle'))}</h2>
        <p style="color:#cbd5e1">${esc(t('home.transparencySubtitle'))}</p>
      </div>
      <div class="grid grid-6">
        ${flowSteps.map((s, i) => `
          <div class="flow-card">
            <div class="row-between"><span class="step-num tech-id">0${i + 1}</span><span style="color:var(--aracs-teal)">${icon(s.icon, 16)}</span></div>
            <span class="text-sm fw-bold">${esc(s.label)}</span>
          </div>`).join('')}
      </div>
      <div class="row">
        <a class="btn btn-teal" href="#/eligible">${esc(t('navigation.eligibleParticipants'))}</a>
        <a class="btn btn-ghost-light" href="#/verify">${esc(t('home.viewResultsCta'))}</a>
      </div>
    </div>
  </section>

  <section class="section-tight">
    <div class="container">
      <div class="card row-between">
        <div>
          <h2 class="fw-bold text-navy">${esc(t('home.contactTitle'))}</h2>
          <p class="text-sm muted">${esc(t('home.contactSubtitle'))} • <span class="fw-bold text-blue tech-id">${esc(OFFICIAL_CONTACT.partnership)}</span></p>
        </div>
        <div class="row text-sm">
          <a class="social-pill" href="${esc(OFFICIAL_CONTACT.instagramUrl)}" target="_blank" rel="noopener noreferrer">${icon('external', 14)} <span class="tech-id">${esc(OFFICIAL_CONTACT.instagramHandle)}</span></a>
          <a class="social-pill" href="${esc(OFFICIAL_CONTACT.whatsappUrl)}" target="_blank" rel="noopener noreferrer">${icon('phone', 14)} <span class="tech-id">${esc(OFFICIAL_CONTACT.phoneDisplay)}</span></a>
          <a class="social-pill" href="${esc(OFFICIAL_CONTACT.websiteUrl)}" target="_blank" rel="noopener noreferrer">${icon('external', 14)} <span class="tech-id">${esc(OFFICIAL_CONTACT.websiteDisplay)}</span></a>
          <a class="social-pill" href="${esc(OFFICIAL_CONTACT.mailtoUrl)}">${icon('mail', 14)} <span class="tech-id">${esc(OFFICIAL_CONTACT.email)}</span></a>
        </div>
      </div>
    </div>
  </section>`;
}

export function mount(root) {
  const comp = currentData?.comp;
  const labelEl = root.querySelector('#countdown-label');
  return startCountdown(targetDate(comp), (c) => {
    if (labelEl && c.done) labelEl.textContent = t('home.countdownCompleted');
    for (const [k, v] of Object.entries(c)) {
      const el = root.querySelector(`[data-cd="${k}"]`);
      if (el) el.textContent = String(v).padStart(2, '0');
    }
  });
}

export const homePage = { render, mount };
