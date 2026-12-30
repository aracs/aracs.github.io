import { ALGERIAN_WILAYAS, COMPETITION_CODE, DEFAULT_DRAND_CONFIG, REJECTION_REASON_CODES } from '../config.js';
import { buildCanonicalEligibleList, calculateDeterministicWinner, fetchDrandBeacon, sha256Hex, verifyAuditChain, verifyDrandBeaconSignature } from '../core/crypto.js';
import { t } from '../core/i18n.js';
import { navigate, refreshShellProfile, renderCurrent } from '../core/router.js';
import { auth, db } from '../core/supabase.js';
import { clearCache, getCompetition, getProfile, getStatistics, hasRole } from '../core/state.js';
import { downloadFile, esc, formatDate, formatNumber, icon, statusBadge, toast } from '../core/ui.js';

let activeTab = 'overview';

export const staffLoginPage = {
  title: () => t('authentication.loginTitle'),
  render() {
    return `<div class="container section"><form id="staff-login-form" class="card stack" style="max-width:28rem;margin-inline:auto;padding:2rem;gap:1rem">
      <div class="text-center"><span style="color:var(--aracs-teal)">${icon('shield', 40)}</span>
        <h1 class="page-title" style="font-size:1.5rem;margin-top:.5rem">${esc(t('navigation.adminDashboard'))}</h1>
        <p class="text-sm muted">${esc(t('authentication.loginSubtitle'))}</p></div>
      <div class="field"><label for="s-email">${esc(t('authentication.email'))}</label><input class="input" id="s-email" type="email" dir="ltr" required></div>
      <div class="field"><label for="s-pass">${esc(t('authentication.password'))}</label><input class="input" id="s-pass" type="password" dir="ltr" required></div>
      <button type="submit" class="btn btn-primary btn-block">${esc(t('authentication.loginButton'))}</button>
    </form></div>`;
  },
  mount(root) {
    const form = root.querySelector('#staff-login-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await auth.signIn({ email: form['s-email'].value.trim(), password: form['s-pass'].value });
        const profile = await refreshShellProfile();
        if (!hasRole(profile, 'ADMIN', 'SUPER_ADMIN', 'REVIEWER')) throw new Error(t('errors.FORBIDDEN'));
        navigate('/staff');
      } catch (err) { toast(err.message || t('errors.INVALID_CREDENTIALS'), 'error'); }
    });
  },
};

export const staffPage = {
  title: () => t('administration.title'),
  async render(ctx) {
    const profile = await getProfile();
    if (!profile || !hasRole(profile, 'ADMIN', 'SUPER_ADMIN', 'REVIEWER')) {
      return `<div class="container section"><div class="card text-center stack" style="align-items:center;padding:3rem">
        <span style="color:var(--aracs-teal)">${icon('lock', 44)}</span>
        <h1 class="page-title">${esc(t('errors.FORBIDDEN'))}</h1>
        <a class="btn btn-primary" href="#/staff-login">${esc(t('authentication.loginButton'))}</a>
      </div></div>`;
    }
    if (ctx.params.get('tab')) activeTab = ctx.params.get('tab');
    const isAdmin = hasRole(profile, 'ADMIN', 'SUPER_ADMIN');
    if (!isAdmin) activeTab = 'review';
    const tabs = isAdmin
      ? ['overview', 'applications', 'appeals', 'eligibleList', 'settings', 'staff', 'auditLogs', 'review']
      : ['review'];

    return `<div class="container section stack" style="gap:1.5rem">
      <div class="page-head">
        <div><h1 class="page-title">${esc(isAdmin ? t('administration.title') : t('reviewer.title'))}</h1>
          <p class="page-subtitle">${esc(isAdmin ? t('administration.subtitle') : t('reviewer.subtitle'))}</p></div>
        <div class="row">
          <span class="badge badge-teal tech-id">${esc(profile.roles.join(' • '))}</span>
          <a class="btn btn-outline btn-sm" href="#/dashboard">${icon('dashboard', 14)} ${esc(t('navigation.dashboard'))}</a>
        </div>
      </div>
      <div class="tabs">${tabs.map((key) => `<button type="button" class="tab ${activeTab === key ? 'active' : ''}" data-tab="${key}">${esc(t(`administration.tabs.${key}`) === `administration.tabs.${key}` ? (key === 'review' ? t('reviewer.queueTitle') : key) : t(`administration.tabs.${key}`))}</button>`).join('')}</div>
      <div id="staff-body"><div class="text-center muted">${esc(t('common.loading'))}</div></div>
    </div>`;
  },
  async mount(root) {
    const body = root.querySelector('#staff-body');
    const load = async () => {
      const profile = await getProfile();
      const isAdmin = hasRole(profile, 'ADMIN', 'SUPER_ADMIN');
      root.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === activeTab));
      if (activeTab === 'review') body.innerHTML = await renderReviewQueue(isAdmin);
      else if (activeTab === 'overview') body.innerHTML = await renderOverview();
      else if (activeTab === 'applications') body.innerHTML = await renderApplications();
      else if (activeTab === 'appeals') body.innerHTML = await renderAppeals();
      else if (activeTab === 'eligibleList') body.innerHTML = await renderDrawControls();
      else if (activeTab === 'settings') body.innerHTML = await renderSettings();
      else if (activeTab === 'staff') body.innerHTML = await renderStaff();
      else if (activeTab === 'auditLogs') body.innerHTML = await renderAuditLogs();
      bindBody(body, profile);
    };
    root.querySelectorAll('[data-tab]').forEach((btn) => btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      load();
    }));
    await load();
  },
};

