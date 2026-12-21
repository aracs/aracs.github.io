-- YouDeserve (أنت تستحق) - Supabase setup
-- Run this in Supabase SQL Editor.

-- 1) Activity log table (used by the admin dashboard)
create table if not exists public.activity_logs (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  actor_email text,
  actor_id uuid,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb
);

create index if not exists activity_logs_created_at_idx on public.activity_logs (created_at desc);
create index if not exists activity_logs_actor_email_idx on public.activity_logs (actor_email);

alter table public.activity_logs enable row level security;

-- Allow only authenticated users to read/insert logs.
-- (If you want to restrict to specific admins, replace `auth.role() = 'authenticated'`
-- with an email allowlist check using auth.jwt()->>'email'.)
drop policy if exists "activity_logs_select_authenticated" on public.activity_logs;
create policy "activity_logs_select_authenticated"
  on public.activity_logs for select
  to authenticated
  using (true);

drop policy if exists "activity_logs_insert_authenticated" on public.activity_logs;
create policy "activity_logs_insert_authenticated"
  on public.activity_logs for insert
  to authenticated
  with check (true);

-- 2) Admin notes column on registrations (used by dashboard "ملاحظات الإدارة")
-- Safe to run even if the column already exists.
alter table public.registrations
  add column if not exists admin_notes text;

-- 3) (Recommended) Restrict dashboard data access to authenticated users.
-- NOTE: Your public site needs to INSERT into `registrations` and `quiz_submissions`.
-- Adjust these policies to match your existing schema/policies.

-- Example: allow anonymous inserts (public form) but only authenticated reads/updates/deletes.
-- Uncomment/adapt if needed.

-- REGISTRATIONS
-- alter table public.registrations enable row level security;
-- drop policy if exists "registrations_public_insert" on public.registrations;
-- create policy "registrations_public_insert" on public.registrations
--   for insert to anon with check (true);
-- drop policy if exists "registrations_auth_read" on public.registrations;
-- create policy "registrations_auth_read" on public.registrations
--   for select to authenticated using (true);
-- drop policy if exists "registrations_auth_update" on public.registrations;
-- create policy "registrations_auth_update" on public.registrations
--   for update to authenticated using (true) with check (true);
-- drop policy if exists "registrations_auth_delete" on public.registrations;
-- create policy "registrations_auth_delete" on public.registrations
--   for delete to authenticated using (true);

-- QUIZ SUBMISSIONS
-- alter table public.quiz_submissions enable row level security;
-- drop policy if exists "quiz_public_insert" on public.quiz_submissions;
-- create policy "quiz_public_insert" on public.quiz_submissions
--   for insert to anon with check (true);
-- drop policy if exists "quiz_auth_read" on public.quiz_submissions;
-- create policy "quiz_auth_read" on public.quiz_submissions
--   for select to authenticated using (true);
-- drop policy if exists "quiz_auth_delete" on public.quiz_submissions;
-- create policy "quiz_auth_delete" on public.quiz_submissions
--   for delete to authenticated using (true);

-- 4) Create admin users
-- Do this in Supabase Dashboard (not SQL): Authentication > Users > Add user
-- Then (optionally) list their emails in assets/js/config.js -> adminEmails.
