-- One contest. No writes to existing Auth, public tables or project settings.
create schema fairdraw;
revoke all on schema fairdraw from public, anon, authenticated;
grant usage on schema fairdraw to anon, authenticated, service_role;

create table fairdraw.staff (
  uid uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('organizer','reviewer'))
);
create table fairdraw.contest (
  singleton boolean primary key default true check(singleton),
  opens timestamptz, closes timestamptz, published_at timestamptz,
  locked_at timestamptz, draw_at timestamptz, round bigint,
  ids text[], list_hash text, proof jsonb,
  check (opens < closes)
);
insert into fairdraw.contest default values;
create table fairdraw.entries (
  uid uuid primary key references auth.users(id),
  number text not null unique default ('ARACS-2027-' || upper(left(replace(gen_random_uuid()::text,'-',''),10))),
  email text not null, form jsonb not null,
  status text not null default 'submitted' check(status in ('submitted','review','evidence','eligible','rejected','duplicate')),
  message text not null default '', submitted_at timestamptz not null default now()
);
create unique index fd_instagram on fairdraw.entries (lower(form->>'instagram'));
create unique index fd_team on fairdraw.entries (lower(trim(form->>'team'))) where trim(form->>'team') <> '';
create index fd_status on fairdraw.entries(status);
create table fairdraw.audit (
  id bigint generated always as identity primary key,
  actor uuid, occurred_at timestamptz default now(), action text, detail jsonb
);
alter table fairdraw.entries enable row level security;
alter table fairdraw.staff enable row level security;
alter table fairdraw.contest enable row level security;
alter table fairdraw.audit enable row level security;
revoke all on all tables in schema fairdraw from public,anon,authenticated;
-- No direct table access. Only the following narrowly scoped operations are exposed.
create function fairdraw.info() returns jsonb language sql stable security definer set search_path='' as $$
 select (to_jsonb(c)-'singleton'-'ids') || jsonb_build_object('ids',
   case when locked_at is not null then ids when published_at is not null then
    (select array_agg(number order by number collate "C") from fairdraw.entries where status='eligible') end)
 from fairdraw.contest c
$$;
create function public.fairdraw_challenge_info() returns jsonb language sql stable security invoker set search_path='' as $$
 select fairdraw.info()
$$;