function bindBody(body, profile) {
  body.querySelectorAll('[data-decision]').forEach((btn) => btn.addEventListener('click', async () => {
    const row = btn.closest('[data-app-id]');
    const appId = row.dataset.appId;
    const status = btn.dataset.decision;
    const reason = row.querySelector('[data-reason]')?.value || null;
    const notes = row.querySelector('[data-notes]')?.value || null;
    try {
      await db.rpc('record_eligibility_decision', {
        p_application_id: appId, p_status: status, p_rejection_reason_code: reason, p_notes: notes,
      });
      toast(t('reviewer.decisionSaved'), 'success');
      renderCurrent();
    } catch (err) { toast(err.message || t('errors.INTERNAL_ERROR'), 'error'); }
  }));
  body.querySelectorAll('[data-social-decision]').forEach((btn) => btn.addEventListener('click', async () => {
    const appId = btn.closest('[data-app-id]').dataset.appId;
    await db.update('applications', { social_status: btn.dataset.socialDecision }, { id: `eq.${appId}` });
    toast(t('common.saved'), 'success');
    renderCurrent();
  }));
  body.querySelectorAll('[data-appeal-decision]').forEach((btn) => btn.addEventListener('click', async () => {
    const row = btn.closest('[data-appeal-id]');
    const decision = btn.dataset.appealDecision;
    try {
      await db.rpc('resolve_appeal', {
        p_appeal_id: row.dataset.appealId,
        p_status: decision,
        p_notes: row.querySelector('[data-appeal-notes]')?.value || null,
      });
      toast(t('common.saved'), 'success');
      renderCurrent();
    } catch (err) { toast(err.message || t('errors.INTERNAL_ERROR'), 'error'); }
  }));
  body.querySelector('#settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const comp = await getCompetition();
    const settings = {
      competition_id: comp.id,
      teaser_date: form.teaser_date.value || null,
      launch_date: form.launch_date.value || null,
      registration_open_at: form.registration_open_at.value || null,
      registration_close_at: form.registration_close_at.value || null,
      review_start_at: form.review_start_at.value || null,
      appeal_deadline_at: form.appeal_deadline_at.value || null,
      draw_at: form.draw_at.value || null,
      schedule_confirmed: form.schedule_confirmed.checked,
    };
    await db.upsert('competition_settings', settings, { onConflict: 'competition_id' });
    await db.update('competitions', { status: form.competition_status.value }, { id: `eq.${comp.id}` });
    clearCache();
    toast(t('administration.settings.settingsSaved'), 'success');
  });
  body.querySelector('#staff-invite-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await db.rpc('assign_staff_role', {
        p_email: form.email.value.trim(), p_role: form.role.value,
      });
      toast(t('common.saved'), 'success');
      renderCurrent();
    } catch (err) { toast(err.message || t('errors.INTERNAL_ERROR'), 'error'); }
  });
  body.querySelectorAll('[data-toggle-staff]').forEach((btn) => btn.addEventListener('click', async () => {
    const id = btn.dataset.toggleStaff;
    await db.rpc('set_user_active', { p_user_id: id, p_is_active: btn.dataset.active !== 'true' });
    renderCurrent();
  }));
  body.querySelectorAll('[data-draw-action]').forEach((btn) => btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const comp = await getCompetition(true);
      const action = btn.dataset.drawAction;
      if (action === 'execute') {
        await executeVerifiedDraw(comp);
        toast(t('administration.drawControls.executeSuccess'), 'success');
      } else if (action === 'reset_demo') {
        await db.rpc('draw_reset_demo', { p_competition_id: comp.id });
        toast(t('common.saved'), 'success');
      } else {
        const res = await db.rpc(`draw_${action}`, { p_competition_id: comp.id });
        toast(res?.message || t('common.saved'), 'success');
      }
      clearCache();
      renderCurrent();
    } catch (err) { toast(err.message || t('errors.INTERNAL_ERROR'), 'error'); }
    finally { btn.disabled = false; }
  }));
  body.querySelector('#verify-chain')?.addEventListener('click', async () => {
    const logs = await db.select('audit_log', {
      select: 'sequence_number,previous_hash,entry_hash,event_type,actor_id,competition_id,entity_type,entity_id,timestamp_iso,metadata_json',
      order: 'sequence_number.asc',
      limit: 500,
    }).catch(() => []);
    const result = await verifyAuditChain(logs.map((l) => ({
      previousHash: l.previous_hash,
      sequenceNumber: l.sequence_number,
      eventType: l.event_type,
      actorId: l.actor_id,
      competitionId: l.competition_id,
      entityType: l.entity_type,
      entityId: l.entity_id,
      timestampIso: l.timestamp_iso,
      metadataJson: l.metadata_json,
      entryHash: l.entry_hash,
    })));
    toast(result.valid ? t('administration.auditLogs.chainValid') : t('administration.auditLogs.chainBroken'), result.valid ? 'success' : 'error');
  });
  body.querySelector('#export-applications')?.addEventListener('click', async () => {
    const rows = await loadAllApplications();
    const cols = ['participation_id', 'status', 'social_status', 'entry_type', 'submitted_at', 'rejection_reason_code'];
    const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    downloadFile(`aracs-applications-${COMPETITION_CODE}.csv`, csv, 'text/csv;charset=utf-8');
  });
  body.querySelector('#staff-app-search')?.addEventListener('input', (e) => {
    const q = e.currentTarget.value.toLowerCase();
    body.querySelectorAll('#staff-app-table tbody tr').forEach((tr) => { tr.hidden = !tr.textContent.toLowerCase().includes(q); });
  });
}

