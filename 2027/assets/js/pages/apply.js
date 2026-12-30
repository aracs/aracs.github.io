import { ALGERIAN_WILAYAS, EVIDENCE_TYPES, MAX_UPLOAD_BYTES, PARTICIPANT_TYPES, PROJECT_CATEGORIES, PROJECT_STAGES, SOCIAL_PLATFORMS } from '../config.js';
import { generateParticipationId } from '../core/crypto.js';
import { getLocale, t } from '../core/i18n.js';
import { navigate, refreshShellProfile } from '../core/router.js';
import { db, storage } from '../core/supabase.js';
import { clearCache, getCompetition, getMyApplication, getProfile } from '../core/state.js';
import { downloadFile, esc, formatDate, icon, toast } from '../core/ui.js';

const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);
const STEP_KEYS = ['step1', 'step2', 'step3', 'step4', 'step5'];
let step = 1;
let state = null;

function wilayaOptions(selected = '') {
  const locale = getLocale();
  return `<option value="">${esc(t('registration.selectWilaya'))}</option>` + ALGERIAN_WILAYAS.map(([code, ar, en]) =>
    `<option value="${code}" ${selected === code ? 'selected' : ''}>${esc(code)} — ${esc(locale === 'ar' ? ar : en)}</option>`).join('');
}
function options(values, prefix, selected = '', empty = false) {
  return (empty ? `<option value="">—</option>` : '') + values.map((v) =>
    `<option value="${v}" ${selected === v ? 'selected' : ''}>${esc(t(`${prefix}.${v}`))}</option>`).join('');
}
function field(id, label, input, extra = '') {
  return `<div class="field" ${extra}><label for="${id}">${esc(label)}</label>${input}</div>`;
}
function textInput(id, placeholder = '', attrs = '') {
  return `<input class="input" id="${id}" ${attrs} placeholder="${esc(placeholder)}">`;
}
function evidenceSlot(name, label, accept = 'image/png,image/jpeg,image/webp,application/pdf') {
  return `<div class="file-box" data-slot="${name}">
    <label class="row" style="cursor:pointer;gap:.5rem;width:100%">
      ${icon('upload', 16)} <span class="text-sm fw-bold text-navy">${esc(label)}</span>
      <input type="file" data-file="${name}" accept="${accept}" hidden>
    </label>
    <span class="text-xs muted" data-file-name>${esc(t('registration.uploadHint'))}</span>
  </div>`;
}

