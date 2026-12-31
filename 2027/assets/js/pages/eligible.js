import { db } from '../core/supabase.js';
import { getCompetition, getStatistics } from '../core/state.js';
import { t } from '../core/i18n.js';
import { esc, copyText, downloadFile, formatDate, formatNumber, icon, statusBadge } from '../core/ui.js';

export async function loadEligibleData(search = '') {
  const comp = await getCompetition();
  if (!comp) return null;
  const stats = await getStatistics(comp);
  const snapshot = stats.snapshot;
  const [entries, rejectedApps] = await Promise.all([
    snapshot
      ? db.select('eligible_list_entries', {
          select: 'participation_id,position_index',
          filters: { snapshot_id: `eq.${snapshot.id}` },
          order: 'position_index.asc',
          limit: 5000,
        }).catch(() => [])
      : Promise.resolve([]),
    db.select('applications', {
      select: 'rejection_reason_code',
      filters: { competition_id: `eq.${comp.id}`, status: 'in.(NOT_ELIGIBLE,NOT_SELECTED)' },
    }).catch(() => []),
  ]);
  const q = search.trim().toLowerCase();
  const ids = entries.map((e) => e.participation_id).filter((id) => !q || id.toLowerCase().includes(q));
  const counts = {};
  for (const r of rejectedApps) {
    if (r.rejection_reason_code) counts[r.rejection_reason_code] = (counts[r.rejection_reason_code] || 0) + 1;
  }
  return {
    mode: comp.mode,
    competitionStatus: comp.status,
    counts: { registered: stats.totalRegistered, eligible: stats.totalEligible, rejected: stats.totalRejected },
    rejectionReasons: Object.entries(counts).map(([code, count]) => ({ code, count })).sort((a, b) => b.count - a.count),
    snapshot,
    ids,
    allCount: entries.length,
  };
}