async function loadAllApplications() {
  return db.select('applications', {
    select: 'id,participation_id,competition_id,participant_id,entry_type,status,social_status,rejection_reason_code,submitted_at,projects(name,category,project_stage),participants(full_name,wilaya_code)',
    order: 'submitted_at.desc',
    limit: 2000,
  }).catch(() => []);
}

async function renderReviewQueue(isAdmin) {
  const apps = await loadAllApplications();
  const pending = apps.filter((a) => ['SUBMITTED', 'UNDER_REVIEW', 'ADDITIONAL_INFO_REQUIRED'].includes(a.status));
  return `<div class="stack" style="gap:1.25rem">
    <div class="alert alert-info text-xs">${icon('shield', 15)} ${esc(t('reviewer.anonymityNotice'))}</div>
    <h2 class="fw-bold text-navy">${esc(t('reviewer.queueTitle'))} (${pending.length})</h2>
    ${!pending.length ? `<p class="muted">${esc(t('reviewer.noAssigned'))}</p>` : pending.map((a) => `
      <div class="card stack" style="gap:1rem" data-app-id="${esc(a.id)}">
        <div class="row-between" style="flex-wrap:wrap;gap:.5rem">
          <div class="stack" style="gap:.2rem">
            <strong class="tech-id text-navy">${esc(a.participation_id)}</strong>
            <span class="text-xs muted">${esc(a.submitted_at ? formatDate(a.submitted_at) : '')} • ${esc(a.projects?.category || '')} • ${esc(a.projects?.project_stage || '')}</span>
          </div>
          ${statusBadge(a.status, a.status)}
        </div>
        <div class="grid grid-2" style="gap:1rem">
          ${reviewField(t('registration.projectName'), a.projects?.name)}
          ${reviewField(t('registration.shortDescription'), a.projects?.short_description)}
          ${reviewField(t('registration.problemStatement'), a.projects?.problem_statement)}
          ${reviewField(t('registration.proposedSolution'), a.projects?.proposed_solution)}
          ${reviewField(t('registration.targetAudience'), a.projects?.target_audience)}
          ${reviewField(t('registration.expectedImpact'), a.projects?.expected_impact)}
        </div>
        <p class="text-xs muted">${esc(t('reviewer.criteriaHeading'))}</p>
        <div class="grid grid-2" style="gap:1rem">
          <div class="field"><label>${esc(t('administration.applications.eligibilityPanel'))}</label>
            <select class="input" data-reason>${optionsList(REJECTION_REASON_CODES, 'eligibility.rejectionReasons', true)}</select></div>
          <div class="field"><label>${esc(t('appeals.resolutionNotes'))}</label><input class="input" data-notes></div>
        </div>
        <div class="row">
          <button type="button" class="btn btn-primary btn-sm" data-decision="ELIGIBLE">${icon('check', 14)} ${esc(t('participant.statuses.ELIGIBLE'))}</button>
          <button type="button" class="btn btn-outline btn-sm" data-decision="ADDITIONAL_INFO_REQUIRED">${esc(t('participant.statuses.ADDITIONAL_INFO_REQUIRED'))}</button>
          <button type="button" class="btn btn-danger btn-sm" data-decision="NOT_ELIGIBLE">${esc(t('participant.statuses.NOT_ELIGIBLE'))}</button>
        </div>
      </div>`).join('')}
  </div>`;
}
function reviewField(label, value) {
  return `<div class="alert alert-surface" style="margin:0"><div class="text-xs muted">${esc(label)}</div><div class="text-sm">${esc(value || '—')}</div></div>`;
}
function optionsList(values, prefix, empty = false) {
  return (empty ? `<option value="">—</option>` : '') + values.map((v) =>
    `<option value="${v}">${esc(t(`${prefix}.${v}`) === `${prefix}.${v}` ? v : t(`${prefix}.${v}`))}</option>`).join('');
}

