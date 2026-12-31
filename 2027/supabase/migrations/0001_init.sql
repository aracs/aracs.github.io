-- ARACS FairDraw — Supabase Free PostgreSQL schema, RLS, storage, RPCs and seed
-- Compatible with static GitHub Pages frontend at https://aracs.github.io/NewYear/

create extension if not exists pgcrypto;

-- ---------- Helpers ----------
create or replace function public.sha256_hex(p_input text)
returns text language sql immutable
set search_path = public, extensions
as $$ select encode(digest(coalesce(p_input, ''), 'sha256'), 'hex'); $$;

create or replace function public.auth_uid()
returns uuid language sql stable
as $$ select auth.uid(); $$;

create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid() and r.name in ('ADMIN', 'SUPER_ADMIN')
  );
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid() and r.name in ('ADMIN', 'SUPER_ADMIN', 'REVIEWER')
  );
$$;

create or replace function public.iso_now()
returns text language sql stable
as $$ select to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'); $$;

-- ---------- Tables ----------
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name in ('PARTICIPANT', 'REVIEWER', 'ADMIN', 'SUPER_ADMIN')),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  is_active boolean not null default true,
  email_verified boolean not null default false,
  mfa_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, role_id)
);

create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  locale text not null default 'ar' check (locale in ('ar', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  mode text not null default 'PRODUCTION' check (mode in ('PRODUCTION', 'DEMO')),
  status text not null default 'DRAFT' check (status in (
    'DRAFT', 'TEASER', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'UNDER_REVIEW',
    'APPEALS_OPEN', 'ELIGIBLE_LIST_LOCKED', 'DRAW_COMMITTED', 'DRAW_COMPLETED',
    'COMPLETED', 'ARCHIVED'
  )),
  is_active boolean not null default false,
  algorithm_version text not null default 'ARACS-FAIRDRAW-SHA256-RS-V1',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competition_settings (
  competition_id uuid primary key references public.competitions(id) on delete cascade,
  timezone text not null default 'Africa/Algiers',
  teaser_date timestamptz,
  launch_date timestamptz,
  registration_open_at timestamptz,
  registration_close_at timestamptz,
  review_start_at timestamptz,
  appeal_deadline_at timestamptz,
  draw_at timestamptz,
  schedule_confirmed boolean not null default false,
  social_links jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competition_rules_versions (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  version integer not null,
  language text not null check (language in ('ar', 'en')),
  content text not null default '',
  rules_json jsonb not null default '{}'::jsonb,
  approved boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (competition_id, version, language)
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  created_by uuid not null references public.profiles(id),
  name text not null,
  created_at timestamptz not null default now(),
  unique (competition_id, name)
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  full_name text not null,
  email text,
  role text,
  created_at timestamptz not null default now()
);

create table if not exists public.participants (
  id uuid primary key references public.profiles(id) on delete cascade,
  participant_type text not null check (participant_type in ('STUDENT', 'ENTREPRENEUR', 'DEVELOPER', 'DESIGNER', 'RESEARCHER', 'INNOVATOR', 'OTHER')),
  wilaya_code text not null,
  full_name text not null,
  email text not null,
  phone text,
  team_id uuid references public.teams(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  team_id uuid references public.teams(id),
  participation_id text not null unique,
  entry_type text not null check (entry_type in ('INDIVIDUAL', 'TEAM')),
  status text not null default 'SUBMITTED' check (status in (
    'SUBMITTED', 'UNDER_REVIEW', 'ADDITIONAL_INFO_REQUIRED', 'ELIGIBLE', 'NOT_ELIGIBLE',
    'APPEAL_SUBMITTED', 'APPEAL_UNDER_REVIEW', 'FINAL_ELIGIBILITY_CONFIRMED',
    'SELECTED_WINNER', 'NOT_SELECTED'
  )),
  social_status text not null default 'PENDING' check (social_status in ('PENDING', 'VERIFIED', 'REJECTED', 'NEEDS_INFO')),
  rejection_reason_code text,
  comment_url text,
  declarations jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications(id) on delete cascade,
  name text not null,
  category text not null,
  short_description text not null,
  problem_statement text not null,
  proposed_solution text not null,
  target_audience text not null,
  expected_impact text,
  required_features text,
  project_stage text not null,
  application_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  application_id uuid not null references public.applications(id) on delete cascade,
  platform text,
  username text,
  profile_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.file_uploads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  application_id uuid references public.applications(id) on delete set null,
  original_name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  storage_key text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.participation_evidence (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  file_upload_id uuid not null references public.file_uploads(id) on delete cascade,
  type text not null check (type in (
    'COMMENT_SCREENSHOT', 'STORY_SCREENSHOT', 'FOLLOW_SCREENSHOT',
    'LIKE_SCREENSHOT', 'ADDITIONAL_EVIDENCE', 'PROJECT_DOCUMENT', 'PROJECT_SKETCH'
  )),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.eligibility_decisions (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications(id) on delete cascade,
  status text not null,
  rejection_reason_code text,
  reviewer_id uuid references public.profiles(id),
  notes text,
  decided_at timestamptz not null default now()
);

create table if not exists public.appeals (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  participant_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  status text not null default 'SUBMITTED' check (status in ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED')),
  resolution_notes text,
  reviewer_id uuid references public.profiles(id),
  submitted_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.eligible_list_snapshots (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  type text not null check (type in ('PRELIMINARY', 'FINAL')),
  entry_count integer not null default 0,
  canonical_json text not null default '[]',
  sha256_hash text not null default '',
  algorithm_version text not null default 'ARACS-FAIRDRAW-SHA256-RS-V1',
  is_locked boolean not null default false,
  published_at timestamptz not null default now(),
  locked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.eligible_list_entries (
  id uuid primary key default gen_random_uuid(),
  snapshot_id uuid not null references public.eligible_list_snapshots(id) on delete cascade,
  participation_id text not null,
  position_index integer not null,
  application_id uuid references public.applications(id) on delete set null,
  unique (snapshot_id, position_index),
  unique (snapshot_id, participation_id)
);

create table if not exists public.draw_commitments (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null unique references public.competitions(id) on delete cascade,
  beacon_network text not null,
  beacon_chain_hash text not null,
  beacon_public_key text not null,
  beacon_scheme_id text not null,
  beacon_round bigint not null,
  expected_round_time timestamptz not null,
  list_hash text not null,
  algorithm_version text not null,
  fallback_policy text not null default 'HALT_AND_RETRY_NEXT_ROUND',
  independent_witness_url text not null,
  independent_witness_receipt jsonb,
  committed_at timestamptz not null default now()
);

create table if not exists public.draw_results (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null unique references public.competitions(id) on delete cascade,
  winner_participation_id text not null,
  winning_index integer not null,
  eligible_count integer not null,
  selection_digest text not null,
  rejection_counter integer not null default 0,
  canonical_input text not null,
  beacon_round bigint not null,
  beacon_randomness text not null,
  beacon_signature text not null,
  beacon_source text not null,
  algorithm_version text not null,
  executed_at timestamptz not null default now()
);

create table if not exists public.verification_proofs (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  draw_result_id uuid not null unique references public.draw_results(id) on delete cascade,
  proof_json jsonb not null,
  proof_sha256 text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  sequence_number bigint not null unique,
  competition_id uuid references public.competitions(id) on delete set null,
  event_type text not null,
  actor_id text,
  entity_type text not null,
  entity_id text,
  timestamp_iso text not null,
  metadata_json text not null,
  previous_hash text not null,
  entry_hash text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  kind text not null default 'INFO',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- Indexes ----------
create index if not exists idx_applications_competition on public.applications(competition_id, submitted_at desc);
create index if not exists idx_applications_participant on public.applications(participant_id);
create index if not exists idx_applications_status on public.applications(competition_id, status);
create index if not exists idx_evidence_application on public.participation_evidence(application_id);
create index if not exists idx_appeals_application on public.appeals(application_id);
create index if not exists idx_appeals_status on public.appeals(status);
create index if not exists idx_eligible_entries_snapshot on public.eligible_list_entries(snapshot_id, position_index);
create index if not exists idx_snapshots_competition on public.eligible_list_snapshots(competition_id, is_locked desc, published_at desc);
create index if not exists idx_audit_sequence on public.audit_log(sequence_number);
create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

-- ---------- Audit append helper ----------
create or replace function public.append_audit_log(
  p_event_type text,
  p_entity_type text,
  p_entity_id text default null,
  p_metadata jsonb default '{}'::jsonb,
  p_competition_id uuid default null
)
returns text language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_seq bigint;
  v_prev text;
  v_actor text := coalesce(auth.uid()::text, 'SYSTEM');
  v_comp text := coalesce(p_competition_id::text, 'GLOBAL');
  v_entity text := coalesce(p_entity_id, 'NONE');
  v_ts text := public.iso_now();
  v_meta text := p_metadata::text;
  v_hash text;
begin
  select coalesce(max(sequence_number), 0) + 1 into v_seq from public.audit_log;
  select coalesce((select entry_hash from public.audit_log order by sequence_number desc limit 1), repeat('0', 64)) into v_prev;
  v_hash := public.sha256_hex(
    v_prev || '|' || v_seq::text || '|' || p_event_type || '|' || v_actor || '|' ||
    v_comp || '|' || p_entity_type || '|' || v_entity || '|' || v_ts || '|' || v_meta
  );
  insert into public.audit_log (
    sequence_number, competition_id, event_type, actor_id, entity_type,
    entity_id, timestamp_iso, metadata_json, previous_hash, entry_hash
  ) values (
    v_seq, p_competition_id, p_event_type, v_actor, p_entity_type,
    v_entity, v_ts, v_meta, v_prev, v_hash
  );
  return v_hash;
end;
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone, email_verified)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    new.raw_user_meta_data->>'phone',
    new.email_confirmed_at is not null
  ) on conflict (id) do nothing;
  insert into public.user_preferences (user_id, locale)
  values (new.id, coalesce(new.raw_user_meta_data->>'locale', 'ar'))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.roles enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.competitions enable row level security;
alter table public.competition_settings enable row level security;
alter table public.competition_rules_versions enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.participants enable row level security;
alter table public.applications enable row level security;
alter table public.projects enable row level security;
alter table public.social_accounts enable row level security;
alter table public.file_uploads enable row level security;
alter table public.participation_evidence enable row level security;
alter table public.eligibility_decisions enable row level security;
alter table public.appeals enable row level security;
alter table public.eligible_list_snapshots enable row level security;
alter table public.eligible_list_entries enable row level security;
alter table public.draw_commitments enable row level security;
alter table public.draw_results enable row level security;
alter table public.verification_proofs enable row level security;
alter table public.audit_log enable row level security;
alter table public.notifications enable row level security;

-- public read-only transparency tables
create policy "roles_public_read" on public.roles for select to anon, authenticated using (true);

create policy "competitions_public_read" on public.competitions for select to anon, authenticated using (true);
create policy "competitions_admin_write" on public.competitions for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "settings_public_read" on public.competition_settings for select to anon, authenticated using (true);
create policy "settings_admin_write" on public.competition_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "rules_public_read" on public.competition_rules_versions for select to anon, authenticated using (approved = true);
create policy "rules_admin_write" on public.competition_rules_versions for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "snapshots_public_read" on public.eligible_list_snapshots for select to anon, authenticated using (true);
create policy "entries_public_read" on public.eligible_list_entries for select to anon, authenticated using (exists (
  select 1 from public.eligible_list_snapshots s where s.id = snapshot_id and (s.is_locked = true or s.type = 'PRELIMINARY')
));
create policy "commitments_public_read" on public.draw_commitments for select to anon, authenticated using (true);
create policy "results_public_read" on public.draw_results for select to anon, authenticated using (true);
create policy "proofs_public_read" on public.verification_proofs for select to anon, authenticated using (true);
create policy "audit_public_read" on public.audit_log for select to anon, authenticated using (true);

-- profiles
create policy "profiles_own_read" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles_own_update" on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- roles / preferences
create policy "user_roles_own_read" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "user_prefs_own_all" on public.user_preferences for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- participant-owned records
create policy "participants_own_all" on public.participants for all to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

create policy "applications_own_read" on public.applications for select to authenticated
  using (participant_id = auth.uid() or public.is_staff());
create policy "applications_own_insert" on public.applications for insert to authenticated
  with check (
    participant_id = auth.uid()
    and exists (select 1 from public.competitions c where c.id = competition_id and c.is_active = true and c.status = 'REGISTRATION_OPEN')
    and not exists (select 1 from public.applications a where a.competition_id = competition_id and a.participant_id = auth.uid())
  );
create policy "applications_staff_update" on public.applications for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "projects_own_all" on public.projects for all to authenticated
  using (exists (select 1 from public.applications a where a.id = application_id and (a.participant_id = auth.uid() or public.is_staff())))
  with check (exists (select 1 from public.applications a where a.id = application_id and a.participant_id = auth.uid()));

create policy "social_own_all" on public.social_accounts for all to authenticated
  using (participant_id = auth.uid() or public.is_staff())
  with check (participant_id = auth.uid());

create policy "uploads_own_all" on public.file_uploads for all to authenticated
  using (owner_id = auth.uid() or public.is_staff())
  with check (owner_id = auth.uid());

create policy "evidence_own_all" on public.participation_evidence for all to authenticated
  using (exists (select 1 from public.applications a where a.id = application_id and (a.participant_id = auth.uid() or public.is_staff())))
  with check (exists (select 1 from public.applications a where a.id = application_id and a.participant_id = auth.uid()));

create policy "appeals_own_read_insert" on public.appeals for select to authenticated
  using (participant_id = auth.uid() or public.is_staff());
create policy "appeals_own_insert" on public.appeals for insert to authenticated
  with check (participant_id = auth.uid() and exists (
    select 1 from public.applications a where a.id = application_id and a.participant_id = auth.uid() and a.status in ('NOT_ELIGIBLE', 'ELIGIBLE')
  ));
create policy "appeals_staff_update" on public.appeals for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- staff-only tables
create policy "teams_staff_all" on public.teams for all to authenticated using (public.is_staff()) with check (public.is_admin());
create policy "team_members_staff_all" on public.team_members for all to authenticated using (public.is_staff()) with check (public.is_admin());
create policy "decisions_staff_all" on public.eligibility_decisions for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "snapshots_admin_write" on public.eligible_list_snapshots for insert to authenticated with check (public.is_admin());
create policy "snapshots_admin_update" on public.eligible_list_snapshots for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "entries_admin_insert" on public.eligible_list_entries for insert to authenticated with check (public.is_admin());
create policy "commitments_admin_insert" on public.draw_commitments for insert to authenticated with check (public.is_admin());
create policy "results_admin_insert" on public.draw_results for insert to authenticated with check (public.is_admin());
create policy "proofs_admin_insert" on public.verification_proofs for insert to authenticated with check (public.is_admin());
create policy "notifications_own_read" on public.notifications for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "notifications_own_update" on public.notifications for update to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('aracs-evidence', 'aracs-evidence', false, 3145728, array['image/png', 'image/jpeg', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists "evidence_owner_insert" on storage.objects;
create policy "evidence_owner_insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'aracs-evidence'
    and (storage.foldername(name))[1] = 'private'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "evidence_owner_read" on storage.objects;
create policy "evidence_owner_read" on storage.objects for select to authenticated
  using (bucket_id = 'aracs-evidence' and ((storage.foldername(name))[2] = auth.uid()::text or public.is_admin()));

drop policy if exists "evidence_owner_delete" on storage.objects;
create policy "evidence_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'aracs-evidence' and ((storage.foldername(name))[2] = auth.uid()::text or public.is_admin()));

-- ---------- Staff RPCs ----------
create or replace function public.record_eligibility_decision(
  p_application_id uuid,
  p_status text,
  p_rejection_reason_code text default null,
  p_notes text default null
) returns jsonb language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_app public.applications;
  v_status text := upper(p_status);
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  if v_status not in ('ELIGIBLE', 'NOT_ELIGIBLE', 'ADDITIONAL_INFO_REQUIRED', 'UNDER_REVIEW') then
    raise exception 'VALIDATION_ERROR';
  end if;
  select * into v_app from public.applications where id = p_application_id;
  if not found then raise exception 'NOT_FOUND'; end if;
  if exists (select 1 from public.eligible_list_snapshots s where s.competition_id = v_app.competition_id and s.is_locked = true) then
    raise exception 'LIST_ALREADY_LOCKED';
  end if;
  insert into public.eligibility_decisions (application_id, status, rejection_reason_code, reviewer_id, notes)
  values (p_application_id, v_status, p_rejection_reason_code, auth.uid(), p_notes)
  on conflict (application_id) do update set
    status = excluded.status, rejection_reason_code = excluded.rejection_reason_code,
    reviewer_id = excluded.reviewer_id, notes = excluded.notes, decided_at = now();
  update public.applications set status = v_status, rejection_reason_code = p_rejection_reason_code, updated_at = now()
  where id = p_application_id;
  perform public.append_audit_log('ELIGIBILITY_DECISION', 'application', p_application_id::text,
    jsonb_build_object('status', v_status, 'reason', p_rejection_reason_code), v_app.competition_id);
  return jsonb_build_object('applicationId', p_application_id, 'status', v_status);
end;
$$;

create or replace function public.resolve_appeal(
  p_appeal_id uuid,
  p_status text,
  p_notes text default null
) returns jsonb language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_appeal public.appeals;
  v_status text := upper(p_status);
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if v_status not in ('APPROVED', 'REJECTED') then raise exception 'VALIDATION_ERROR'; end if;
  select * into v_appeal from public.appeals where id = p_appeal_id;
  if not found then raise exception 'NOT_FOUND'; end if;
  update public.appeals set status = v_status, resolution_notes = p_notes, reviewer_id = auth.uid(), resolved_at = now()
  where id = p_appeal_id;
  if v_status = 'APPROVED' then
    update public.applications set status = 'ELIGIBLE', rejection_reason_code = null, updated_at = now()
    where id = v_appeal.application_id;
    insert into public.eligibility_decisions (application_id, status, reviewer_id, notes)
    values (v_appeal.application_id, 'ELIGIBLE', auth.uid(), coalesce(p_notes, 'Appeal approved'))
    on conflict (application_id) do update set status = 'ELIGIBLE', reviewer_id = excluded.reviewer_id, decided_at = now();
  end if;
  perform public.append_audit_log('APPEAL_' || v_status, 'appeal', p_appeal_id::text,
    jsonb_build_object('notes', p_notes), null);
  return jsonb_build_object('appealId', p_appeal_id, 'status', v_status);
end;
$$;

create or replace function public.assign_staff_role(p_email text, p_role text)
returns jsonb language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_user auth.users;
  v_role public.roles;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  select * into v_user from auth.users where lower(email) = lower(p_email);
  if not found then raise exception 'NOT_FOUND'; end if;
  select * into v_role from public.roles where name = upper(p_role) and name <> 'PARTICIPANT';
  if not found then raise exception 'VALIDATION_ERROR'; end if;
  insert into public.user_roles (user_id, role_id) values (v_user.id, v_role.id) on conflict do nothing;
  perform public.append_audit_log('STAFF_ROLE_ASSIGNED', 'user', v_user.id::text, jsonb_build_object('role', v_role.name), null);
  return jsonb_build_object('userId', v_user.id, 'role', v_role.name);
end;
$$;

create or replace function public.set_user_active(p_user_id uuid, p_is_active boolean)
returns jsonb language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  update public.profiles set is_active = p_is_active, updated_at = now() where id = p_user_id;
  perform public.append_audit_log('USER_STATUS_CHANGED', 'user', p_user_id::text, jsonb_build_object('isActive', p_is_active), null);
  return jsonb_build_object('userId', p_user_id, 'isActive', p_is_active);
end;
$$;

-- ---------- Draw RPCs ----------
create or replace function public.draw_build_snapshot(
  p_competition_id uuid,
  p_type text
) returns uuid language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_snapshot_id uuid := gen_random_uuid();
  v_canonical text;
  v_count integer;
  v_hash text;
  v_pos integer := 0;
  r record;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if exists (select 1 from public.eligible_list_snapshots where competition_id = p_competition_id and is_locked = true) then
    raise exception 'LIST_ALREADY_LOCKED';
  end if;
  select
    coalesce('[' || string_agg('"' || participation_id || '"', ',' order by participation_id collate "C") || ']', '[]'),
    count(*)::integer
  into v_canonical, v_count
  from public.applications
  where competition_id = p_competition_id
    and status in ('ELIGIBLE', 'FINAL_ELIGIBILITY_CONFIRMED', 'SELECTED_WINNER')
    and social_status = 'VERIFIED';
  if v_count = 0 then raise exception 'NO_ELIGIBLE_ENTRIES'; end if;
  v_hash := public.sha256_hex(v_canonical);
  insert into public.eligible_list_snapshots (id, competition_id, type, entry_count, canonical_json, sha256_hash, is_locked)
  values (v_snapshot_id, p_competition_id, p_type, v_count, v_canonical, v_hash, false);
  for r in
    select id, participation_id from public.applications
    where competition_id = p_competition_id
      and status in ('ELIGIBLE', 'FINAL_ELIGIBILITY_CONFIRMED', 'SELECTED_WINNER')
      and social_status = 'VERIFIED'
    order by participation_id collate "C"
  loop
    insert into public.eligible_list_entries (snapshot_id, participation_id, position_index, application_id)
    values (v_snapshot_id, r.participation_id, v_pos, r.id);
    v_pos := v_pos + 1;
  end loop;
  perform public.append_audit_log('SNAPSHOT_' || p_type || '_PUBLISHED', 'snapshot', v_snapshot_id::text,
    jsonb_build_object('count', v_count, 'sha256', v_hash), p_competition_id);
  return v_snapshot_id;
end;
$$;

create or replace function public.draw_publish_preliminary(p_competition_id uuid)
returns jsonb language sql security definer
as $$ select jsonb_build_object('snapshotId', public.draw_build_snapshot(p_competition_id, 'PRELIMINARY')); $$;

create or replace function public.draw_publish_final(p_competition_id uuid)
returns jsonb language sql security definer
as $$ select jsonb_build_object('snapshotId', public.draw_build_snapshot(p_competition_id, 'FINAL')); $$;

create or replace function public.draw_lock_list(p_competition_id uuid)
returns jsonb language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_snap public.eligible_list_snapshots;
  v_canonical text;
  v_count integer;
  v_hash text;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if exists (select 1 from public.eligible_list_snapshots where competition_id = p_competition_id and is_locked = true) then
    raise exception 'LIST_ALREADY_LOCKED';
  end if;
  select * into v_snap from public.eligible_list_snapshots
  where competition_id = p_competition_id order by published_at desc limit 1;
  if not found then raise exception 'LIST_NOT_LOCKED'; end if;
  select
    coalesce('[' || string_agg('"' || participation_id || '"', ',' order by position_index) || ']', '[]'),
    count(*)::integer
  into v_canonical, v_count from public.eligible_list_entries where snapshot_id = v_snap.id;
  if v_count = 0 then raise exception 'NO_ELIGIBLE_ENTRIES'; end if;
  v_hash := public.sha256_hex(v_canonical);
  update public.eligible_list_snapshots
  set canonical_json = v_canonical, sha256_hash = v_hash, entry_count = v_count,
      is_locked = true, locked_at = now()
  where id = v_snap.id;
  update public.competitions set status = 'ELIGIBLE_LIST_LOCKED', updated_at = now() where id = p_competition_id;
  perform public.append_audit_log('ELIGIBLE_LIST_LOCKED', 'snapshot', v_snap.id::text,
    jsonb_build_object('count', v_count, 'sha256', v_hash), p_competition_id);
  return jsonb_build_object('snapshotId', v_snap.id, 'sha256', v_hash, 'count', v_count);
end;
$$;

create or replace function public.draw_commit(p_competition_id uuid)
returns jsonb language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_snap public.eligible_list_snapshots;
  v_round bigint;
  v_expected timestamptz;
  v_url text;
  v_chain text := '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971';
  v_pubkey text := '83cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a';
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  select * into v_snap from public.eligible_list_snapshots
  where competition_id = p_competition_id and is_locked = true order by locked_at desc limit 1;
  if not found then raise exception 'LIST_NOT_LOCKED'; end if;
  if exists (select 1 from public.draw_commitments where competition_id = p_competition_id) then
    raise exception 'DRAW_ALREADY_COMMITTED';
  end if;
  v_round := ceil((extract(epoch from (now() + interval '30 seconds')) - 1692803367) / 3)::bigint + 1;
  v_expected := to_timestamp(1692803367 + (v_round - 1) * 3);
  v_url := 'https://api.drand.sh/' || v_chain || '/public/' || v_round::text;
  insert into public.draw_commitments (
    competition_id, beacon_network, beacon_chain_hash, beacon_public_key, beacon_scheme_id,
    beacon_round, expected_round_time, list_hash, algorithm_version, independent_witness_url,
    independent_witness_receipt
  ) values (
    p_competition_id, 'quicknet', v_chain, v_pubkey, 'bls-unchained-g1-rfc9380',
    v_round, v_expected, v_snap.sha256_hash, v_snap.algorithm_version, v_url,
    jsonb_build_object('source', 'drand-public-endpoint', 'url', v_url, 'committedAt', public.iso_now())
  );
  update public.competitions set status = 'DRAW_COMMITTED', updated_at = now() where id = p_competition_id;
  perform public.append_audit_log('DRAW_COMMITTED', 'commitment', p_competition_id::text,
    jsonb_build_object('round', v_round, 'listHash', v_snap.sha256_hash, 'expectedRoundTime', v_expected), p_competition_id);
  return jsonb_build_object('beaconRound', v_round, 'listHash', v_snap.sha256_hash, 'expectedRoundTime', v_expected);
end;
$$;

create or replace function public.draw_record_result(p_competition_id uuid, p_proof jsonb)
returns jsonb language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_snap public.eligible_list_snapshots;
  v_commit public.draw_commitments;
  v_canonical text;
  v_ids text[];
  v_n integer;
  v_counter integer;
  v_canon_input text;
  v_digest text;
  v_sample numeric;
  v_signed bigint;
  v_threshold numeric;
  v_index integer;
  v_winner text;
  v_randomness text;
  v_result_id uuid := gen_random_uuid();
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if exists (select 1 from public.draw_results where competition_id = p_competition_id) then
    raise exception 'DRAW_ALREADY_COMPLETED';
  end if;
  select * into v_snap from public.eligible_list_snapshots
  where competition_id = p_competition_id and is_locked = true order by locked_at desc limit 1;
  if not found then raise exception 'LIST_NOT_LOCKED'; end if;
  select * into v_commit from public.draw_commitments where competition_id = p_competition_id;
  if not found then raise exception 'DRAW_NOT_COMMITTED'; end if;
  if v_commit.list_hash <> v_snap.sha256_hash then raise exception 'COMMITMENT_INVALID'; end if;

  select
    coalesce('[' || string_agg('"' || participation_id || '"', ',' order by position_index) || ']', '[]'),
    coalesce(array_agg(participation_id order by position_index), '{}'),
    count(*)::integer
  into v_canonical, v_ids, v_n
  from public.eligible_list_entries where snapshot_id = v_snap.id;
  if v_n = 0 then raise exception 'NO_ELIGIBLE_ENTRIES'; end if;
  if v_canonical <> p_proof->'eligibleList'->>'canonicalJson' then raise exception 'LIST_HASH_MISMATCH'; end if;
  if lower(v_snap.sha256_hash) <> lower(p_proof->'eligibleList'->>'sha256') then raise exception 'LIST_HASH_MISMATCH'; end if;
  if v_commit.beacon_round <> (p_proof->'beacon'->>'round')::bigint then raise exception 'COMMITMENT_INVALID'; end if;
  if v_commit.algorithm_version <> p_proof->>'algorithmVersion' then raise exception 'COMMITMENT_INVALID'; end if;

  v_randomness := lower(p_proof->'beacon'->>'randomness');
  v_counter := (p_proof->'result'->>'rejectionCounter')::integer;
  if v_counter is null or v_counter < 0 or v_counter >= 10000 then raise exception 'REJECTION_SAMPLING_LIMIT_EXCEEDED'; end if;
  v_canon_input := 'ARACS-FAIRDRAW|' || v_commit.algorithm_version || '|' || p_competition_id::text ||
    '|' || lower(v_snap.sha256_hash) || '|' || v_randomness || '|' || v_counter::text;
  v_digest := public.sha256_hex(v_canon_input);
  if v_digest <> lower(p_proof->'result'->>'selectionDigest') then raise exception 'COMMITMENT_INVALID'; end if;
  v_signed := (('x' || substr(v_digest, 1, 16))::bit(64))::bigint;
  v_sample := case when v_signed < 0 then v_signed::numeric + 18446744073709551616::numeric else v_signed::numeric end;
  v_threshold := floor(18446744073709551616::numeric / v_n) * v_n;
  if v_sample >= v_threshold then raise exception 'REJECTION_SAMPLING_LIMIT_EXCEEDED'; end if;
  v_index := floor(mod(v_sample, v_n))::integer;
  v_winner := v_ids[v_index + 1];
  if v_index <> (p_proof->'result'->>'winningIndex')::integer or v_winner <> p_proof->'result'->>'winnerParticipationId' then
    raise exception 'COMMITMENT_INVALID';
  end if;

  insert into public.draw_results (
    id, competition_id, winner_participation_id, winning_index, eligible_count,
    selection_digest, rejection_counter, canonical_input, beacon_round,
    beacon_randomness, beacon_signature, beacon_source, algorithm_version, executed_at
  ) values (
    v_result_id, p_competition_id, v_winner, v_index, v_n,
    v_digest, v_counter, v_canon_input, v_commit.beacon_round,
    p_proof->'beacon'->>'randomness', p_proof->'beacon'->>'signature',
    p_proof->'beacon'->>'source', v_commit.algorithm_version, now()
  );
  insert into public.verification_proofs (competition_id, draw_result_id, proof_json, proof_sha256)
  values (p_competition_id, v_result_id, p_proof, public.sha256_hex(p_proof::text));
  update public.applications set status = 'NOT_SELECTED', updated_at = now()
  where competition_id = p_competition_id and participation_id <> v_winner and status in ('ELIGIBLE', 'FINAL_ELIGIBILITY_CONFIRMED');
  update public.applications set status = 'SELECTED_WINNER', updated_at = now()
  where competition_id = p_competition_id and participation_id = v_winner;
  update public.competitions set status = 'DRAW_COMPLETED', updated_at = now() where id = p_competition_id;
  perform public.append_audit_log('DRAW_EXECUTED', 'draw_result', v_result_id::text,
    jsonb_build_object('winner', v_winner, 'index', v_index, 'digest', v_digest, 'counter', v_counter), p_competition_id);
  return jsonb_build_object('resultId', v_result_id, 'winnerParticipationId', v_winner, 'winningIndex', v_index);
end;
$$;

create or replace function public.draw_publish_results(p_competition_id uuid)
returns jsonb language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if not exists (select 1 from public.draw_results where competition_id = p_competition_id) then
    raise exception 'DRAW_NOT_COMMITTED';
  end if;
  update public.competitions set status = 'COMPLETED', updated_at = now() where id = p_competition_id;
  perform public.append_audit_log('RESULTS_PUBLISHED', 'competition', p_competition_id::text, '{}'::jsonb, p_competition_id);
  return jsonb_build_object('status', 'COMPLETED');
end;
$$;

create or replace function public.draw_reset_demo(p_competition_id uuid)
returns jsonb language plpgsql security definer
set search_path = public, extensions
as $$
declare v_mode text;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  select mode into v_mode from public.competitions where id = p_competition_id;
  if v_mode is distinct from 'DEMO' then raise exception 'DEMO_ONLY_ACTION'; end if;
  delete from public.draw_results where competition_id = p_competition_id;
  delete from public.draw_commitments where competition_id = p_competition_id;
  delete from public.eligible_list_snapshots where competition_id = p_competition_id;
  update public.applications set status = 'ELIGIBLE' where competition_id = p_competition_id and status in ('NOT_SELECTED', 'SELECTED_WINNER');
  update public.competitions set status = 'REGISTRATION_OPEN', updated_at = now() where id = p_competition_id;
  perform public.append_audit_log('DEMO_DATA_RESET', 'competition', p_competition_id::text, '{}'::jsonb, p_competition_id);
  return jsonb_build_object('status', 'REGISTRATION_OPEN');
end;
$$;

-- ---------- Seed ----------
insert into public.roles (name) values ('PARTICIPANT'), ('REVIEWER'), ('ADMIN'), ('SUPER_ADMIN')
on conflict (name) do nothing;

insert into public.competitions (code, name, mode, status, is_active, algorithm_version)
values ('ARACS-NYC-2027', 'ARACS FairDraw — New Year Challenge 2027', 'PRODUCTION', 'REGISTRATION_OPEN', true, 'ARACS-FAIRDRAW-SHA256-RS-V1')
on conflict (code) do nothing;

insert into public.competition_settings (
  competition_id, timezone, teaser_date, launch_date, registration_open_at,
  registration_close_at, review_start_at, appeal_deadline_at, draw_at, schedule_confirmed
)
select
  c.id, 'Africa/Algiers', '2026-12-20T09:00:00+01:00', '2026-12-24T09:00:00+01:00',
  '2026-12-26T09:00:00+01:00', '2026-12-31T23:59:00+01:00', '2027-01-01T09:00:00+01:00',
  '2027-01-03T12:00:00+01:00', '2027-01-03T20:00:00+01:00', false
from public.competitions c where c.code = 'ARACS-NYC-2027'
on conflict (competition_id) do nothing;

insert into public.competition_rules_versions (competition_id, version, language, content, approved, published_at)
select c.id, 1, 'en', 'Official ARACS FairDraw New Year Challenge 2027 rules published at https://aracs.github.io/NewYear/#/rules', true, now()
from public.competitions c where c.code = 'ARACS-NYC-2027'
on conflict (competition_id, version, language) do nothing;

insert into public.competition_rules_versions (competition_id, version, language, content, approved, published_at)
select c.id, 1, 'ar', 'القواعد الرسمية لمسابقة ARACS FairDraw لتحدي العام الجديد 2027 منشورة على https://aracs.github.io/NewYear/#/rules', true, now()
from public.competitions c where c.code = 'ARACS-NYC-2027'
on conflict (competition_id, version, language) do nothing;
