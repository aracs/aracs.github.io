-- A project owner can reserve the first organizer role before a mailbox is confirmed.
-- There is at most one invitation. Browser roles cannot list or change it.
create table fairdraw.first_organizer (
  singleton boolean primary key default true check (singleton),
  email text not null check (email = lower(btrim(email)) and position('@' in email)>1),
  claimed_by uuid,
  claimed_at timestamptz,
  check ((claimed_by is null) = (claimed_at is null))
);
alter table fairdraw.first_organizer enable row level security;
revoke all on fairdraw.first_organizer from public, anon, authenticated, service_role;

create function fairdraw.check_organizer_invite(claim boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  address text;
begin
  if caller is null then raise exception 'verified account required'; end if;
  -- Use Auth's confirmed email only. Ignore the payload and editable user metadata.
  select lower(email) into address from auth.users where id=caller and email_confirmed_at is not null;
  if address is null then raise exception 'verified account required'; end if;
  perform 1 from fairdraw.first_organizer where email=address and claimed_at is null for update;
  if not found then return; end if;
  if exists(select 1 from fairdraw.staff where role='organizer') then return; end if;
  if claim is not true then raise exception 'organizer cannot enter'; end if;
  if exists(select 1 from fairdraw.entries where uid=caller) then raise exception 'participant cannot become organizer'; end if;
  insert into fairdraw.staff(uid,role) values (caller,'organizer');
  update fairdraw.first_organizer set claimed_by=caller, claimed_at=now() where singleton;
  insert into fairdraw.audit(actor,action,detail)
  values (caller,'organizer_claimed',jsonb_build_object('role','organizer'));
end $$;
revoke all on function fairdraw.check_organizer_invite(boolean) from public,anon,authenticated,service_role;
grant execute on function fairdraw.check_organizer_invite(boolean) to authenticated;

-- Existing clients call 'staff' at sign-in. Other accounts receive the same response as before.
create or replace function public.fairdraw_action(op text, payload jsonb default '{}') returns jsonb
 language plpgsql security invoker set search_path='' as $$
begin
  if op in ('staff','submit') then
    perform fairdraw.check_organizer_invite(op='staff');
  end if;
  return fairdraw.perform(op,payload);
end $$;
revoke all on function public.fairdraw_action(text,jsonb) from public,anon,service_role;
grant execute on function public.fairdraw_action(text,jsonb) to authenticated;
