import { db } from '../core/supabase.js';
import { getCompetition } from '../core/state.js';
import { t } from '../core/i18n.js';
import { copyText, downloadFile, esc, formatDate, formatNumber, icon, publicUrl } from '../core/ui.js';

export async function loadOfficialProof(comp) {
  const c = comp || await getCompetition();
  if (!c) return null;
  const [snap, commitment, resultRow] = await Promise.all([
    db.select('eligible_list_snapshots', {
      select: 'id,sha256_hash,canonical_json,entry_count,is_locked,locked_at,published_at',
      filters: { competition_id: `eq.${c.id}` },
      order: 'is_locked.desc,published_at.desc',
      limit: 1,
      single: true,
    }).catch(() => null),
    db.select('draw_commitments', { filters: { competition_id: `eq.${c.id}` }, single: true }).catch(() => null),
    db.select('draw_results', { filters: { competition_id: `eq.${c.id}` }, single: true }).catch(() => null),
  ]);
  const [proofRow, entryRows] = await Promise.all([
    resultRow
      ? db.select('verification_proofs', {
          select: 'proof_json,proof_sha256,created_at',
          filters: { draw_result_id: `eq.${resultRow.id}` },
          order: 'created_at.desc',
          limit: 1,
          single: true,
        }).catch(() => null)
      : Promise.resolve(null),
    snap ? db.select('eligible_list_entries', {
      select: 'participation_id',
      filters: { snapshot_id: `eq.${snap.id}` },
      order: 'position_index.asc',
      limit: 5000,
    }).catch(() => []) : Promise.resolve([]),
  ]);

  if (proofRow?.proof_json) {
    try { return JSON.parse(proofRow.proof_json); } catch { /* rebuild */ }
  }
  if (!snap || !commitment || !resultRow || !entryRows.length) return null;
  return {
    version: '1.0.0',
    mode: resultRow.mode,
    competitionId: c.id,
    competitionCode: c.code,
    algorithmVersion: resultRow.algorithm_version,
    eligibleList: {
      snapshotId: snap.id,
      lockedAt: snap.locked_at || snap.published_at,
      count: snap.entry_count,
      canonicalJson: snap.canonical_json,
      sha256: snap.sha256_hash,
      ids: entryRows.map((e) => e.participation_id),
    },
    commitment: {
      commitmentId: commitment.id,
      committedAt: commitment.committed_at,
      beaconNetwork: commitment.beacon_network,
      beaconChainHash: commitment.beacon_chain_hash,
      beaconPublicKey: commitment.beacon_public_key,
      beaconSchemeId: commitment.beacon_scheme_id,
      beaconRound: commitment.beacon_round,
      expectedRoundTime: commitment.expected_round_time,
      listHash: commitment.list_hash,
      algorithmVersion: commitment.algorithm_version,
      fallbackPolicy: commitment.fallback_policy,
      independentWitnessUrl: commitment.independent_witness_url,
      independentWitnessReceipt: commitment.independent_witness_receipt,
    },
    beacon: {
      round: resultRow.beacon_round,
      randomness: resultRow.beacon_randomness,
      signature: resultRow.beacon_signature,
      source: resultRow.beacon_source,
      fetchedAt: resultRow.executed_at,
      verified: true,
    },
    result: {
      resultId: resultRow.id,
      executedAt: resultRow.executed_at,
      winnerParticipationId: resultRow.winner_participation_id,
      winningIndex: resultRow.winning_index,
      eligibleCount: resultRow.eligible_count,
      selectionDigest: resultRow.selection_digest,
      rejectionCounter: resultRow.rejection_counter,
      canonicalInput: resultRow.canonical_input,
    },
  };
}