function stepMarkup(s, app) {
  if (s === 1) return `<div class="stack" style="gap:1rem">
    <div class="grid grid-2" style="gap:1rem">
      ${field('fullName', t('registration.fullName'), textInput('fullName', '', `required value="${esc(state.fullName || '')}"`))}
      ${field('wilaya', t('registration.wilaya'), `<select class="input" id="wilaya" required>${wilayaOptions(state.wilaya)}</select>`)}
    </div>
    <div class="grid grid-2" style="gap:1rem">
      ${field('email', t('registration.email'), textInput('email', 'name@example.com', `type="email" dir="ltr" required value="${esc(state.email || '')}"`))}
      ${field('phone', t('registration.phone'), textInput('phone', '+213...', `type="tel" dir="ltr" value="${esc(state.phone || '')}"`))}
    </div>
    <div class="grid grid-2" style="gap:1rem">
      ${field('participantType', t('registration.participantType'), `<select class="input" id="participantType" required>${options(PARTICIPANT_TYPES, 'registration.participantTypes', state.participantType, true)}</select>`)}
      ${field('entryType', t('registration.entryType'), `<select class="input" id="entryType" required>
        <option value="INDIVIDUAL" ${(state.entryType || 'INDIVIDUAL') === 'INDIVIDUAL' ? 'selected' : ''}>${esc(t('registration.individual'))}</option>
        <option value="TEAM" ${state.entryType === 'TEAM' ? 'selected' : ''}>${esc(t('registration.team'))}</option>
      </select>`)}
    </div>
    <div id="team-fields" ${state.entryType === 'TEAM' ? '' : 'hidden'} class="stack" style="gap:1rem">
      ${field('teamName', t('registration.teamName'), textInput('teamName', '', `value="${esc(state.teamName || '')}"`))}
      ${field('authorizedRepresentative', t('registration.authorizedRepresentative'), `<input type="checkbox" id="authorizedRepresentative" ${state.authorizedRepresentative ? 'checked' : ''}>`)}
      <div class="stack" style="gap:.7rem"><div class="row-between"><strong class="text-sm text-navy">${esc(t('registration.teamMembers'))}</strong>
        <button type="button" class="btn btn-outline btn-sm" id="add-member">${icon('plus', 14)} ${esc(t('registration.addMember'))}</button></div>
        <div id="team-members-list">${(state.teamMembers || []).map((m, i) => memberRow(m, i)).join('')}</div>
      </div>
    </div>
  </div>`;

  if (s === 2) return `<div class="stack" style="gap:1.25rem">
    <div class="grid grid-2" style="gap:1rem">
      ${field('socialPlatform', t('registration.socialPlatform'), `<select class="input" id="socialPlatform">${options(SOCIAL_PLATFORMS, 'registration.platforms', state.socialPlatform, true)}</select>`)}
      ${field('socialUsername', t('registration.socialUsername'), textInput('socialUsername', '@username', `dir="ltr" value="${esc(state.socialUsername || '')}"`))}
    </div>
    <div class="grid grid-2" style="gap:1rem">
      ${field('socialProfileUrl', t('registration.socialProfileUrl'), textInput('socialProfileUrl', 'https://...', `type="url" dir="ltr" value="${esc(state.socialProfileUrl || '')}"`))}
      ${field('commentUrl', t('registration.commentUrl'), textInput('commentUrl', 'https://...', `type="url" dir="ltr" value="${esc(state.commentUrl || '')}"`))}
    </div>
    <div class="alert alert-info text-xs">${esc(t('registration.privacyAccountNote'))}</div>
    <div class="stack" style="gap:.6rem">
      ${['taskFollow', 'taskLike', 'taskTag', 'taskStory', 'taskMention'].map((k) =>
        `<label class="checkbox-row"><input type="checkbox" data-task="${k}" ${state[k] ? 'checked' : ''}><span>${esc(t(`registration.${k}`))}</span></label>`).join('')}
    </div>
    <div class="grid grid-2" style="gap:1rem">
      ${evidenceSlot('COMMENT_SCREENSHOT', t('registration.uploadCommentScreenshot'))}
      ${evidenceSlot('STORY_SCREENSHOT', t('registration.uploadStoryScreenshot'))}
    </div>
    ${evidenceSlot('ADDITIONAL_EVIDENCE', t('registration.uploadAdditional'))}
    <p class="text-xs muted">${esc(t('registration.manualVerificationNote'))}</p>
  </div>`;

  if (s === 3) return `<div class="stack" style="gap:1rem">
    <div class="grid grid-2" style="gap:1rem">
      ${field('projectName', t('registration.projectName'), textInput('projectName', '', `required value="${esc(state.projectName || '')}"`))}
      ${field('projectCategory', t('registration.projectCategory'), `<select class="input" id="projectCategory" required>${options(PROJECT_CATEGORIES, 'registration.categories', state.projectCategory, true)}</select>`)}
    </div>
    ${field('shortDescription', t('registration.shortDescription'), `<textarea class="input" id="shortDescription" rows="2" required>${esc(state.shortDescription || '')}</textarea>`)}
    ${field('problemStatement', t('registration.problemStatement'), `<textarea class="input" id="problemStatement" rows="3" required>${esc(state.problemStatement || '')}</textarea>`)}
    ${field('proposedSolution', t('registration.proposedSolution'), `<textarea class="input" id="proposedSolution" rows="3" required>${esc(state.proposedSolution || '')}</textarea>`)}
    <div class="grid grid-2" style="gap:1rem">
      ${field('targetAudience', t('registration.targetAudience'), textInput('targetAudience', '', `required value="${esc(state.targetAudience || '')}"`))}
      ${field('projectStage', t('registration.projectStage'), `<select class="input" id="projectStage" required>${options(PROJECT_STAGES, 'registration.stages', state.projectStage, true)}</select>`)}
    </div>
    ${field('expectedImpact', t('registration.expectedImpact'), `<textarea class="input" id="expectedImpact" rows="2">${esc(state.expectedImpact || '')}</textarea>`)}
    ${field('requiredFeatures', t('registration.requiredFeatures'), `<textarea class="input" id="requiredFeatures" rows="2">${esc(state.requiredFeatures || '')}</textarea>`)}
    ${field('applicationReason', t('registration.applicationReason'), `<textarea class="input" id="applicationReason" rows="2">${esc(state.applicationReason || '')}</textarea>`)}
    ${evidenceSlot('PROJECT_DOCUMENT', t('registration.uploadProjectDoc'))}
  </div>`;

  if (s === 4) return `<div class="stack" style="gap:1.25rem">
    <h2 class="fw-bold text-navy">${esc(t('registration.reviewHeading'))}</h2>
    <div class="grid grid-2" style="gap:.8rem">
      ${reviewRow(t('registration.fullName'), state.fullName)}
      ${reviewRow(t('registration.wilaya'), state.wilaya)}
      ${reviewRow(t('registration.email'), state.email)}
      ${reviewRow(t('registration.participantType'), state.participantType ? t(`registration.participantTypes.${state.participantType}`) : '')}
      ${reviewRow(t('registration.entryType'), state.entryType ? t(`registration.${state.entryType.toLowerCase()}`) : '')}
      ${reviewRow(t('registration.projectName'), state.projectName)}
      ${reviewRow(t('registration.projectCategory'), state.projectCategory ? t(`registration.categories.${state.projectCategory}`) : '')}
      ${reviewRow(t('registration.socialPlatform'), state.socialPlatform ? t(`registration.platforms.${state.socialPlatform}`) : '')}
    </div>
    <div class="stack" style="gap:.6rem">
      ${['declarationOwnership', 'declarationAccuracy', 'declarationRules', 'declarationPrivacy', 'declarationOneEntry'].map((k) =>
        `<label class="checkbox-row"><input type="checkbox" id="${k}" ${state[k] ? 'checked' : ''}><span>${esc(t(`registration.${k}`))}</span></label>`).join('')}
    </div>
  </div>`;

  const pid = app?.participation_id || state.participationId || '';
  return `<div class="stack" style="align-items:center;gap:1.25rem;text-align:center;padding:1.5rem 0">
    <span style="color:var(--aracs-emerald)">${icon('check', 56)}</span>
    <h2 class="page-title">${esc(t('registration.successTitle'))}</h2>
    <p class="muted">${esc(t('registration.successSubtitle'))}</p>
    <div class="card-navy" style="padding:1.5rem 2.5rem;border-bottom:4px solid var(--aracs-teal)">
      <div class="text-xs muted">${esc(t('registration.yourParticipationId'))}</div>
      <div class="winner-id-box tech-id" style="font-size:1.6rem">${esc(pid)}</div>
    </div>
    <p class="text-xs muted">${esc(t('registration.submittedAt'))}: ${esc(formatDate(app?.submitted_at || state.submittedAt))}</p>
    <div class="card stack text-start" style="width:100%;max-width:34rem;gap:.6rem">
      <h3 class="fw-bold text-navy">${esc(t('registration.nextStepsTitle'))}</h3>
      <p class="text-sm">1. ${esc(t('registration.nextSteps1'))}</p>
      <p class="text-sm">2. ${esc(t('registration.nextSteps2'))}</p>
      <p class="text-sm">3. ${esc(t('registration.nextSteps3'))}</p>
    </div>
    <div class="row">
      <button type="button" class="btn btn-outline" id="download-receipt">${icon('download', 15)} ${esc(t('registration.downloadReceipt'))}</button>
      <a class="btn btn-primary" href="#/dashboard">${esc(t('registration.goToDashboard'))}</a>
    </div>
  </div>`;
}