async function renderOverview() {
  const [comp, stats, apps, appeals, logs] = await Promise.all([
    getCompetition(), getStatistics(), loadAllApplications(),
    db.select('appeals', { select: 'id,status' }).catch(() => []),
    db.select('audit_log', { select: 'id', head: true }).catch(() => ({ count: 0 })),
  ]);
  const kpis = [
    [t('administration.kpi.total'), apps.length],
    [t('administration.kpi.individuals'), apps.filter((a) => a.entry_type === 'INDIVIDUAL').length],
    [t('administration.kpi.teams'), apps.filter((a) => a.entry_type === 'TEAM').length],
    [t('administration.kpi.pending'), apps.filter((a) => ['SUBMITTED', 'UNDER_REVIEW'].includes(a.status)).length],
    [t('administration.kpi.socialVerified'), apps.filter((a) => a.social_status === 'VERIFIED').length],
    [t('administration.kpi.eligible'), apps.filter((a) => a.status === 'ELIGIBLE' || a.status === 'FINAL_ELIGIBILITY_CONFIRMED').length],
    [t('administration.kpi.rejected'), apps.filter((a) => a.status === 'NOT_ELIGIBLE' || a.status === 'NOT_SELECTED').length],
    [t('administration.kpi.appeals'), appeals.length],
  ];
  const byStatus = {};
  apps.forEach((a) => { byStatus[a.status] = (byStatus[a.status] || 0) + 1; });
  const maxStatus = Math.max(1, ...Object.values(byStatus));
  const byWilaya = {};
  apps.forEach((a) => { const w = a.participants?.wilaya_code; if (w) byWilaya[w] = (byWilaya[w] || 0) + 1; });
  const maxWilaya = Math.max(1, ...Object.values(byWilaya));
  return `<div class="stack" style="gap:1.5rem">
    <div class="alert alert-info row-between"><span>${esc(t('system.algorithmSpec'))}</span><span>${esc(comp?.mode || 'PRODUCTION')} • ${esc(comp?.status || 'UPCOMING')}</span></div>
    <div class="grid grid-4">${kpis.map(([label, val]) => `<div class="card kpi-card"><span class="kpi-value">${formatNumber(val)}</span><span class="kpi-label">${esc(label)}</span></div>`).join('')}</div>
    <div class="grid grid-2">
      <div class="card stack" style="gap:.7rem"><h2 class="fw-bold text-navy">${esc(t('administration.charts.statusTitle'))}</h2>
        ${Object.entries(byStatus).map(([k, v]) => `<div class="stack" style="gap:.25rem"><div class="row-between text-xs"><span>${esc(k)}</span><strong>${v}</strong></div><div class="progress-bar"><div style="width:${(v / maxStatus) * 100}%"></div></div></div>`).join('') || `<p class="muted text-sm">${esc(t('common.noResults'))}</p>`}</div>
      <div class="card stack" style="gap:.7rem"><h2 class="fw-bold text-navy">${esc(t('administration.charts.wilayaTitle'))}</h2>
        ${Object.entries(byWilaya).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => {
          const w = ALGERIAN_WILAYAS.find(([c]) => c === k);
          return `<div class="stack" style="gap:.25rem"><div class="row-between text-xs"><span>${esc(k)} — ${esc(w ? (t('common.languageArabic') === 'العربية' ? w[1] : w[2]) : k)}</span><strong>${v}</strong></div><div class="progress-bar"><div style="width:${(v / maxWilaya) * 100}%"></div></div></div>`;
        }).join('') || `<p class="muted text-sm">${esc(t('common.noResults'))}</p>`}</div>
    </div>
  </div>`;
}

