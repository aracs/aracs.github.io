import { getDrawStatus } from '../core/state.js';
import { getDir, getLocale, setLocale, t } from '../core/i18n.js';
import { ASSETS, OFFICIAL_CONTACT } from '../config.js';
import { esc, formatNumber, icon } from '../core/ui.js';

let data = null;
let stage = 0;
let timers = [];

export const liveDrawPage = {
  title: () => t('draw.title'),
  async render() {
    data = await getDrawStatus();
    stage = 0;
    return `<div class="draw-stage aracs-grid-bg" id="draw-stage">
      <div class="draw-layer row-between">
        <a href="#/" title="${esc(t('navigation.home'))}"><img class="brand-logo-dark" src="${ASSETS.logo}" alt="${esc(OFFICIAL_CONTACT.appName)}"></a>
        <div class="row">
          <div class="lang-switch dark">
            <button type="button" data-lang="ar" class="${getLocale() === 'ar' ? 'active' : ''}">العربية</button>
            <button type="button" data-lang="en" class="${getLocale() === 'en' ? 'active' : ''}">English</button>
          </div>
          <button type="button" class="btn btn-ghost-light btn-sm" data-fullscreen>${icon('fullscreen', 14)} <span id="fs-label">${esc(t('draw.fullscreen'))}</span></button>
          <a class="btn btn-ghost-light btn-sm" href="#/" aria-label="${esc(t('navigation.home'))}">${icon('homeIcon', 14)}</a>
        </div>
      </div>

      <div class="draw-layer draw-center">
        <div>
          <div class="text-xs fw-bold text-teal">${esc(t('common.campaignName'))} • ${esc(t('common.campaignSlogan'))}</div>
          <h1 style="font-size:clamp(1.8rem,4.5vw,3rem);font-weight:800;margin-top:.3rem">${esc(t('draw.title'))}</h1>
        </div>

        <div class="grid grid-4" style="gap:.7rem;text-align:start">
          <div class="flow-card"><div class="text-xs muted">${esc(t('draw.eligibleCount'))}</div><div class="fw-bold" style="font-size:1.5rem">${formatNumber(data?.eligibleList?.entry_count ?? 0)}</div></div>
          <div class="flow-card"><div class="text-xs muted">${esc(t('draw.beaconRound'))}</div><div class="fw-bold text-teal tech-id" style="font-size:1.5rem">${data?.commitment?.beacon_round ? `#${data.commitment.beacon_round}` : '—'}</div></div>
          <div class="flow-card" style="grid-column:span 2"><div class="text-xs muted">${esc(t('draw.listHash'))} (SHA-256)</div><div class="tech-mono text-xs break-all" style="margin-top:.4rem">${esc(data?.eligibleList?.sha256_hash || '—')}</div></div>
        </div>

        <div class="draw-reveal" id="draw-reveal">${revealContent()}</div>
        <div class="draw-checklist" id="draw-checklist" ${stage ? '' : 'hidden'}></div>
      </div>

      <div class="draw-layer text-center text-xs muted">
        ${esc(t('common.companySlogan'))} • <span class="tech-id">${esc(t('system.algorithmSpec'))}</span>
      </div>
    </div>`;
  },
  mount(root) {
    const reveal = root.querySelector('#draw-reveal');
    const checklist = root.querySelector('#draw-checklist');
    const labels = [1, 2, 3, 4, 5, 6].map((n) => t(`draw.stages.${n}`));

    const paint = () => {
      reveal.innerHTML = revealContent(stage);
      if (stage > 0) {
        checklist.hidden = false;
        checklist.innerHTML = labels.map((lbl, i) => `<div class="draw-check-item ${stage >= i + 1 ? 'active' : ''}">${icon('check', 14)} <span>${esc(lbl)}</span></div>`).join('');
      }
      root.querySelector('[data-start-reveal]')?.addEventListener('click', startReveal);
    };

    function startReveal() {
      timers.forEach(clearTimeout);
      timers = [];
      stage = 1;
      paint();
      for (let s = 2; s <= 6; s++) {
        timers.push(setTimeout(() => { stage = s; paint(); }, (s - 1) * 1400));
      }
    }

    const onFullscreen = async () => {
      const label = root.querySelector('#fs-label');
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.().catch(() => {});
        label.textContent = t('draw.exitFullscreen');
      } else {
        await document.exitFullscreen?.().catch(() => {});
        label.textContent = t('draw.fullscreen');
      }
    };
    root.querySelector('[data-fullscreen]')?.addEventListener('click', onFullscreen);
    root.querySelector('[data-start-reveal]')?.addEventListener('click', startReveal);
    return () => timers.forEach(clearTimeout);
  },
};

function revealContent(currentStage = 0) {
  const labels = [1, 2, 3, 4, 5, 6].map((n) => t(`draw.stages.${n}`));
  if (!data?.result) {
    return `<div class="stack" style="align-items:center;gap:1rem"><span style="color:var(--aracs-teal)">${icon('shield', 64)}</span><p style="font-size:1.1rem">${esc(t('draw.awaitingDraw'))}</p></div>`;
  }
  if (currentStage === 0) {
    return `<div class="stack" style="align-items:center;gap:1rem">
      <button type="button" class="btn btn-teal btn-lg" data-start-reveal>${icon('play', 20)} ${esc(t('draw.startReplay'))}</button>
      <p class="text-xs muted" style="max-width:28rem">${esc(t('draw.replayNotice'))}</p>
    </div>`;
  }
  if (currentStage < 6) {
    return `<div class="stack" style="align-items:center;gap:1rem">
      <div class="text-sm fw-bold text-teal tech-id">0${currentStage} / 06</div>
      <div style="font-size:clamp(1.3rem,3vw,2.2rem);font-weight:800">${esc(labels[currentStage - 1])}</div>
      <div class="progress-bar"><div style="width:${(currentStage / 6) * 100}%"></div></div>
    </div>`;
  }
  return `<div class="stack" style="align-items:center;gap:1.2rem">
    <span class="badge badge-dark-teal">${icon('sparkles', 14)} ${esc(t('draw.winnerAnnouncement'))}</span>
    <div>
      <div class="text-sm muted">${esc(t('draw.winnerLabel'))}</div>
      <div class="winner-id-box tech-id" style="margin-top:.6rem">${esc(data.result.winner_participation_id)}</div>
    </div>
    <div class="row">
      <a class="btn btn-teal" href="#/verify">${esc(t('draw.verifyResultButton'))}</a>
      <a class="btn btn-ghost-light" href="#/results">${esc(t('draw.viewProofButton'))}</a>
    </div>
  </div>`;
}
