-- ARACS FairDraw admin provisioning
-- Run this in Supabase SQL Editor AFTER creating the Auth user:
--   Email: admin@aracs.tech
--   Password: @aracstech  (set in Supabase Auth > Users > Add user)
--
-- This script assigns the SUPER_ADMIN role to that account.

do $$
declare
  v_user auth.users%rowtype;
  v_role_id uuid;
begin
  select * into v_user from auth.users where lower(email) = lower('admin@aracs.tech');
  if not found then
    raise notice 'User admin@aracs.tech not found in auth.users. Create the Auth user first, then re-run this script.';
    return;
  end if;

  insert into public.profiles (id, full_name, email, email_verified, is_active)
  values (v_user.id, 'ARACS Admin', v_user.email, true, true)
  on conflict (id) do update
    set full_name = excluded.full_name,
        email = excluded.email,
        email_verified = true,
        is_active = true,
        updated_at = now();

  insert into public.user_preferences (user_id, locale)
  values (v_user.id, 'en')
  on conflict (user_id) do nothing;

  select id into v_role_id from public.roles where name = 'SUPER_ADMIN';
  if v_role_id is null then
    raise exception 'SUPER_ADMIN role not found. Run 0001_init.sql first.';
  end if;

  insert into public.user_roles (user_id, role_id)
  values (v_user.id, v_role_id)
  on conflict (user_id, role_id) do nothing;

  perform public.append_audit_log(
    'STAFF_ROLE_ASSIGNED',
    'user',
    v_user.id::text,
    jsonb_build_object('role', 'SUPER_ADMIN', 'email', 'admin@aracs.tech', 'source', 'provision_admin.sql'),
    null
  );

  raise notice 'SUPER_ADMIN role assigned to admin@aracs.tech (%).', v_user.id;
end $$;