async function renderApplications() {
  const apps = await loadAllApplications();
  const rows = apps.slice(0, 200);
  return `<div class="stack" style="gap:1rem">
    <div class="row-between"><input class="input" id="staff-app-search" placeholder="${esc(t('administration.applications.searchPlaceholder'))}" style="max-width:28rem">
      <button type="button" class="btn btn-outline" id="export-applications">${icon('download', 15)} ${esc(t('administration.applications.exportCsv'))}</button></div>
    <div class="data-table-wrap"><table class="data-table" id="staff-app-table"><thead><tr>
      <th>${esc(t('participant.participationId'))}</th><th>${esc(t('registration.projectName'))}</th><th>${esc(t('registration.projectCategory'))}</th>
      <th>${esc(t('common.status'))}</th><th>${esc(t('participant.socialStatus'))}</th><th>${esc(t('common.date'))}</th><th>${esc(t('common.actions'))}</th>
    </tr></thead><tbody>
      ${rows.map((a) => `<tr data-app-id="${esc(a.id)}">
        <td class="tech-id">${esc(a.participation_id)}</td><td>${esc(a.projects?.name || '—')}</td>
        <td>${esc(a.projects?.category || '')}</td><td>${statusBadge(a.status, a.status)}</td>
        <td>${statusBadge(a.social_status || 'PENDING', a.social_status || 'PENDING')}</td>
        <td class="text-xs">${esc(formatDate(a.submitted_at))}</td>
        <td class="row" style="gap:.35rem">
          <button type="button" class="btn btn-ghost btn-sm" data-social-decision="VERIFIED">${icon('check', 13)} Social</button>
          <button type="button" class="btn btn-ghost btn-sm" data-social-decision="REJECTED">${icon('close', 13)}</button>
        </td></tr>`).join('') || `<tr><td colspan="7" class="text-center muted">${esc(t('common.noResults'))}</td></tr>`}
    </tbody></table></div>
  </div>`;
}

async function renderAppeals() {
  const appeals = await db.select('appeals', {
    select: 'id,application_id,reason,status,submitted_at,resolution_notes,applications(participation_id)',
    order: 'submitted_at.desc',
  }).catch(() => []);
  return `<div class="stack" style="gap:1rem">
    ${appeals.length ? appeals.map((a) => `<div class="card stack" style="gap:.7rem" data-appeal-id="${esc(a.id)}">
      <div class="row-between"><strong class="tech-id">${esc(a.applications?.participation_id || a.application_id)}</strong>${statusBadge(a.status, a.status)}</div>
      <p class="text-sm">${esc(a.reason)}</p>
      <div class="field"><label>${esc(t('appeals.resolutionNotes'))}</label><input class="input" data-appeal-notes value="${esc(a.resolution_notes || '')}"></div>
      <div class="row">
        <button type="button" class="btn btn-primary btn-sm" data-appeal-decision="APPROVED">${esc(t('appeals.approve'))}</button>
        <button type="button" class="btn btn-outline btn-sm" data-appeal-decision="REJECTED">${esc(t('appeals.reject'))}</button>
      </div>
    </div>`).join('') : `<p class="muted">${esc(t('common.noResults'))}</p>`}
  </div>`;
}

