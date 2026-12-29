-- Atelier | Run in the SQL editor of your Supabase project.
-- One portfolio per project. Existing site content is retained on subsequent runs.
begin;
create table if not exists public.atelier_editors (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.atelier_draft (
  id integer primary key default 1 check(id=1),
  revision uuid not null,
  document jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.atelier_history (
  revision uuid primary key,
  document jsonb not null,
  updated_at timestamptz not null default now(),
  published boolean not null
);
create table if not exists public.atelier_live (
  id integer primary key default 1 check(id=1),
  revision uuid not null,
  document jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.atelier_editors enable row level security;
alter table public.atelier_draft enable row level security;
alter table public.atelier_history enable row level security;
alter table public.atelier_live enable row level security;
revoke all on public.atelier_editors,public.atelier_draft,public.atelier_history,public.atelier_live from anon,authenticated,public;
grant select on public.atelier_editors,public.atelier_draft,public.atelier_history to authenticated;
grant select on public.atelier_live to anon,authenticated;
drop policy if exists atelier_own_access on public.atelier_editors;
create policy atelier_own_access on public.atelier_editors for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists atelier_private on public.atelier_draft;
create policy atelier_private on public.atelier_draft for select to authenticated using (exists(select from public.atelier_editors where user_id=(select auth.uid())));
drop policy if exists atelier_previous on public.atelier_history;
create policy atelier_previous on public.atelier_history for select to authenticated using (exists(select from public.atelier_editors where user_id=(select auth.uid())));
drop policy if exists atelier_public on public.atelier_live;
create policy atelier_public on public.atelier_live for select to anon,authenticated using (true);

-- One transaction checks the revision and advances draft, history and optional live edition.
create or replace function public.atelier_commit(p_expected uuid,p_document jsonb,p_public jsonb default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  current_revision uuid;
  new_revision uuid := gen_random_uuid();
begin
  if not exists (select from public.atelier_editors where user_id=auth.uid()) then
    raise exception 'Editor access is required' using errcode='42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(311827445);
  select revision into current_revision from public.atelier_draft where id=1;
  if current_revision is distinct from p_expected then
    raise exception 'Another draft has been saved. Load the latest draft before saving.' using errcode='40001';
  end if;
  if jsonb_typeof(p_document->'works') is distinct from 'array' then raise exception 'Invalid draft'; end if;
  if p_public is not null then
    if jsonb_typeof(p_public->'works') is distinct from 'array' or jsonb_array_length(p_public->'works')=0
      or p_public - 'artist' - 'works' <> '{}'::jsonb
      or exists(select from jsonb_array_elements(p_public->'works') w where w ?| array['internal','inventory','visibility','cost','buyer','privateNotes'])
    then raise exception 'Invalid public edition'; end if;
    insert into public.atelier_live(id,revision,document) values (1,new_revision,p_public)
    on conflict(id) do update set revision=excluded.revision,document=excluded.document,updated_at=now();
  end if;
  insert into public.atelier_draft(id,revision,document) values (1,new_revision,p_document)
  on conflict(id) do update set revision=excluded.revision,document=excluded.document,updated_at=now();
  insert into public.atelier_history(revision,document,published) values(new_revision,p_document,p_public is not null);
  delete from public.atelier_history where revision in (select revision from public.atelier_history order by updated_at desc offset 20);
  return new_revision;
end;
$$;
revoke all on function public.atelier_commit(uuid,jsonb,jsonb) from public,anon;
grant execute on function public.atelier_commit(uuid,jsonb,jsonb) to authenticated;

-- Originals stay private. Only the files selected for publication are copied to the public bucket.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
('atelier-vault','atelier-vault',false,20971520,array['image/jpeg','image/webp','image/png']),
('atelier-public','atelier-public',true,20971520,array['image/jpeg','image/webp','image/png'])
on conflict(id) do nothing;
do $$ begin
  if exists(select from storage.buckets where (id='atelier-vault' and public) or (id='atelier-public' and not public))
  then raise exception 'Check visibility of existing Atelier storage buckets'; end if;
end $$;
drop policy if exists atelier_read on storage.objects;
create policy atelier_read on storage.objects for select to authenticated
using (bucket_id in ('atelier-vault','atelier-public') and exists (select from public.atelier_editors where user_id=(select auth.uid())));
drop policy if exists atelier_upload on storage.objects;
create policy atelier_upload on storage.objects for insert to authenticated
with check(bucket_id in ('atelier-vault','atelier-public') and exists (select from public.atelier_editors where user_id=(select auth.uid())));
-- Pause the public exhibition without dropping the catalogue or the history.
create or replace function public.atelier_unpublish(p_revision uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select from public.atelier_editors where user_id=auth.uid()) then
    raise exception 'Editor access is required' using errcode='42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(311827445);
  delete from public.atelier_live where id=1 and revision=p_revision;
  if not found then raise exception 'Publication changed. Refresh and try again.'; end if;
end;
$$;
revoke all on function public.atelier_unpublish(uuid) from public,anon;
grant execute on function public.atelier_unpublish(uuid) to authenticated;

commit;

-- After creating an Auth user in the dashboard, replace the address below and
-- run the following two lines without the leading comment marks.
-- insert into public.atelier_editors(user_id)
-- select id from auth.users where lower(email)=lower('you@example.com') on conflict do nothing;

