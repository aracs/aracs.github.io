import { dict, t } from '../core/i18n.js';
import { getCompetition, getRules, getTimeline } from '../core/state.js';
import { esc, formatDate, icon, statusBadge } from '../core/ui.js';

function rulesSection(heading, items, note) {
  return `<div class="card stack" style="gap:.9rem">
    <h2 class="fw-bold text-navy">${esc(heading)}</h2>
    <ol class="stack" style="gap:.55rem;padding-inline-start:1.25rem;color:#475569;font-size:.9rem">
      ${(items || []).map((x) => `<li>${esc(x)}</li>`).join('')}
    </ol>
    ${note ? `<p class="alert alert-info">${esc(note)}</p>` : ''}
  </div>`;
}

export const rulesPage = {
  title: () => t('rules.title'),
  async render() {
    const comp = await getCompetition();
    const version = await getRules(comp);
    const d = dict().rules;
    return `<div class="container section stack" style="gap:1.5rem">
      <div class="page-head">
        <div>
          <div class="row" style="margin-bottom:.5rem">
            <span class="badge badge-teal tech-id">${esc(t('rules.versionLabel'))}: ${esc(version?.version || '1.0.0')}</span>
            ${version?.approved ? `<span class="badge badge-emerald">${esc(t('common.productionBadge'))}</span>` : ''}
          </div>
          <h1 class="page-title">${esc(t('rules.title'))}</h1>
          <p class="page-subtitle">${esc(t('rules.subtitle'))}</p>
        </div>
        <div class="row">
          <a class="btn btn-primary" href="#/apply">${esc(t('home.primaryCta'))}</a>
          <a class="btn btn-outline" href="#/privacy">${esc(t('navigation.privacy'))}</a>
        </div>
      </div>
      ${!version?.approved ? `<div class="alert alert-amber">${esc(t('rules.approvalPending'))}</div>` : ''}
      ${rulesSection(d.participationHeading, d.participationItems)}
      ${rulesSection(d.eligibilityHeading, d.eligibilityItems, d.eligibilityNote)}
      ${rulesSection(d.selectionHeading, d.selectionItems)}
      ${rulesSection(d.prizeHeading, d.prizeItems)}
    </div>`;
  },
};

export const termsPage = rulesPage;

export const timelinePage = {
  title: () => t('competition.timelineTitle'),
  async render() {
    const data = await getTimeline();
    return `<div class="container section">
      <div class="page-head">
        <div>
          <div style="margin-bottom:.5rem">${statusBadge(data.status, t(`competition.statuses.${data.status}`))}</div>
          <h1 class="page-title">${esc(t('competition.timelineTitle'))}</h1>
          <p class="page-subtitle">${esc(t('competition.timelineSubtitle'))}</p>
        </div>
        <span class="badge badge-teal">${esc(data.timezone)}</span>
      </div>
      ${!data.scheduleConfirmed ? `<div class="alert alert-amber" style="margin-bottom:1.5rem">${esc(t('competition.scheduleUnconfirmedNotice'))}</div>` : ''}
      <div class="timeline">
        ${data.milestones.map((m, i) => `
          <div class="timeline-item">
            <div class="card row-between">
              <div class="row">
                <span class="step-num tech-id">0${i + 1}</span>
                <strong class="text-navy">${esc(t(m.key))}</strong>
              </div>
              <span class="text-sm muted">${esc(formatDate(m.date))}</span>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
  },
};

export const faqPage = {
  title: () => t('faq.title'),
  render() {
    const items = dict().faq?.items || [];
    return `<div class="container section" style="max-width:900px">
      <div class="page-head">
        <div>
          <h1 class="page-title">${esc(t('faq.title'))}</h1>
          <p class="page-subtitle">${esc(t('faq.subtitle'))}</p>
        </div>
      </div>
      <div>
        ${items.map((item, i) => `
          <div class="faq-item">
            <button type="button" class="faq-q" data-faq="${i}" aria-expanded="${i === 0}">
              <span>${esc(item.q)}</span><span data-faq-icon="${i}">${i === 0 ? '−' : '+'}</span>
            </button>
            <div class="faq-a" data-faq-answer="${i}" ${i === 0 ? '' : 'hidden'}>${esc(item.a)}</div>
          </div>`).join('')}
      </div>
    </div>`;
  },
  mount(root) {
    const onClick = (e) => {
      const btn = e.target.closest('[data-faq]');
      if (!btn) return;
      const i = btn.dataset.faq;
      const answer = root.querySelector(`[data-faq-answer="${i}"]`);
      const iconEl = root.querySelector(`[data-faq-icon="${i}"]`);
      const open = answer.hidden;
      answer.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      iconEl.textContent = open ? '−' : '+';
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  },
};

export const privacyPage = {
  title: () => t('privacy.title'),
  render() {
    const sections = dict().privacy?.sections || [];
    return `<div class="container section stack" style="max-width:960px">
      <div class="page-head">
        <div>
          <span class="badge badge-teal">${esc(dict().common.companyName)}</span>
          <h1 class="page-title" style="margin-top:.5rem">${esc(t('privacy.title'))}</h1>
          <p class="page-subtitle">${esc(t('privacy.subtitle'))}</p>
        </div>
      </div>
      ${sections.map((s, i) => `
        <div class="card stack" style="gap:.6rem">
          <div class="row"><span class="step-num tech-id">0${i + 1}</span><h2 class="fw-bold text-navy">${esc(s.heading)}</h2></div>
          <p class="text-sm muted">${esc(s.body)}</p>
        </div>`).join('')}
    </div>`;
  },
};