async function renderDrawControls() {
  const comp = await getCompetition();
  const stats = await getStatistics(comp);
  return `<div class="stack" style="gap:1.25rem">
    <h2 class="fw-bold text-navy">${esc(t('administration.drawControls.heading'))}</h2>
    <div class="alert alert-rose text-sm">${icon('lock', 16)} ${esc(t('administration.drawControls.noManualWinnerWarning'))}</div>
    <div class="grid grid-4">
      <div class="card kpi-card"><span class="kpi-value">${formatNumber(stats.totalEligible)}</span><span class="kpi-label">${esc(t('eligibleList.totalEligible'))}</span></div>
      <div class="card kpi-card"><span class="kpi-value tech-mono" style="font-size:.9rem">${esc(stats.snapshot?.sha256_hash?.slice(0, 16) || '—')}</span><span class="kpi-label">${esc(t('eligibleList.listHashLabel'))}</span></div>
      <div class="card kpi-card"><span class="kpi-value">${esc(comp?.status || '—')}</span><span class="kpi-label">${esc(t('common.status'))}</span></div>
      <div class="card kpi-card"><span class="kpi-value">${esc(comp?.mode || 'PRODUCTION')}</span><span class="kpi-label">MODE</span></div>
    </div>
    <div class="card stack" style="gap:.8rem">
      <p class="text-xs muted">${esc(t('administration.drawControls.beaconRoundOffset'))}: 30s • ${esc(DEFAULT_DRAND_CONFIG.relayUrl)}</p>
      <div class="row" style="flex-wrap:wrap">
        <button type="button" class="btn btn-outline" data-draw-action="publish_preliminary">${esc(t('administration.drawControls.publishPreliminary'))}</button>
        <button type="button" class="btn btn-outline" data-draw-action="publish_final">${esc(t('administration.drawControls.publishFinal'))}</button>
        <button type="button" class="btn btn-primary" data-draw-action="lock_list">${icon('lock', 15)} ${esc(t('administration.drawControls.lockFinalList'))}</button>
        <button type="button" class="btn btn-primary" data-draw-action="commit">${icon('shield', 15)} ${esc(t('administration.drawControls.commitDraw'))}</button>
        <button type="button" class="btn btn-teal" data-draw-action="execute">${icon('play', 15)} ${esc(t('administration.drawControls.executeDraw'))}</button>
        <button type="button" class="btn btn-outline" data-draw-action="publish_results">${esc(t('administration.drawControls.publishResults'))}</button>
      </div>
      ${comp?.mode === 'DEMO' ? `<button type="button" class="btn btn-danger" data-draw-action="reset_demo" style="align-self:flex-start">${esc(t('administration.drawControls.demoResetButton'))}</button>` : ''}
    </div>
  </div>`;
}