create function fairdraw.perform(op text, payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor_id uuid := auth.uid();
 address text;
 staff_role text;
 c fairdraw.contest;
 item fairdraw.entries;
 numbers text[];
 r bigint;
 k text;
 stamp timestamptz;
begin
 select email into address from auth.users where id=actor_id and email_confirmed_at is not null;
 if actor_id is null or address is null then raise exception 'verified account required'; end if;
 if op='mine' then
    return (select to_jsonb(e)-'uid' from fairdraw.entries e where uid=actor_id);
 end if;
 select role into staff_role from fairdraw.staff where uid=actor_id;
 if op='staff' then return to_jsonb(staff_role); end if;
 if op is null or (op<>'submit' and staff_role is null) then raise exception 'staff required'; end if;
 if op='entries' then
   return coalesce((select jsonb_agg(to_jsonb(e)-'uid' order by e.submitted_at desc) from fairdraw.entries e),'[]');
 end if;

 -- Serialize edits with publication, locking and the official result.
 select * into c from fairdraw.contest where singleton for update;
 stamp := clock_timestamp();
 if c.locked_at is not null then raise exception 'list locked'; end if;
 if op='submit' then
   if staff_role is not null then raise exception 'staff cannot enter'; end if;
   if c.opens is null or stamp<c.opens or stamp>=c.closes then raise exception 'registration closed'; end if;
   if payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>16000
      or (payload - array['name','city','instagram','team','title','category','problem','solution','evidence','agreed']) <> '{}'
      or (payload->'agreed') is distinct from 'true'::jsonb then raise exception 'invalid form'; end if;
   foreach k in array array['name','city','instagram','title','category','problem','solution'] loop
     if jsonb_typeof(payload->k) is distinct from 'string' or length(trim(payload->>k))<1
       or length(payload->>k)>(case when k in ('problem','solution') then 1600 else 100 end)
       then raise exception 'invalid field'; end if;
   end loop;
   if (payload->>'instagram') !~ '^[A-Za-z0-9_.]{1,30}$' or length(payload->>'team')>100 or
     (coalesce(payload->>'evidence','')<>'' and ((payload->>'evidence') !~ '^https://[^ ]+$' or length(payload->>'evidence')>500))
     then raise exception 'invalid contact'; end if;
   insert into fairdraw.entries(uid,email,form) values(actor_id,address,payload)
   returning * into item;
   insert into fairdraw.audit(actor,action,detail) values(actor_id,op,to_jsonb(item.number));
   return to_jsonb(item)-'uid';
 elsif op='review' then
   if payload->>'status' not in ('review','evidence','eligible','rejected','duplicate')
     or length(payload->>'message')>1000
     or (payload->>'status' in ('evidence','rejected','duplicate') and coalesce(trim(payload->>'message'),'')='')
     then raise exception 'check decision and message'; end if;
   update fairdraw.entries set status=payload->>'status',message=coalesce(payload->>'message','')
    where number=payload->>'number' returning * into strict item;
 elsif staff_role is distinct from 'organizer' then raise exception 'organizer required';
 elsif op='dates' then
   if c.published_at is not null or (c.closes is not null and stamp>=c.closes)
      or (payload->>'opens') is null or (payload->>'closes') is null
      or (payload->>'closes')::timestamptz<=stamp
      then raise exception 'invalid dates'; end if;
   update fairdraw.contest set opens=(payload->>'opens')::timestamptz, closes=(payload->>'closes')::timestamptz;
 elsif op in ('publish','lock') then
   if c.closes is null or stamp<c.closes then raise exception 'registration not closed'; end if;
   if op='publish' then
     if c.published_at is not null then raise exception 'already published'; end if;
     update fairdraw.contest set published_at=stamp;
   else
     if c.published_at is null or exists(select 1 from fairdraw.entries where status in ('submitted','review','evidence'))
       then raise exception 'finish reviews and publish first'; end if;
     select array_agg(number order by number collate "C") into numbers from fairdraw.entries where status='eligible';
     if numbers is null then raise exception 'empty list'; end if;
     r := 1+ceil((extract(epoch from (payload->>'draw_at')::timestamptz)-1692803367)/3)::bigint;
     if r is null or to_timestamp(1692803367+(r-1)*3)<stamp+interval '10 minutes'
       then raise exception 'choose a future round'; end if;
     update fairdraw.contest set locked_at=stamp, ids=numbers, round=r,
       draw_at=to_timestamp(1692803367+(r-1)*3),
       list_hash=encode(sha256(convert_to(array_to_string(numbers,E'\n'),'UTF8')),'hex');
   end if;
 else raise exception 'unknown operation';
 end if;
 insert into fairdraw.audit(actor,action,detail) values(actor_id,op,payload);
 return fairdraw.info();
end $$;

create function public.fairdraw_action(op text, payload jsonb default '{}') returns jsonb
 language sql security invoker set search_path='' as $$select fairdraw.perform(op,payload)$$;

-- Only the verifier service can deliver a signed Quicknet value. It cannot pass a winner.
create function fairdraw.finish(beacon bigint,sig text,operator uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 c fairdraw.contest;
 n bigint; x bigint; counter integer := 0; idx integer;
 randomness text; seed text; result jsonb; drawn timestamptz;
begin
 if not exists(select from fairdraw.staff where uid=operator and role='organizer') then raise exception 'organizer required'; end if;
 select * into c from fairdraw.contest where singleton for update;
 drawn:=clock_timestamp();
 if c.locked_at is null or c.round is distinct from beacon or drawn<c.draw_at or c.proof is not null
   or sig is null or sig !~ '^[0-9a-f]{96}$' then raise exception 'draw unavailable'; end if;
 randomness:=encode(sha256(decode(sig,'hex')),'hex');
 n:=cardinality(c.ids);
 seed:='ARACS-2027|v1|'||c.list_hash||'|'||beacon||'|'||randomness||'|';
 loop
   x:=('x'||left(encode(sha256(convert_to(seed||counter,'UTF8')),'hex'),8))::bit(32)::bigint;
   exit when x < (4294967296/n)*n;
   counter:=counter+1;
 end loop;
 idx:=x%n;
 result:=jsonb_build_object('contest','ARACS-2027','algorithm','v1','source','drand-quicknet',
  'ids',c.ids,'count',n,'list_hash',c.list_hash,'round',beacon,'signature',sig,'randomness',randomness,
  'locked_at',floor(extract(epoch from c.locked_at))::bigint,'drawn_at',floor(extract(epoch from drawn))::bigint,
  'index',idx,'winner',c.ids[idx+1]);
 result:=result||jsonb_build_object('result_hash',encode(sha256(convert_to(seed||idx||'|'||c.ids[idx+1]||'|'||
   (result->>'locked_at')||'|'||(result->>'drawn_at'),'UTF8')),'hex'));
 update fairdraw.contest set proof=result;
 insert into fairdraw.audit(actor,action,detail) values(operator,'draw',result);
 return result;
end $$;
create function public.fairdraw_finish(beacon bigint,sig text,operator uuid) returns jsonb
 language sql security invoker set search_path='' as $$select fairdraw.finish(beacon,sig,operator)$$;

revoke execute on all functions in schema fairdraw from public,anon,authenticated,service_role;
revoke execute on function public.fairdraw_challenge_info(), public.fairdraw_action(text,jsonb),
 public.fairdraw_finish(bigint,text,uuid) from public,anon,authenticated,service_role;
grant execute on function fairdraw.info(),public.fairdraw_challenge_info() to anon,authenticated,service_role;
grant execute on function fairdraw.perform(text,jsonb),public.fairdraw_action(text,jsonb) to authenticated;
grant execute on function fairdraw.finish(bigint,text,uuid),public.fairdraw_finish(bigint,text,uuid) to service_role;
