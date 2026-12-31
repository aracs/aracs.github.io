import { MAX_UPLOAD_BYTES } from '../config.js';
import { getLocale, setLocale, t } from '../core/i18n.js';
import { db, storage } from '../core/supabase.js';
import { clearCache, getMyApplication, getNotifications, getProfile, hasRole } from '../core/state.js';
import { copyText, esc, formatDate, icon, statusBadge, toast } from '../core/ui.js';

export const dashboardPage = {
  title: () => t('participant.title'),
  async render() {
    const profile = await getProfile();
    if (!profile) {
      return `<div class="container section"><div class="card text-center stack" style="align-items:center;padding:3rem">
        <h1 class="page-title">${esc(t('participant.title'))}</h1>
        <p class="muted">${esc(t('errors.UNAUTHORIZED'))}</p>
        <a class="btn btn-primary" href="#/login">${esc(t('navigation.login'))}</a>
      </div></div>`;
    }
    const [app, notifications] = await Promise.all([getMyApplication(profile.id), getNotifications(profile.id)]);
    if (!app) {
      return `<div class="container section"><div class="card text-center stack" style="align-items:center;padding:3rem">
        <span style="color:var(--aracs-teal)">${icon('layers', 48)}</span>
        <h1 class="page-title">${esc(t('participant.noApplicationTitle'))}</h1>
        <p class="muted">${esc(t('participant.noApplicationBody'))}</p>
        <a class="btn btn-primary" href="#/apply">${icon('plus', 15)} ${esc(t('participant.startApplication'))}</a>
      </div></div>`;
    }

    const p = app.participant || {};
    const proj = app.project || {};
    const decision = app.decision || null;
    const evidence = app.evidence || [];
    const openAppeal = (app.appeals || []).find((a) => ['SUBMITTED', 'UNDER_REVIEW'].includes(a.status));
    const statusLabel = (code) => t(`participant.statuses.${code}`) === `participant.statuses.${code}` ? code : t(`participant.statuses.${code}`);

    return `<div class="container section stack" style="gap:1.75rem">
      <div class="page-head">
        <div>
          <h1 class="page-title">${esc(t('participant.title'))}</h1>
          <p class="page-subtitle">${esc(t('participant.subtitle'))}</p>
        </div>
        <div class="row">
          ${hasRole(profile, 'ADMIN', 'SUPER_ADMIN') || hasRole(profile, 'REVIEWER') ? `<a class="btn btn-outline" href="#/staff">${icon('shield', 15)} ${esc(t('navigation.adminDashboard'))}</a>` : ''}
          <button type="button" class="btn btn-ghost" data-action="logout">${icon('logout', 15)} ${esc(t('navigation.logout'))}</button>
        </div>
      </div>

      <div class="card-navy row-between" style="flex-wrap:wrap;gap:1rem">
        <div class="stack" style="gap:.3rem">
          <span class="text-xs muted">${esc(t('participant.participationId'))}</span>
          <strong class="tech-id" style="font-size:1.6rem;color:#fff">${esc(app.participation_id)}</strong>
          <span class="text-xs muted">${esc(t('registration.submittedAt'))}: ${esc(formatDate(app.submitted_at))}</span>
        </div>
        <div class="row" style="gap:.5rem">
          ${statusBadge(app.status, statusLabel(app.status), true)}
          <button type="button" class="btn btn-ghost-light btn-sm" data-copy-pid>${icon('copy', 14)} ${esc(t('common.copy'))}</button>
          <a class="btn btn-ghost-light btn-sm" href="#/eligible?search=${encodeURIComponent(app.participation_id)}">${esc(t('participant.viewPublicList'))}</a>
        </div>
      </div>

      ${app.status === 'ADDITIONAL_INFO_REQUIRED' ? `<div class="alert alert-amber stack" style="gap:.4rem">
        <strong>${icon('bell', 15)} ${esc(t('participant.correctionRequest'))}</strong>
        <span>${esc(decision?.notes || t('participant.correctionNote'))}</span>
      </div>` : ''}

      <div class="grid grid-2" style="gap:1.5rem">
        <div class="card stack" style="gap:.8rem">
          <h2 class="fw-bold text-navy">${esc(t('participant.overviewCard'))}</h2>
          ${row(t('participant.applicationStatus'), statusBadge(app.status, statusLabel(app.status)))}
          ${row(t('participant.socialStatus'), statusBadge(app.social_status || 'PENDING', app.social_status || 'PENDING'))}
          ${row(t('participant.eligibilityStatus'), decision ? statusBadge(decision.status, statusLabel(decision.status)) : statusBadge('PENDING', 'PENDING'))}
          ${row(t('registration.fullName'), p.full_name || profile.fullName)}
          ${row(t('registration.wilaya'), p.wilaya_code || '—')}
          ${row(t('registration.email'), p.email || profile.email)}
          ${row(t('registration.phone'), p.phone || '—')}
          ${row(t('common.status'), hasRole(profile, 'ADMIN', 'SUPER_ADMIN') ? 'ADMIN' : hasRole(profile, 'REVIEWER') ? 'REVIEWER' : 'PARTICIPANT', true)}
        </div>
        <div class="card stack" style="gap:.8rem">
          <h2 class="fw-bold text-navy">${esc(t('participant.projectDetails'))}</h2>
          ${row(t('registration.projectName'), proj.name)}
          ${row(t('registration.projectCategory'), proj.category ? t(`registration.categories.${proj.category}`) : '')}
          ${row(t('registration.projectStage'), proj.project_stage ? t(`registration.stages.${proj.project_stage}`) : '')}
          ${row(t('registration.shortDescription'), proj.short_description)}
          ${row(t('registration.problemStatement'), proj.problem_statement)}
          ${row(t('registration.proposedSolution'), proj.proposed_solution)}
          ${row(t('registration.targetAudience'), proj.target_audience)}
        </div>
      </div>

      <div class="card stack" style="gap:1rem">
        <div class="row-between"><h2 class="fw-bold text-navy">${esc(t('participant.uploadedEvidence'))}</h2>
          <label class="btn btn-outline btn-sm" style="cursor:pointer">${icon('upload', 14)} ${esc(t('participant.uploadMoreEvidence'))}
            <input type="file" id="extra-evidence" accept="image/png,image/jpeg,image/webp,application/pdf" hidden>
          </label>
        </div>
        ${!evidence.length ? `<p class="text-sm muted">${esc(t('common.noResults'))}</p>`
          : `<div class="grid grid-2" style="gap:.7rem">${evidence.map((e) => `<div class="row-between" style="padding:.6rem .9rem;background:var(--aracs-surface);border:1px solid var(--aracs-border);border-radius:.55rem">
              <span class="text-sm text-navy">${esc(t(`eligibility.evidenceTypes.${e.type}`) === `eligibility.evidenceTypes.${e.type}` ? e.type : t(`eligibility.evidenceTypes.${e.type}`))}
                <span class="text-xs muted">• ${esc(e.file_uploads?.original_name || '')}</span></span>
              ${e.file_uploads?.storage_key ? `<button type="button" class="btn btn-ghost btn-sm" data-view-file="${esc(e.file_uploads.storage_key)}">${icon('external', 14)}</button>` : ''}
            </div>`).join('')}</div>`}
      </div>

      <div class="grid grid-2" style="gap:1.5rem">
        <div class="card stack" style="gap:1rem">
          <div class="row-between"><h2 class="fw-bold text-navy">${esc(t('participant.notificationsTitle'))}</h2>
            <button type="button" class="btn btn-ghost btn-sm" data-mark-read>${esc(t('notifications.markAllRead'))}</button></div>
          ${!notifications.length ? `<p class="text-sm muted">${esc(t('participant.noNotifications'))}</p>`
            : `<div class="stack" style="gap:.6rem">${notifications.slice(0, 10).map((n) => `<div class="alert ${n.read_at ? 'alert-surface' : 'alert-info'}" style="margin:0">
                <div class="row-between"><strong class="text-sm">${esc(n.title || n.kind || '')}</strong><span class="text-xs muted">${esc(formatDate(n.created_at))}</span></div>
                ${n.body ? `<p class="text-xs" style="margin-top:.3rem">${esc(n.body)}</p>` : ''}
              </div>`).join('')}</div>`}
        </div>

        <div class="card stack" style="gap:1rem">
          <h2 class="fw-bold text-navy">${esc(t('appeals.title'))}</h2>
          <p class="text-xs muted">${esc(t('appeals.subtitle'))}</p>
          ${openAppeal
            ? `<div class="alert alert-amber">${statusBadge(openAppeal.status, t(`appeals.statuses.${openAppeal.status}`))} <span class="text-sm">${esc(openAppeal.reason)}</span></div>`
            : `<form id="appeal-form" class="stack" style="gap:.8rem">
                <div class="field"><label for="appeal-reason">${esc(t('appeals.reasonLabel'))}</label>
                  <textarea class="input" id="appeal-reason" rows="4" required minlength="20" placeholder="${esc(t('appeals.reasonPlaceholder'))}"></textarea></div>
                <button type="submit" class="btn btn-primary">${icon('send', 15)} ${esc(t('appeals.submitButton'))}</button>
              </form>`}
          ${(app.appeals || []).filter((a) => a.status !== 'SUBMITTED' && a.status !== 'UNDER_REVIEW').length
            ? `<div class="stack" style="gap:.5rem">${app.appeals.filter((a) => a.resolution_notes).map((a) => `<div class="alert alert-surface text-xs">
                <strong>${esc(t('appeals.resolutionNotes'))}:</strong> ${esc(a.resolution_notes)}
              </div>`).join('')}</div>` : ''}
        </div>
      </div>

      <div class="card stack" style="gap:.8rem">
        <h2 class="fw-bold text-navy">${esc(t('participant.title'))}</h2>
        <form id="profile-form" class="grid grid-2" style="gap:1rem">
          <div class="field"><label for="pf-name">${esc(t('authentication.fullName'))}</label>
            <input class="input" id="pf-name" value="${esc(profile.fullName)}" required></div>
          <div class="field"><label for="pf-phone">${esc(t('authentication.phone'))}</label>
            <input class="input" id="pf-phone" dir="ltr" value="${esc(profile.phone)}"></div>
          <div class="field"><label for="pf-locale">${esc(t('common.languageArabic'))} / ${esc(t('common.languageEnglish'))}</label>
            <select class="input" id="pf-locale">
              <option value="ar" ${getLocale() === 'ar' ? 'selected' : ''}>العربية</option>
              <option value="en" ${getLocale() === 'en' ? 'selected' : ''}>English</option>
            </select></div>
          <div class="row" style="align-items:end"><button type="submit" class="btn btn-primary">${icon('save', 15)} ${esc(t('common.save'))}</button></div>
        </form>
      </div>
    </div>`;
  },
  mount(root) {
    root.querySelector('[data-copy-pid]')?.addEventListener('click', () => copyText(root.querySelector('.card-navy .tech-id')?.textContent || ''));
    root.querySelectorAll('[data-view-file]').forEach((btn) => btn.addEventListener('click', async () => {
      try { window.open(await storage.signedUrl(btn.dataset.viewFile, 120), '_blank', 'noopener'); }
      catch { toast(t('errors.NOT_FOUND'), 'error'); }
    }));
    root.querySelector('[data-mark-read]')?.addEventListener('click', async () => {
      const profile = await getProfile();
      if (!profile) return;
      const unread = (await getNotifications(profile.id)).filter((n) => !n.read_at);
      if (!unread.length) return;
      await db.update('notifications', { read_at: new Date().toISOString() }, { id: `in.(${unread.map((n) => n.id).join(',')})` });
      toast(t('common.saved'), 'success');
      location.reload();
    });
    root.querySelector('#appeal-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const profile = await getProfile();
      const app = await getMyApplication(profile?.id);
      if (!app) return;
      try {
        await db.insert('appeals', {
          application_id: app.id,
          participant_id: profile.id,
          reason: root.querySelector('#appeal-reason').value.trim(),
          status: 'SUBMITTED',
        });
        toast(t('appeals.submittedSuccess'), 'success');
        location.reload();
      } catch (err) { toast(err.message || t('errors.INTERNAL_ERROR'), 'error'); }
    });
    root.querySelector('#profile-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const profile = await getProfile();
      if (!profile) return;
      try {
        await db.update('profiles', {
          full_name: root.querySelector('#pf-name').value.trim(),
          phone: root.querySelector('#pf-phone').value.trim(),
        }, { id: `eq.${profile.id}` });
        setLocale(root.querySelector('#pf-locale').value);
        clearCache('profile');
        toast(t('common.saved'), 'success');
      } catch (err) { toast(err.message || t('errors.INTERNAL_ERROR'), 'error'); }
    });
  },
};

function row(label, value, mono = false) {
  return `<div class="row-between" style="padding:.45rem 0;border-bottom:1px solid var(--aracs-border);gap:.75rem">
    <span class="text-xs muted">${esc(label)}</span>
    <span class="text-sm text-navy text-end ${mono ? 'tech-id' : ''}" style="max-width:65%">${value && typeof value === 'object' ? value : esc(value || '—')}</span>
  </div>`;
}