async function executeVerifiedDraw(comp) {
  const [snapshot, commitment, existing] = await Promise.all([
    db.select('eligible_list_snapshots', {
      filters: { competition_id: `eq.${comp.id}`, is_locked: 'eq.true' },
      order: 'locked_at.desc', limit: 1, single: true,
    }),
    db.select('draw_commitments', { filters: { competition_id: `eq.${comp.id}` }, single: true }),
    db.select('draw_results', { filters: { competition_id: `eq.${comp.id}` }, single: true }),
  ]);
  if (!snapshot) throw new Error(t('errors.LIST_NOT_LOCKED'));
  if (!commitment) throw new Error(t('errors.DRAW_NOT_COMMITTED'));
  if (existing) throw new Error(t('errors.DRAW_ALREADY_COMPLETED'));
  const entryRows = await db.select('eligible_list_entries', {
    select: 'participation_id',
    filters: { snapshot_id: `eq.${snapshot.id}` },
    order: 'position_index.asc',
    limit: 5000,
  });
  const ids = entryRows.map((e) => e.participation_id);
  const canonical = await buildCanonicalEligibleList(ids);
  if (canonical.sha256 !== snapshot.sha256_hash) throw new Error(t('errors.COMMITMENT_INVALID'));
  if (canonical.sha256 !== commitment.list_hash) throw new Error(t('errors.COMMITMENT_INVALID'));

  let beacon;
  if (comp.mode === 'DEMO') {
    const randomness = await sha256Hex(`ARACS-DEMO-${comp.id}-${commitment.beacon_round}`);
    beacon = { round: commitment.beacon_round, randomness, signature: randomness, source: 'DEMO_TEST_BEACON', fetchedAt: new Date().toISOString() };
  } else {
    beacon = await fetchDrandBeacon(commitment.beacon_round, {
      relayUrl: DEFAULT_DRAND_CONFIG.relayUrl,
      chainHash: commitment.beacon_chain_hash,
    });
    const sig = await verifyDrandBeaconSignature(beacon, commitment.beacon_public_key, commitment.beacon_scheme_id);
    if (!sig.valid) throw new Error(t('errors.RANDOMNESS_VERIFICATION_FAILED'));
  }
  if (beacon.round !== commitment.beacon_round) throw new Error(t('errors.COMMITMENT_INVALID'));

  const calc = await calculateDeterministicWinner({
    competitionId: comp.id,
    algorithmVersion: commitment.algorithm_version,
    listHash: canonical.sha256,
    beaconRandomness: beacon.randomness,
    eligibleIds: canonical.ids,
  });
  const proof = {
    version: '1.0.0',
    mode: comp.mode,
    competitionId: comp.id,
    competitionCode: comp.code,
    algorithmVersion: commitment.algorithm_version,
    eligibleList: {
      snapshotId: snapshot.id,
      lockedAt: snapshot.locked_at,
      count: canonical.count,
      canonicalJson: canonical.canonicalJson,
      sha256: canonical.sha256,
      ids: canonical.ids,
    },
    commitment: commitment,
    beacon,
    result: {
      executedAt: new Date().toISOString(),
      winnerParticipationId: calc.winnerParticipationId,
      winningIndex: calc.winningIndex,
      eligibleCount: calc.eligibleCount,
      selectionDigest: calc.selectionDigest,
      rejectionCounter: calc.rejectionCounter,
      canonicalInput: calc.canonicalInput,
    },
  };
  await db.rpc('draw_record_result', { p_competition_id: comp.id, p_proof: proof });
}