function reviewRow(label, value) {
  return `<div class="row-between" style="padding:.55rem .8rem;background:var(--aracs-surface);border:1px solid var(--aracs-border);border-radius:.5rem;gap:.5rem">
    <span class="text-xs muted">${esc(label)}</span><strong class="text-sm text-navy text-end">${esc(value || '—')}</strong></div>`;
}
function memberRow(member = {}, index = 0) {
  return `<div class="grid grid-3" style="gap:.5rem" data-member="${index}">
    <input class="input" data-member-name placeholder="${esc(t('registration.memberName'))}" value="${esc(member.fullName || '')}">
    <input class="input" data-member-email type="email" dir="ltr" placeholder="${esc(t('registration.memberEmail'))}" value="${esc(member.email || '')}">
    <div class="row" style="gap:.4rem"><input class="input" data-member-role placeholder="${esc(t('registration.memberRole'))}" value="${esc(member.role || '')}">
      <button type="button" class="btn btn-ghost btn-sm" data-remove-member="${index}" aria-label="${esc(t('registration.removeMember'))}">${icon('trash', 14)}</button></div>
  </div>`;
}

export const applyPage = {
  title: () => t('registration.title'),
  async render() {
    const profile = await getProfile();
    const [comp, existing] = await Promise.all([getCompetition(), getMyApplication(profile?.id)]);
    if (!profile) {
      return `<div class="container section"><div class="card text-center stack" style="align-items:center;padding:3rem">
        <h1 class="page-title">${esc(t('registration.title'))}</h1>
        <p class="muted">${esc(t('errors.UNAUTHORIZED'))}</p>
        <a class="btn btn-primary" href="#/login">${esc(t('navigation.login'))}</a>
      </div></div>`;
    }
    if (existing) {
      return `<div class="container section"><div class="card text-center stack" style="align-items:center;padding:3rem">
        <span style="color:var(--aracs-teal)">${icon('check', 44)}</span>
        <h1 class="page-title">${esc(t('registration.alreadySubmitted'))}</h1>
        <p class="tech-id fw-bold text-navy">${esc(existing.participation_id)}</p>
        <a class="btn btn-primary" href="#/dashboard">${esc(t('registration.goToDashboard'))}</a>
      </div></div>`;
    }
    if (comp?.status && !['REGISTRATION_OPEN', 'TEASER', 'DRAFT'].includes(comp.status)) {
      return `<div class="container section"><div class="card text-center stack" style="align-items:center;padding:3rem">
        <h1 class="page-title">${esc(t('registration.registrationClosedNotice'))}</h1>
        <a class="btn btn-outline" href="#/timeline">${esc(t('navigation.timeline'))}</a>
      </div></div>`;
    }
    step = 1;
    state = {
      fullName: profile.fullName || '',
      email: profile.email || '',
      phone: profile.phone || '',
      entryType: 'INDIVIDUAL',
      teamMembers: [],
      files: {},
    };
    return `<div class="container section stack" style="gap:1.5rem">
      <div class="page-head">
        <div><h1 class="page-title">${esc(t('registration.title'))}</h1><p class="page-subtitle">${esc(t('registration.subtitle'))}</p></div>
      </div>
      <div class="stepper" id="apply-stepper">${STEP_KEYS.map((k, i) => `<div class="step-item ${i === 0 ? 'active' : ''}" data-step="${i + 1}"><span class="step-num">${i + 1}</span><span>${esc(t(`registration.${k}`))}</span></div>`).join('')}</div>
      <div class="card stack" style="gap:1.5rem;padding:2rem">
        <div id="apply-step-body">${stepMarkup(1)}</div>
        <div class="row-between" id="apply-actions" style="border-top:1px solid var(--aracs-border);padding-top:1.25rem">
          <button type="button" class="btn btn-outline" id="apply-back" hidden>${esc(t('common.back'))}</button>
          <button type="button" class="btn btn-primary" id="apply-next">${esc(t('common.next'))} ${icon('arrow', 15)}</button>
        </div>
      </div>
    </div>`;
  },
  mount(root) {
    const body = root.querySelector('#apply-step-body');
    const actions = root.querySelector('#apply-actions');
    const back = root.querySelector('#apply-back');
    const next = root.querySelector('#apply-next');
    if (!body || !back || !next) return;

    function paint() {
      body.innerHTML = stepMarkup(step, state);
      const stepper = root.querySelector('#apply-stepper');
      stepper.querySelectorAll('.step-item').forEach((el) => {
        const n = Number(el.dataset.step);
        el.classList.toggle('active', n === step);
        el.classList.toggle('done', n < step);
      });
      back.hidden = step <= 1 || step === 5;
      next.hidden = step === 5;
      next.innerHTML = step === 4
        ? `${icon('check', 15)} ${esc(t('registration.submitApplication'))}`
        : `${esc(t('common.next'))} ${icon('arrow', 15)}`;
      bindStep();
    }

    function collect() {
      const val = (id) => body.querySelector(`#${id}`)?.value?.trim() ?? '';
      const chk = (id) => Boolean(body.querySelector(`#${id}`)?.checked);
      if (step === 1) {
        Object.assign(state, {
          fullName: val('fullName'), wilaya: val('wilaya'), email: val('email'), phone: val('phone'),
          participantType: val('participantType'), entryType: val('entryType'),
          teamName: val('teamName'), authorizedRepresentative: chk('authorizedRepresentative'),
          teamMembers: Array.from(body.querySelectorAll('[data-member]')).map((r) => ({
            fullName: r.querySelector('[data-member-name]').value.trim(),
            email: r.querySelector('[data-member-email]').value.trim(),
            role: r.querySelector('[data-member-role]').value.trim(),
          })).filter((m) => m.fullName),
        });
      } else if (step === 2) {
        Object.assign(state, {
          socialPlatform: val('socialPlatform'), socialUsername: val('socialUsername'),
          socialProfileUrl: val('socialProfileUrl'), commentUrl: val('commentUrl'),
        });
        body.querySelectorAll('[data-task]').forEach((el) => { state[el.dataset.task] = el.checked; });
      } else if (step === 3) {
        Object.assign(state, {
          projectName: val('projectName'), projectCategory: val('projectCategory'),
          shortDescription: val('shortDescription'), problemStatement: val('problemStatement'),
          proposedSolution: val('proposedSolution'), targetAudience: val('targetAudience'),
          expectedImpact: val('expectedImpact'), requiredFeatures: val('requiredFeatures'),
          projectStage: val('projectStage'), applicationReason: val('applicationReason'),
        });
      } else if (step === 4) {
        ['declarationOwnership', 'declarationAccuracy', 'declarationRules', 'declarationPrivacy', 'declarationOneEntry']
          .forEach((k) => { state[k] = chk(k); });
      }
    }

    function validate() {
      const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      const urlOk = (v) => !v || /^https?:\/\/.+/.test(v);
      if (step === 1) {
        if (!state.fullName || !state.wilaya || !state.email || !state.participantType)
          throw new Error(t('validation.required'));
        if (!emailOk(state.email)) throw new Error(t('validation.invalidEmail'));
        if (state.entryType === 'TEAM' && !state.teamName) throw new Error(t('validation.teamNameRequired'));
      } else if (step === 2) {
        if (state.socialProfileUrl && !urlOk(state.socialProfileUrl)) throw new Error(t('validation.invalidUrl'));
        if (state.commentUrl && !urlOk(state.commentUrl)) throw new Error(t('validation.invalidUrl'));
      } else if (step === 3) {
        if (!state.projectName || !state.projectCategory || !state.shortDescription || !state.problemStatement ||
            !state.proposedSolution || !state.targetAudience || !state.projectStage)
          throw new Error(t('validation.required'));
      } else if (step === 4) {
        if (!state.declarationOwnership) throw new Error(t('validation.mustDeclareOwnership'));
        if (!state.declarationRules) throw new Error(t('validation.mustAcceptRules'));
        if (!state.declarationPrivacy) throw new Error(t('validation.mustAcceptPrivacy'));
      }
    }

    function bindStep() {
      if (step === 1) {
        const entry = body.querySelector('#entryType');
        entry?.addEventListener('change', () => {
          state.entryType = entry.value;
          body.querySelector('#team-fields').hidden = entry.value !== 'TEAM';
        });
        body.querySelector('#add-member')?.addEventListener('click', () => {
          collect();
          state.teamMembers.push({});
          body.querySelector('#team-members-list').innerHTML = state.teamMembers.map((m, i) => memberRow(m, i)).join('');
          bindMemberRemove();
        });
        bindMemberRemove();
      }
      body.querySelectorAll('[data-file]').forEach((input) => {
        input.addEventListener('change', () => {
          const slot = input.closest('[data-slot]');
          const file = input.files?.[0];
          const label = slot.querySelector('[data-file-name]');
          if (!file) { label.textContent = t('registration.uploadHint'); return; }
          if (!ALLOWED_MIME.has(file.type)) { toast(t('errors.INVALID_FILE_TYPE'), 'error'); input.value = ''; return; }
          if (file.size > MAX_UPLOAD_BYTES) { toast(t('errors.FILE_TOO_LARGE'), 'error'); input.value = ''; return; }
          state.files[input.dataset.file] = file;
          label.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`;
        });
      });
    }
    function bindMemberRemove() {
      body.querySelectorAll('[data-remove-member]').forEach((btn) => btn.addEventListener('click', () => {
        collect();
        state.teamMembers.splice(Number(btn.dataset.removeMember), 1);
        body.querySelector('#team-members-list').innerHTML = state.teamMembers.map((m, i) => memberRow(m, i)).join('');
        bindMemberRemove();
      }));
    }

    const onBack = () => { collect(); if (step > 1) { step--; paint(); } };
    const onNext = async () => {
      collect();
      try {
        validate();
      } catch (err) { toast(err.message, 'error'); return; }
      if (step < 4) { step++; paint(); return; }
      next.disabled = true;
      try {
        const app = await submitApplication(profile);
        state.participationId = app.participation_id;
        state.submittedAt = app.submitted_at;
        state.savedApp = app;
        step = 5;
        paint();
        toast(t('registration.successTitle'), 'success');
        await refreshShellProfile();
      } catch (err) {
        toast(err.message || t('errors.INTERNAL_ERROR'), 'error');
      } finally {
        next.disabled = false;
      }
    };

    const onReceiptClick = () => {
      const pid = state.participationId || '';
      const lines = [
        'ARACS FairDraw — New Year Challenge 2027',
        `${t('registration.yourParticipationId')}: ${pid}`,
        `${t('registration.fullName')}: ${state.fullName}`,
        `${t('registration.email')}: ${state.email}`,
        `${t('registration.projectName')}: ${state.projectName}`,
        `${t('registration.submittedAt')}: ${state.submittedAt}`,
        `URL: ${location.origin}${location.pathname}#/dashboard`,
      ];
      downloadFile(`ARACS-receipt-${pid}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
    };
    root.addEventListener('click', (e) => { if (e.target.closest('#download-receipt')) onReceiptClick(); });
    back.addEventListener('click', onBack);
    next.addEventListener('click', onNext);
    return () => {
      back.removeEventListener('click', onBack);
      next.removeEventListener('click', onNext);
    };
  },
};

async function submitApplication(profile) {
  const comp = await getCompetition(true);
  if (!comp) throw new Error(t('errors.REGISTRATION_CLOSED'));
  const userId = profile?.id || (await getProfile())?.id;
  if (!userId) throw new Error(t('errors.UNAUTHORIZED'));

  const files = [];
  for (const [type, file] of Object.entries(state.files || {})) {
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const key = `${userId}/${crypto.randomUUID()}.${ext}`;
    await storage.upload(key, file, file.type);
    const upload = await db.insert('file_uploads', {
      owner_id: userId,
      original_name: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      storage_key: `private/${key}`,
    });
    files.push({ type, file_upload_id: upload[0].id });
  }

  let teamId = null;
  if (state.entryType === 'TEAM') {
    const team = await db.insert('teams', {
      competition_id: comp.id,
      created_by: userId,
      name: state.teamName,
    });
    teamId = team[0].id;
    if (state.teamMembers.length) {
      await db.insert('team_members', state.teamMembers.map((m) => ({
        team_id: teamId, full_name: m.fullName, email: m.email, role: m.role,
      })));
    }
  }

  await db.upsert('participants', {
    id: userId,
    participant_type: state.participantType,
    wilaya_code: state.wilaya,
    full_name: state.fullName,
    email: state.email,
    phone: state.phone,
    team_id: teamId,
  }, { onConflict: 'id' });

  const participationId = generateParticipationId();
  const app = await db.insert('applications', {
    competition_id: comp.id,
    participant_id: userId,
    team_id: teamId,
    participation_id: participationId,
    entry_type: state.entryType,
    status: 'SUBMITTED',
    social_status: 'PENDING',
    comment_url: state.commentUrl || null,
    declarations: {
      ownership: state.declarationOwnership,
      accuracy: state.declarationAccuracy,
      rules: state.declarationRules,
      privacy: state.declarationPrivacy,
      oneEntry: state.declarationOneEntry,
    },
  });
  const applicationId = app[0].id;

  await db.insert('projects', {
    application_id: applicationId,
    name: state.projectName,
    category: state.projectCategory,
    short_description: state.shortDescription,
    problem_statement: state.problemStatement,
    proposed_solution: state.proposedSolution,
    target_audience: state.targetAudience,
    expected_impact: state.expectedImpact || null,
    required_features: state.requiredFeatures || null,
    project_stage: state.projectStage,
    application_reason: state.applicationReason || null,
  });

  if (state.socialPlatform || state.socialUsername || state.socialProfileUrl) {
    await db.insert('social_accounts', [{
      participant_id: userId,
      application_id: applicationId,
      platform: state.socialPlatform || null,
      username: state.socialUsername || null,
      profile_url: state.socialProfileUrl || null,
    }]);
  }
  if (files.length) {
    await db.insert('participation_evidence', files.map((f) => ({
      application_id: applicationId,
      file_upload_id: f.file_upload_id,
      type: EVIDENCE_TYPES.includes(f.type) ? f.type : 'ADDITIONAL_EVIDENCE',
      notes: JSON.stringify({
        tasks: Object.fromEntries(['taskFollow', 'taskLike', 'taskTag', 'taskStory', 'taskMention'].map((k) => [k, Boolean(state[k])])),
      }),
    })));
  }
  clearCache();
  return app[0];
}
