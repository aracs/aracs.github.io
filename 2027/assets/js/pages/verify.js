import { verifyDrawProof } from '../core/crypto.js';
import { t } from '../core/i18n.js';
import { esc, icon, statusBadge } from '../core/ui.js';
import { loadOfficialProof } from './results.js';

let lastProof = null;

function verdictMarkup(report) {
  if (!report) return '';
  const cls = report.overallValid ? 'ok' : (report.mode === 'DEMO' ? 'warn' : 'fail');
  const title = report.overallValid
    ? t('verification.overallVerified')
    : (report.mode === 'DEMO' ? t('verification.overallNotFullyVerified') : t('verification.overallFailed'));
  const checkKeys = ['listIntegrity', 'publicCommitment', 'randomnessAuthenticity', 'winnerCalculation', 'resultConsistency'];
  return `<div class="verdict-banner ${cls} stack" style="gap:1.25rem">
    <div class="row" style="gap:.75rem">
      <span style="font-size:1.6rem">${report.overallValid ? icon('check', 26) : icon('shield', 26)}</span>
      <div><h2 style="font-size:1.25rem;font-weight:800">${esc(title)}</h2><p class="text-xs">${esc(t('verification.verifiedAt'))}: ${esc(new Date(report.verifiedAt).toLocaleString())}</p></div>
    </div>
    <div class="grid grid-2" style="gap:.75rem">
      ${checkKeys.map((k) => {
        const c = report.checks[k];
        return `<div class="card ${c.passed ? '' : 'card-soft'} stack" style="gap:.4rem">
          <div class="row-between">
            <strong class="text-sm text-navy">${esc(t(`verification.checks.${k}.title`))}</strong>
            ${statusBadge(c.status, t(`verification.statuses.${c.status}`))}
          </div>
          <p class="text-xs muted">${esc(t(c.detailKey))}</p>
          ${c.expected ? `<p class="text-xs tech-mono break-all"><strong>Expected:</strong> ${esc(c.expected)}</p>` : ''}
          ${c.actual ? `<p class="text-xs tech-mono break-all"><strong>Actual:</strong> ${esc(c.actual)}</p>` : ''}
        </div>`;
      }).join('')}
    </div>
    ${report.computedWinnerId ? `<div class="alert alert-surface">
      <strong>${esc(t('results.winnerParticipationId'))}:</strong> <span class="tech-id">${esc(report.computedWinnerId)}</span>
      • ${esc(t('results.winningIndex'))}: <span class="tech-id">${report.computedWinningIndex}</span>
      • ${esc(t('results.rejectionCounter'))}: <span class="tech-id">${report.computedCounter}</span>
    </div>` : ''}
  </div>`;
}

export const verifyPage = {
  title: () => t('verification.title'),
  render() {
    return `<div class="container section stack" style="gap:1.5rem">
      <div class="page-head">
        <div>
          <span class="badge badge-teal tech-id">${esc(t('system.algorithmSpec'))}</span>
          <h1 class="page-title" style="margin-top:.5rem">${esc(t('verification.title'))}</h1>
          <p class="page-subtitle">${esc(t('verification.subtitle'))}</p>
        </div>
      </div>
      <div class="row">
        <button type="button" class="btn btn-primary" data-load-official>${icon('download', 15)} ${esc(t('verification.loadOfficialButton'))}</button>
        <label class="btn btn-outline" style="cursor:pointer">${icon('upload', 15)} ${esc(t('verification.uploadProofButton'))}
          <input type="file" id="proof-file" accept="application/json,.json" hidden>
        </label>
      </div>
      <div id="verify-result"></div>
      <div class="card stack" style="gap:.6rem">
        <h2 class="fw-bold text-navy">${esc(t('verification.cliHeading'))}</h2>
        <pre class="tech-mono text-xs" style="background:var(--aracs-surface);padding:1rem;border-radius:.6rem;overflow-x:auto">npm run verify:draw -- ./ARACS-NYC-2027-draw-proof.json</pre>
        <p class="text-xs muted">${esc(t('verification.specNote'))}</p>
      </div>
    </div>`;
  },
  mount(root) {
    const out = root.querySelector('#verify-result');
    const run = async (proof) => {
      if (!proof) { out.innerHTML = `<div class="alert alert-amber">${esc(t('results.noResultsYet'))}</div>`; return; }
      lastProof = proof;
      out.innerHTML = `<div class="text-center muted">${esc(t('common.loading'))}</div>`;
      try {
        const report = await verifyDrawProof(proof);
        out.innerHTML = verdictMarkup(report);
      } catch {
        out.innerHTML = `<div class="alert alert-rose">${esc(t('errors.VALIDATION_ERROR'))}</div>`;
      }
    };
    root.querySelector('[data-load-official]')?.addEventListener('click', async () => {
      const proof = await loadOfficialProof();
      await run(proof);
    });
    root.querySelector('#proof-file')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try { await run(JSON.parse(await file.text())); }
      catch { out.innerHTML = `<div class="alert alert-rose">${esc(t('errors.VALIDATION_ERROR'))}</div>`; }
    });
    if (location.hash.includes('load=official')) {
      loadOfficialProof().then(run);
    }
    return () => { lastProof = null; };
  },
};