export const eligiblePage = {
  title: () => t('eligibleList.title'),
  async render(ctx) {
    const search = ctx.params.get('search') || '';
    const data = await loadEligibleData(search);
    return `<div class="container section stack" style="gap:1.75rem">
      <div class="page-head">
        <div class="stack" style="gap:.6rem">
          <div><span class="badge badge-teal">${icon('shield', 13)} ${esc(t('eligibleList.privacyGuarantee'))}</span></div>
          <h1 class="page-title">${esc(t('eligibleList.title'))}</h1>
          <p class="page-subtitle">${esc(t('eligibleList.subtitle'))}</p>
        </div>
        ${data?.snapshot ? `<div class="row">
          <button type="button" class="btn btn-outline" data-export="csv">${icon('download', 15)} ${esc(t('common.downloadCsv'))}</button>
          <button type="button" class="btn btn-primary" data-export="json">${icon('download', 15)} ${esc(t('common.downloadJson'))}</button>
        </div>` : ''}
      </div>

      <div class="grid grid-4">
        <div class="card kpi-card"><span class="kpi-value">${formatNumber(data?.counts.registered ?? 0)}</span><span class="kpi-label">${esc(t('eligibleList.totalRegistered'))}</span></div>
        <div class="card kpi-card"><span class="kpi-value" style="color:var(--aracs-blue)">${formatNumber(data?.counts.eligible ?? 0)}</span><span class="kpi-label">${esc(t('eligibleList.totalEligible'))}</span></div>
        <div class="card kpi-card"><span class="kpi-value">${formatNumber(data?.counts.rejected ?? 0)}</span><span class="kpi-label">${esc(t('eligibleList.totalRejected'))}</span></div>
        <div class="card kpi-card">
          <span class="kpi-label">${esc(t('eligibleList.lockStatus'))}</span>
          <span class="fw-bold text-navy row" style="gap:.4rem">
            ${data?.snapshot?.isLocked ? `${icon('lock', 16)} ${esc(t('eligibleList.locked'))}` : `${icon('unlock', 16)} ${esc(t('eligibleList.unlocked'))}`}
          </span>
        </div>
      </div>

      ${data?.snapshot ? `<div class="hash-card">
        <div class="row-between text-xs fw-bold text-teal">
          <span>${esc(t('eligibleList.listHashLabel'))}</span>
          <span>${esc(data.snapshot.lockedAt ? `${t('eligibleList.lockedAt')}: ${formatDate(data.snapshot.lockedAt)}` : `${t('eligibleList.publishedAt')}: ${formatDate(data.snapshot.publishedAt)}`)}</span>
        </div>
        <div class="row" style="flex-wrap:nowrap">
          <code class="tech-mono break-all" style="flex:1">${esc(data.snapshot.sha256Hash)}</code>
          <button type="button" class="btn btn-ghost-light btn-sm" data-copy-hash aria-label="${esc(t('common.copy'))}">${icon('copy', 14)}</button>
        </div>
      </div>` : ''}

      <div>
        <input class="input" dir="ltr" type="search" id="eligible-search" value="${esc(search)}" placeholder="${esc(t('eligibleList.searchPlaceholder'))}">
      </div>

      <div class="card" id="eligible-ids-list">
        ${!data?.snapshot
          ? `<p class="text-center muted text-sm">${esc(t('eligibleList.emptyState'))}</p>`
          : data.ids.length === 0
            ? `<p class="text-center muted text-sm">${esc(t('eligibleList.idNotFound'))}</p>`
            : `<div class="grid grid-4" style="gap:.7rem">
                ${data.ids.map((id, idx) => `<div class="row-between" style="padding:.6rem .85rem;border-radius:.55rem;background:var(--aracs-surface);border:1px solid var(--aracs-border)">
                  <span class="text-xs tech-id muted">#${idx}</span><strong class="text-sm text-navy tech-id">${esc(id)}</strong>
                </div>`).join('')}
              </div>`}
      </div>

      ${data?.rejectionReasons?.length ? `<div class="card stack">
        <h2 class="fw-bold text-navy">${esc(t('eligibleList.rejectionSummaryTitle'))}</h2>
        <div class="grid grid-2" style="gap:.7rem">
          ${data.rejectionReasons.map((r) => `<div class="row-between" style="padding:.6rem .9rem;background:#fff1f2;border:1px solid #ffe4e6;border-radius:.55rem;font-size:.85rem">
            <span>${esc(t(`eligibility.rejectionReasons.${r.code}`) === `eligibility.rejectionReasons.${r.code}` ? r.code : t(`eligibility.rejectionReasons.${r.code}`))}</span>
            <strong class="tech-id" style="color:#be123c">${r.count}</strong>
          </div>`).join('')}
        </div>
      </div>` : ''}
    </div>`;
  },
  async mount(root, ctx) {
    let data = await loadEligibleData(ctx.params.get('search') || '');
    const grid = root.querySelector('#eligible-search');
    let timer;
    const onSearch = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        data = await loadEligibleData(grid.value);
        const list = root.querySelector('#eligible-ids-list');
        if (list) {
          if (!data?.snapshot) list.innerHTML = `<p class="text-center muted text-sm">${esc(t('eligibleList.emptyState'))}</p>`;
          else if (!data.ids.length) list.innerHTML = `<p class="text-center muted text-sm">${esc(t('eligibleList.idNotFound'))}</p>`;
          else list.innerHTML = `<div class="grid grid-4" style="gap:.7rem">${data.ids.map((id, idx) => `<div class="row-between" style="padding:.6rem .85rem;border-radius:.55rem;background:var(--aracs-surface);border:1px solid var(--aracs-border)"><span class="text-xs tech-id muted">#${idx}</span><strong class="text-sm text-navy tech-id">${esc(id)}</strong></div>`).join('')}</div>`;
        }
      }, 250);
    };
    grid?.addEventListener('input', onSearch);

    const onCopy = () => { if (data?.snapshot?.sha256Hash) copyText(data.snapshot.sha256Hash); };
    root.querySelector('[data-copy-hash]')?.addEventListener('click', onCopy);

    const onExport = (e) => {
      const btn = e.target.closest('[data-export]');
      if (!btn || !data?.snapshot) return;
      const format = btn.dataset.export;
      if (format === 'csv') {
        const csv = ['position_index,participation_id', ...data.ids.map((id, i) => `${i},${id}`)].join('\n');
        downloadFile('aracs-eligible-list.csv', csv, 'text/csv;charset=utf-8');
      } else {
        downloadFile('aracs-eligible-list.json', JSON.stringify({
          snapshot: data.snapshot, ids: data.ids, count: data.allCount,
        }, null, 2));
      }
    };
    root.addEventListener('click', onExport);
    return () => {
      clearTimeout(timer);
      grid?.removeEventListener('input', onSearch);
      root.removeEventListener('click', onExport);
    };
  },
};
