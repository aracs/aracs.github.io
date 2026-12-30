import { db, auth } from './supabase.js';

const cache = {
  competition: undefined,
  profile: undefined,
};

export function clearCache(key) {
  if (key) delete cache[key];
  else cache.competition = undefined;
}

export async function getCompetition(force = false) {
  if (!force && cache.competition !== undefined) return cache.competition;
  try {
    const comp = await db.select('competitions', {
      filters: { is_active: 'eq.true' },
      order: 'created_at.desc',
      limit: 1,
      single: true,
    });
    if (!comp) { cache.competition = null; return null; }
    const settings = await db.select('competition_settings', {
      filters: { competition_id: `eq.${comp.id}` },
      single: true,
    });
    cache.competition = { ...comp, settings: settings || null };
    return cache.competition;
  } catch {
    return null;
  }
}

export async function getStatistics(comp) {
  const c = comp || await getCompetition();
  if (!c) return { mode: 'PRODUCTION', status: 'UPCOMING', totalRegistered: 0, totalEligible: 0, totalRejected: 0, wilayasRepresented: 0 };
  const [apps, participants, snap] = await Promise.all([
    db.select('applications', { select: 'id,status', filters: { competition_id: `eq.${c.id}` } }).catch(() => []),
    db.select('participants', { select: 'wilaya_code' }).catch(() => []),
    db.select('eligible_list_snapshots', {
      select: 'entry_count,is_locked,type,sha256_hash,canonical_json,algorithm_version,published_at,locked_at',
      filters: { competition_id: `eq.${c.id}` },
      order: 'is_locked.desc,published_at.desc',
      limit: 1,
      single: true,
    }).catch(() => null),
  ]);
  const eligibleStatuses = new Set(['ELIGIBLE', 'FINAL_ELIGIBILITY_CONFIRMED', 'SELECTED_WINNER']);
  const rejectedStatuses = new Set(['NOT_ELIGIBLE', 'NOT_SELECTED']);
  return {
    mode: c.mode,
    status: c.status,
    totalRegistered: apps.length,
    totalEligible: apps.filter((a) => eligibleStatuses.has(a.status)).length,
    totalRejected: apps.filter((a) => rejectedStatuses.has(a.status)).length,
    wilayasRepresented: new Set(participants.map((p) => p.wilaya_code).filter(Boolean)).size,
    snapshot: snap,
  };
}

export async function getRules(comp) {
  const c = comp || await getCompetition();
  if (!c) return null;
  return db.select('competition_rules_versions', {
    filters: { competition_id: `eq.${c.id}`, approved: 'eq.true' },
    order: 'published_at.desc',
    limit: 1,
    single: true,
  }).catch(() => null);
}

export async function getTimeline(comp) {
  const c = comp || await getCompetition();
  const s = c?.settings || {};
  const milestones = [
    { key: 'competition.phaseTeaser', date: s.teaser_date },
    { key: 'competition.phaseLaunch', date: s.launch_date },
    { key: 'competition.phaseRegOpen', date: s.registration_open_at },
    { key: 'competition.phaseRegClose', date: s.registration_close_at },
    { key: 'competition.phaseReview', date: s.review_start_at },
    { key: 'appeals.title', date: s.appeal_deadline_at },
    { key: 'competition.phaseDraw', date: s.draw_at },
  ];
  return {
    timezone: s.timezone || 'Africa/Algiers',
    scheduleConfirmed: Boolean(s.schedule_confirmed),
    status: c?.status || 'UPCOMING',
    milestones,
  };
}

export async function getDrawStatus(comp) {
  const c = comp || await getCompetition();
  if (!c) return { competitionStatus: 'UPCOMING', mode: 'PRODUCTION', eligibleList: null, commitment: null, result: null };
  const [eligibleList, commitment, result] = await Promise.all([
    db.select('eligible_list_snapshots', {
      select: 'id,sha256_hash,entry_count,is_locked,type,locked_at,published_at',
      filters: { competition_id: `eq.${c.id}` },
      order: 'is_locked.desc,published_at.desc',
      limit: 1,
      single: true,
    }).catch(() => null),
    db.select('draw_commitments', { filters: { competition_id: `eq.${c.id}` }, single: true }).catch(() => null),
    db.select('draw_results', { filters: { competition_id: `eq.${c.id}` }, single: true }).catch(() => null),
  ]);
  return { competitionStatus: c.status, mode: c.mode, eligibleList, commitment, result };
}

export async function getProfile(force = false) {
  if (!force && cache.profile !== undefined) return cache.profile;
  const sbUser = await auth.getUser().catch(() => null);
  if (!sbUser) { cache.profile = null; return null; }
  const [profile, roleRows, pref] = await Promise.all([
    db.select('profiles', { filters: { id: `eq.${sbUser.id}` }, single: true }).catch(() => null),
    db.select('user_roles', { select: 'roles(name)', filters: { user_id: `eq.${sbUser.id}` } }).catch(() => []),
    db.select('user_preferences', { filters: { user_id: `eq.${sbUser.id}` }, single: true }).catch(() => null),
  ]);
  const roles = (roleRows || []).map((r) => r.roles?.name).filter(Boolean);
  cache.profile = {
    id: sbUser.id,
    email: profile?.email || sbUser.email || '',
    fullName: profile?.full_name || sbUser.user_metadata?.full_name || '',
    phone: profile?.phone || sbUser.user_metadata?.phone || '',
    isActive: profile?.is_active !== false,
    emailVerified: Boolean(profile?.email_verified || sbUser.email_confirmed_at),
    mfaEnabled: Boolean(profile?.mfa_enabled),
    locale: pref?.locale || sbUser.user_metadata?.locale || 'ar',
    roles: roles.length ? roles : ['PARTICIPANT'],
  };
  return cache.profile;
}

export function hasRole(user, ...roles) {
  if (!user) return false;
  return roles.some((r) => user.roles.includes(r));
}

export async function getMyApplication(userId) {
  if (!userId) return null;
  const app = await db.select('applications', {
    select: 'id,competition_id,participant_id,participation_id,entry_type,status,social_status,comment_url,rejection_reason_code,submitted_at,team_id',
    filters: { participant_id: `eq.${userId}` },
    order: 'submitted_at.desc',
    limit: 1,
    single: true,
  }).catch(() => null);
  if (!app) return null;

  const [participant, project, evidence, appeals, decision] = await Promise.all([
    db.select('participants', { filters: { id: `eq.${app.participant_id}` }, single: true }).catch(() => null),
    db.select('projects', { filters: { application_id: `eq.${app.id}` }, single: true }).catch(() => null),
    db.select('participation_evidence', {
      select: 'id,file_upload_id,type,notes,created_at,file_uploads(original_name,mime_type,size_bytes,storage_key)',
      filters: { application_id: `eq.${app.id}` },
      order: 'created_at.desc',
    }).catch(() => []),
    db.select('appeals', { filters: { application_id: `eq.${app.id}` }, order: 'submitted_at.desc' }).catch(() => []),
    db.select('eligibility_decisions', { filters: { application_id: `eq.${app.id}` }, single: true }).catch(() => null),
  ]);
  return { ...app, participant, project, evidence: evidence || [], appeals: appeals || [], decision };
}

export async function getNotifications(userId) {
  if (!userId) return [];
  return db.select('notifications', {
    filters: { user_id: `eq.${userId}` },
    order: 'created_at.desc',
    limit: 50,
  }).catch(() => []);
}