export const resultsPage = {
  title: () => t('results.title'),
  async render() {
    const comp = await getCompetition();
    const result = comp ? await db.select('draw_results', {
      filters: { competition_id: `eq.${comp.id}` },
      single: true,
    }).catch(() => null) : null;

    if (!result) {
      return `<div class="container section"><div class="card text-center stack" style="align-items:center;padding:3rem">
        <span style="color:var(--aracs-teal)">${icon('trophy', 48)}</span>
        <h1 class="page-title">${esc(t('results.title'))}</h1>
        <p class="muted">${esc(t('results.noResultsYet'))}</p>
        <a class="btn btn-primary" href="#/live-draw">${esc(t('navigation.liveDraw'))}</a>
      </div></div>`;
    }

    const rows = [
      [t('results.winnerParticipationId'), result.winner_participation_id, true],
      [t('results.eligibleCount'), formatNumber(result.eligible_count)],
      [t('results.executedAt'), formatDate(result.executed_at)],
      [t('results.algorithmVersion'), result.algorithm_version, true],
      [t('results.winningIndex'), result.winning_index, true],
      [t('results.rejectionCounter'), result.rejection_counter, true],
      [t('results.beaconNetwork'), `${result.beacon_source} • #${result.beacon_round}`, true],
      [t('results.listHash'), result.list_hash, 'mono'],
      [t('results.randomnessValue'), result.beacon_randomness, 'mono'],
      [t('results.selectionDigest'), result.selection_digest, 'mono'],
      [t('results.signature'), result.beacon_signature, 'mono'],
    ];
    return `<div class="container section stack" style="gap:1.75rem">
      <div class="page-head">
        <div><h1 class="page-title">${esc(t('results.title'))}</h1><p class="page-subtitle">${esc(t('results.subtitle'))}</p></div>
        <div class="row">
          <a class="btn btn-teal" href="#/verify">${icon('shield', 15)} ${esc(t('results.verifyNow'))}</a>
          <button type="button" class="btn btn-primary" data-download-proof>${icon('download', 15)} ${esc(t('results.downloadProofJson'))}</button>
        </div>
      </div>

      <div class="card-navy stack" style="align-items:center;gap:.8rem;border-bottom:4px solid var(--aracs-teal);padding:2.5rem;text-align:center">
        <span class="badge badge-dark-teal">${icon('sparkles', 14)} ${esc(t('draw.winnerAnnouncement'))}</span>
        <div class="text-sm muted">${esc(t('results.winnerParticipationId'))}</div>
        <div class="winner-id-box tech-id">${esc(result.winner_participation_id)}</div>
        <div class="row" style="justify-content:center">
          <button type="button" class="btn btn-ghost-light btn-sm" data-copy-winner>${icon('copy', 14)} ${esc(t('common.copy'))}</button>
          <button type="button" class="btn btn-ghost-light btn-sm" data-share-result>${icon('external', 14)} ${esc(t('common.share'))}</button>
          <a class="btn btn-ghost-light btn-sm" href="#/eligible?search=${encodeURIComponent(result.winner_participation_id)}">${esc(t('navigation.eligibleParticipants'))}</a>
        </div>
      </div>

      <div class="data-table-wrap">
        <table class="data-table">
          <tbody>${rows.map(([label, value, style]) => `
            <tr><th style="width:38%">${esc(label)}</th><td class="${style === 'mono' ? 'tech-mono break-all' : style === true ? 'tech-id fw-bold' : ''}">${esc(value ?? '—')}</td></tr>
          `).join('')}</tbody>
        </table>
      </div>

      <div class="row">
        <button type="button" class="btn btn-outline" data-report="ar">${esc(t('results.downloadReportAr'))}</button>
        <button type="button" class="btn btn-outline" data-report="en">${esc(t('results.downloadReportEn'))}</button>
      </div>
    </div>`;
  },
  async mount(root) {
    const proof = await loadOfficialProof();
    root.querySelector('[data-copy-winner]')?.addEventListener('click', (e) => {
      const id = e.currentTarget.closest('.card-navy')?.querySelector('.winner-id-box')?.textContent;
      if (id) copyText(id);
    });
    root.querySelector('[data-share-result]')?.addEventListener('click', async () => {
      const id = root.querySelector('.winner-id-box')?.textContent || '';
      const url = publicUrl('/results');
      const text = `${t('results.shareText')} ${id} — ${url}`;
      if (navigator.share) await navigator.share({ title: t('results.title'), text, url }).catch(() => {});
      else copyText(text);
    });
    root.querySelector('[data-download-proof]')?.addEventListener('click', () => {
      if (proof) downloadFile('ARACS-NYC-2027-draw-proof.json', JSON.stringify(proof, null, 2));
    });
    root.querySelectorAll('[data-report]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const locale = btn.dataset.report;
        const winner = root.querySelector('.winner-id-box')?.textContent || '';
        const report = [
          'ARACS FairDraw — New Year Challenge 2027',
          `Locale: ${locale}`,
          `Winning Participation ID: ${winner}`,
          `Public verification URL: ${publicUrl('/verify')}`,
          `Canonical: https://aracs.github.io/NewYear/`,
          `Generated: ${new Date().toISOString()}`,
          '',
          JSON.stringify(proof, null, 2),
        ].join('\n');
        downloadFile(`aracs-transparency-report-${locale}.txt`, report, 'text/plain;charset=utf-8');
      });
    });
  },
};