async function renderSettings() {
  const comp = await getCompetition();
  const s = comp?.settings || {};
  const dateField = (id, label, value) => `<div class="field"><label for="${id}">${esc(label)}</label><input class="input" id="${id}" name="${id}" type="datetime-local" dir="ltr" value="${esc((value || '').slice(0, 16))}"></div>`;
  const statuses = ['DRAFT', 'TEASER', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'UNDER_REVIEW', 'APPEALS_OPEN', 'ELIGIBLE_LIST_LOCKED', 'DRAW_COMMITTED', 'DRAW_COMPLETED', 'COMPLETED'];
  return `<form id="settings-form" class="card stack" style="gap:1.25rem">
    <h2 class="fw-bold text-navy">${esc(t('administration.settings.datesHeading'))}</h2>
    <div class="grid grid-2" style="gap:1rem">
      ${dateField('teaser_date', t('administration.settings.teaserDate'), s.teaser_date)}
      ${dateField('launch_date', t('administration.settings.launchDate'), s.launch_date)}
      ${dateField('registration_open_at', t('administration.settings.registrationOpenAt'), s.registration_open_at)}
      ${dateField('registration_close_at', t('administration.settings.registrationCloseAt'), s.registration_close_at)}
      ${dateField('review_start_at', t('administration.settings.reviewStartAt'), s.review_start_at)}
      ${dateField('appeal_deadline_at', t('administration.settings.appealDeadlineAt'), s.appeal_deadline_at)}
      ${dateField('draw_at', t('administration.settings.drawAt'), s.draw_at)}
      <div class="field"><label for="competition_status">${esc(t('administration.settings.statusHeading'))}</label>
        <select class="input" id="competition_status" name="competition_status">${statuses.map((v) => `<option value="${v}" ${comp?.status === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    </div>
    <label class="checkbox-row"><input type="checkbox" id="schedule_confirmed" name="schedule_confirmed" ${s.schedule_confirmed ? 'checked' : ''}><span>${esc(t('administration.settings.scheduleConfirmed'))}</span></label>
    <button type="submit" class="btn btn-primary" style="align-self:flex-start">${icon('save', 15)} ${esc(t('common.save'))}</button>
  </form>`;
}

async function renderStaff() {
  const rows = await db.select('profiles', {
    select: 'id,full_name,email,is_active,mfa_enabled,user_roles(roles(name))',
    order: 'created_at.desc',
  }).catch(() => []);
  return `<div class="stack" style="gap:1.25rem">
    <form id="staff-invite-form" class="card stack" style="gap:1rem">
      <h2 class="fw-bold text-navy">${esc(t('administration.staff.createStaff'))}</h2>
      <div class="grid grid-3" style="gap:1rem">
        <div class="field"><label for="inv-email">${esc(t('authentication.email'))}</label><input class="input" id="inv-email" type="email" dir="ltr" required></div>
        <div class="field"><label for="inv-role">${esc(t('administration.staff.role'))}</label><select class="input" id="inv-role">
          <option value="REVIEWER">${esc(t('administration.staff.roles.REVIEWER'))}</option>
          <option value="ADMIN">${esc(t('administration.staff.roles.ADMIN'))}</option>
          <option value="SUPER_ADMIN">${esc(t('administration.staff.roles.SUPER_ADMIN'))}</option>
        </select></div>
        <div class="row" style="align-items:end"><button type="submit" class="btn btn-primary">${esc(t('common.save'))}</button></div>
      </div>
    </form>
    <div class="data-table-wrap"><table class="data-table"><thead><tr>
      <th>${esc(t('authentication.fullName'))}</th><th>${esc(t('authentication.email'))}</th><th>${esc(t('administration.staff.role'))}</th>
      <th>${esc(t('common.status'))}</th><th>MFA</th><th>${esc(t('common.actions'))}</th>
    </tr></thead><tbody>${rows.map((r) => `<tr>
      <td>${esc(r.full_name || '—')}</td><td class="text-xs">${esc(r.email || '')}</td>
      <td>${esc((r.user_roles || []).map((ur) => ur.roles?.name).filter(Boolean).join(', ') || 'PARTICIPANT')}</td>
      <td>${r.is_active ? esc(t('administration.staff.active')) : esc(t('administration.staff.inactive'))}</td>
      <td>${r.mfa_enabled ? esc(t('common.yes')) : esc(t('common.no'))}</td>
      <td><button type="button" class="btn btn-ghost btn-sm" data-toggle-staff="${esc(r.id)}" data-active="${r.is_active}">${esc(t('administration.staff.toggleStatus'))}</button></td>
    </tr>`).join('')}</tbody></table></div>
  </div>`;
}

async function renderAuditLogs() {
  const logs = await db.select('audit_log', {
    select: 'sequence_number,event_type,actor_id,entity_type,entity_id,entry_hash,timestamp_iso',
    order: 'sequence_number.desc',
    limit: 200,
  }).catch(() => []);
  return `<div class="stack" style="gap:1rem">
    <div class="row-between"><h2 class="fw-bold text-navy">${esc(t('administration.auditLogs.heading'))}</h2>
      <button type="button" class="btn btn-outline btn-sm" id="verify-chain">${icon('shield', 14)} ${esc(t('administration.auditLogs.verifyChain'))}</button></div>
    <div class="data-table-wrap"><table class="data-table"><thead><tr>
      <th>${esc(t('administration.auditLogs.sequence'))}</th><th>${esc(t('administration.auditLogs.eventType'))}</th>
      <th>${esc(t('administration.auditLogs.actor'))}</th><th>${esc(t('administration.auditLogs.entity'))}</th>
      <th>${esc(t('administration.auditLogs.entryHash'))}</th><th>${esc(t('common.date'))}</th>
    </tr></thead><tbody>${logs.map((l) => `<tr>
      <td class="tech-id">${l.sequence_number}</td><td>${esc(l.event_type)}</td><td class="text-xs tech-mono">${esc(l.actor_id || 'SYSTEM')}</td>
      <td>${esc(l.entity_type)}:${esc(l.entity_id || '')}</td><td class="tech-mono text-xs">${esc(l.entry_hash?.slice(0, 20))}…</td>
      <td class="text-xs">${esc(formatDate(l.timestamp_iso))}</td>
    </tr>`).join('') || `<tr><td colspan="6" class="text-center muted">${esc(t('common.noResults'))}</td></tr>`}</tbody></table></div>
  </div>`;
}
