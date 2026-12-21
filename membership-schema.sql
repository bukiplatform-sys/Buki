-- Preserve existing administrator-issued wallet overrides. No payment activation
-- is permitted until a verified iyzico integration is configured.
create table if not exists buki_control.membership (
 player uuid primary key references auth.users(id) on delete cascade,
 plan text not null check (plan in ('plus','premium')),
 expires timestamptz not null,
 source text not null default 'admin' check(source in ('admin','iyzico')),
 changed_at timestamptz not null default now()
);
alter table buki_control.membership enable row level security;
revoke all on buki_control.membership from public,anon,authenticated;
create table if not exists buki_control.plan_settings (
 plan text primary key check(plan in ('free','plus','premium')),
 monthly_try integer not null check(monthly_try>=0),
 daily_limit integer check(daily_limit is null or daily_limit>=0)
);
alter table buki_control.plan_settings enable row level security;
revoke all on buki_control.plan_settings from public,anon,authenticated;
insert into buki_control.plan_settings(plan,monthly_try,daily_limit)
 values ('free',0,3),('plus',120,20),('premium',350,null)
 on conflict(plan) do nothing;
create table if not exists buki_control.daily_credits (
 player uuid not null references auth.users(id) on delete cascade,
 day date not null,
 used integer not null default 0 check(used>=0),
 primary key(player,day)
);
create table if not exists buki_control.daily_holds (
 ticket uuid primary key default gen_random_uuid(),
 player uuid not null references auth.users(id) on delete cascade,
 day date not null,
 expires timestamptz not null default now()+interval '4 minutes'
);
create index if not exists buki_daily_holds_player on buki_control.daily_holds(player,day);
alter table buki_control.daily_credits enable row level security;
alter table buki_control.daily_holds enable row level security;
revoke all on buki_control.daily_credits,buki_control.daily_holds from public,anon,authenticated;

-- Only service-role callers can reserve/settle credits. Lock the user row to
-- serialize against admin quota changes and other requests.
create or replace function public.buki_credit_runtime(p_user uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare available bigint; receipt uuid; config jsonb; tier text; cap integer; used_count integer;
 today date:=(now() at time zone 'Europe/Istanbul')::date;
 usage buki_private.ai_usage;
begin
 perform 1 from auth.users where id=p_user and deleted_at is null for update;
 if not found or not exists(select from public.keys where user_id=p_user) then raise exception 'access';end if;
 perform pg_advisory_xact_lock(hashtextextended('buki-ai-chat',0));
 insert into buki_private.ai_usage(user_id) values(p_user) on conflict do nothing;
 select * into usage from buki_private.ai_usage where user_id=p_user for update;
 if usage.minute_at<now()-interval '1 minute' then usage.minute_at:=now();usage.minute_count:=0;end if;
 if usage.minute_count>=3 or (select coalesce(sum(minute_count),0) from buki_private.ai_usage where minute_at>now()-interval '1 minute')>=20 then raise exception 'rate';end if;
 select balance into available from buki_control.ai_wallet where player=p_user for update;
 if found then
  if available>=0 then
   delete from buki_control.ai_hold where player=p_user and expires<=now();
   if available <= (select count(*) from buki_control.ai_hold where player=p_user) then raise exception 'no_tokens';end if;
   insert into buki_control.ai_hold(player) values(p_user) returning ticket into receipt;
  end if;
 else
  select plan into tier from buki_control.membership where player=p_user and expires>now();
  select daily_limit into cap from buki_control.plan_settings where plan=coalesce(tier,'free');
  if cap is not null then
   delete from buki_control.daily_holds where player=p_user and expires<=now();
   select coalesce((select used from buki_control.daily_credits where player=p_user and day=today),0) into used_count;
   if used_count+(select count(*) from buki_control.daily_holds where player=p_user and day=today)>=cap then raise exception 'no_tokens';end if;
   insert into buki_control.daily_holds(player,day) values(p_user,today) returning ticket into receipt;
  end if;
 end if;
 update buki_private.ai_usage set minute_at=usage.minute_at,minute_count=usage.minute_count+1 where user_id=p_user;
 select jsonb_object_agg(name,decrypted_secret) into config from vault.decrypted_secrets where name in ('buki_nvidia_api_key','buki_ai_model');
 if config->>'buki_nvidia_api_key' is null or config->>'buki_ai_model' is null then raise exception 'unavailable';end if;
 return config||jsonb_build_object('ticket',receipt);
end $$;
revoke all on function public.buki_credit_runtime(uuid) from public,anon,authenticated;
grant execute on function public.buki_credit_runtime(uuid) to service_role;

create or replace function public.buki_settle(p_ticket uuid,p_success boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare who uuid; credit_day date;
begin
 select player into who from buki_control.daily_holds where ticket=p_ticket;
 if found then
  perform 1 from auth.users where id=who for update;
  delete from buki_control.daily_holds where ticket=p_ticket and expires>now() returning day into credit_day;
  if not found then return false;end if;
  if p_success then
   insert into buki_control.daily_credits(player,day,used) values(who,credit_day,1)
   on conflict(player,day) do update set used=buki_control.daily_credits.used+1;
  end if;
  return true;
 end if;
 select player into who from buki_control.ai_hold where ticket=p_ticket;
 perform 1 from auth.users where id=who for update;
 perform 1 from buki_control.ai_wallet where player=who for update;
 delete from buki_control.ai_hold where ticket=p_ticket and expires>now();
 if not found then return false;end if;
 if p_success then
  update buki_control.ai_wallet set balance=balance-1 where player=who and balance>0;
  return found;
 end if;
 return true;
end $$;
revoke all on function public.buki_settle(uuid,boolean) from public,anon,authenticated;
grant execute on function public.buki_settle(uuid,boolean) to service_role;

-- Return only the authenticated caller's entitlement and plan catalogue.
create or replace function public.buki_membership_status() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=auth.uid(); tier text; expiry timestamptz; cap integer; used_count integer; wallet bigint; is_manager boolean; today date:=(now() at time zone 'Europe/Istanbul')::date;
begin
 if uid is null then raise exception 'access';end if;
 select plan,expires into tier,expiry from buki_control.membership where player=uid and expires>now();
 tier:=coalesce(tier,'free');
 select daily_limit into cap from buki_control.plan_settings where plan=tier;
 select balance into wallet from buki_control.ai_wallet where player=uid;
 select exists(select from buki_control.manager where id=uid) into is_manager;
 select coalesce((select used from buki_control.daily_credits where player=uid and day=today),0)+(select count(*)::integer from buki_control.daily_holds where player=uid and day=today and expires>now()) into used_count;
 return jsonb_build_object('plan',tier,'expires',expiry,'daily_limit',cap,
 'remaining',case when wallet=-1 then null when wallet>=0 then greatest(0,wallet-(select count(*) from buki_control.ai_hold where player=uid and expires>now())) when cap is null then null else greatest(cap-used_count,0) end,
 'wallet_override',wallet is not null,'ad_free',tier<>'free' or is_manager,'checkout_enabled',false,
 'plans',(select jsonb_agg(jsonb_build_object('id',plan,'monthly_try',monthly_try,'daily_limit',daily_limit) order by monthly_try) from buki_control.plan_settings));
end $$;
revoke all on function public.buki_membership_status() from public,anon,authenticated;
grant execute on function public.buki_membership_status() to authenticated;

-- Old stand-alone runtime is service-only and is no longer called by current edge handlers.

CREATE OR REPLACE FUNCTION public.buki_control_panel(op text, target_id uuid DEFAULT NULL::uuid, val text DEFAULT NULL::text, secret text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 uid uuid:=auth.uid(); sid uuid:=(auth.jwt()->>'session_id')::uuid;
 m buki_control.manager; result jsonb; payload jsonb; old_xp int; new_xp int; rev int; reason text; hid bigint; label text; prior bigint; updated bigint;
begin
 select a.* into m from buki_control.manager a
 join auth.users u on u.id=a.id and lower(u.email)=a.address
 join auth.sessions s on s.user_id=a.id and s.id=sid
 where a.id=uid and u.email_confirmed_at is not null and u.deleted_at is null
 and (u.banned_until is null or u.banned_until<=now())
 and (s.not_after is null or s.not_after>now()) for update of a;
 if not found or not exists(
  select from jsonb_array_elements(auth.jwt()->'amr') e
  where e->>'method'='password' and (e->>'timestamp')::bigint>extract(epoch from now())-1800
 ) then return '{"error":"denied"}';end if;

 if op='check' then return jsonb_build_object('setup',m.verifier is null);end if;
 if op in ('setup','unlock') then
  if m.blocked_until>now() then return '{"error":"locked"}';end if;
  if op='setup' then
   if m.verifier is not null or secret is null or secret !~ '^[a-f0-9]{40}$' then return '{"error":"denied"}';end if;
   update buki_control.manager set verifier=extensions.crypt(secret,extensions.gen_salt('bf',11)) where id=uid;
  elsif m.verifier is null or secret is null or length(secret)<>40 or extensions.crypt(secret,m.verifier) is distinct from m.verifier then
   update buki_control.manager set failures=(failures+1)%5, blocked_until=case when failures>=4 then now()+interval '15 min' end where id=uid;
   return '{"error":"invalid"}';
  end if;
  update buki_control.manager set failures=0,blocked_until=null,active_session=sid,valid_until=now()+interval '25 minutes' where id=uid;
 elsif m.active_session is distinct from sid or m.valid_until is null or m.valid_until<=now() then
  return '{"error":"expired"}';
 elsif op='close' then
  update buki_control.manager set active_session=null,valid_until=null where id=uid;
  return '{"ok":true}';
 elsif op in ('grant','revoke','release','nick') then
  perform 1 from auth.users where id=target_id and deleted_at is null for update;
  if not found then return '{"error":"missing"}';end if;
  if op='grant' then
   if exists(select from public.keys where user_id=target_id) then return '{"error":"changed"}';end if;
   insert into public.keys(key,user_id,claimed_at) values('@direct:'||target_id,target_id,now());
  elsif op='revoke' then
   delete from public.keys where key='@direct:'||target_id and user_id=target_id;
   if not found then return '{"error":"changed"}';end if;
  elsif op='release' then
   update public.keys set user_id=null,claimed_at=null where user_id=target_id and key=val and key not like '@direct:%';
   if not found then return '{"error":"changed"}';end if;
  else
   label:=nullif(trim(val),'');
   if label is not null and label !~ '^[[:alnum:]_. -]{2,16}$' then return '{"error":"nick"}';end if;
   begin
    insert into public.scores(user_id,nick) values(target_id,label) on conflict(user_id) do update set nick=excluded.nick;
   exception when unique_violation then return '{"error":"taken"}';end;
  end if;
 elsif op in ('xp','undo','note','avatar') then
  perform 1 from auth.users where id=target_id and deleted_at is null for update;
  if not found then return '{"error":"missing"}';end if;
  if op='note' then
   if length(val)>500 then return '{"error":"invalid_value"}';end if;
   insert into buki_control.notes values(target_id,coalesce(trim(val),'')) on conflict(user_id) do update set body=excluded.body;
  elsif op='avatar' then
   if val is null or val !~ '^([0-9]|1[01])$' then return '{"error":"invalid_value"}';end if;
   insert into public.scores(user_id,avatar) values(target_id,val::int) on conflict(user_id) do update set avatar=excluded.avatar;
   label:='Avatar '||(val::int+1);
  else
   insert into public.scores(user_id,points) values(target_id,0) on conflict do nothing;
   select points,panel_revision into old_xp,rev from public.scores where user_id=target_id for update;
   if op='undo' then
    if val is null or val !~ '^[0-9]{1,18}$' then return '{"error":"invalid_value"}';end if;
    select previous into new_xp from buki_control.xp_log where id=val::bigint and player=target_id and revision=rev and current_points=old_xp;
    if not found then return '{"error":"changed"}';end if;
    reason:='Geri alma #'||val;
   else
    payload:=val::jsonb;
    if coalesce(payload->>'points','') !~ '^[0-9]{1,7}$' then return '{"error":"invalid_value"}';end if;
    if (payload->>'before') is distinct from old_xp::text or (payload->>'rev') is distinct from rev::text then return '{"error":"changed"}';end if;
    new_xp:=(payload->>'points')::int;
    reason:=left(trim(payload->>'reason'),140);
    if new_xp=old_xp or length(coalesce(reason,''))<2 then return '{"error":"invalid_value"}';end if;
   end if;
   update public.scores set points=new_xp,panel_revision=rev+1,updated_at=clock_timestamp() where user_id=target_id;
   label:=old_xp||' → '||new_xp||' XP · '||reason;
  end if;
 elsif op='prepare' then
  label:=lower(trim(val));
  if label is null or length(label)>254 or label !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then return '{"error":"invalid_value"}';end if;
  if exists(select from auth.users where lower(email)=label) then return '{"error":"existing"}';end if;
  insert into buki_control.pending(email) values(label) on conflict do nothing;
  if not found then return '{"error":"pending"}';end if;
 elsif op='cancel' then
  delete from buki_control.pending where id=target_id returning email into label;
  if not found then return '{"error":"changed"}';end if;
 elsif op='mint' then
  if val is null or val not in ('1','5','10','25') then return '{"error":"invalid_value"}';end if;
  insert into public.keys(key) select 'BUKI-'||upper(encode(extensions.gen_random_bytes(10),'hex')) from generate_series(1,val::int);
  label:=val||' adet';
 elsif op='retire' then
  delete from public.keys where key=val and user_id is null and key not like '@direct:%';
  if not found then return '{"error":"changed"}';end if;
  label:='…'||right(val,4);
 elsif op='plan_settings' then
  payload:=val::jsonb;
  if coalesce(payload->>'plus_price','') !~ '^[0-9]{1,6}$' or coalesce(payload->>'premium_price','') !~ '^[0-9]{1,6}$'
     or coalesce(payload->>'free_limit','') !~ '^[0-9]{1,5}$' or coalesce(payload->>'plus_limit','') !~ '^[0-9]{1,5}$' then
   return '{"error":"invalid_value"}';
  end if;
  if (payload->>'plus_price')::int<=0 or (payload->>'premium_price')::int<=(payload->>'plus_price')::int
    or (payload->>'plus_limit')::int<=(payload->>'free_limit')::int then return '{"error":"invalid_value"}';end if;
  update buki_control.plan_settings set daily_limit=(payload->>'free_limit')::int where plan='free';
  update buki_control.plan_settings set monthly_try=(payload->>'plus_price')::int,daily_limit=(payload->>'plus_limit')::int where plan='plus';
  update buki_control.plan_settings set monthly_try=(payload->>'premium_price')::int where plan='premium';
  label:='Paket fiyatları ve günlük limitler güncellendi';
 elsif op='membership' then
  perform 1 from auth.users where id=target_id and deleted_at is null for update;
  if not found then return '{"error":"missing"}';end if;
  payload:=val::jsonb;
  if payload->>'plan'='free' then
   delete from buki_control.membership where player=target_id;
   label:='Free';
  elsif payload->>'plan' in ('plus','premium') and coalesce(payload->>'days','') ~ '^[0-9]{1,4}$' and (payload->>'days')::int between 1 and 3650 then
   insert into buki_control.membership(player,plan,expires,source) values(target_id,payload->>'plan',now()+make_interval(days=>(payload->>'days')::int),'admin')
   on conflict(player) do update set plan=excluded.plan,expires=excluded.expires,source='admin',changed_at=now();
   label:=payload->>'plan'||' · '||payload->>'days'||' gün';
  else return '{"error":"invalid_value"}';end if;
 elsif op='tokens' then
  perform 1 from auth.users where id=target_id and deleted_at is null for update;
  if not found then return '{"error":"missing"}';end if;
  payload:=val::jsonb;
  select balance into prior from buki_control.ai_wallet where player=target_id for update;
  if (payload->>'before') is distinct from prior::text then return '{"error":"changed"}';end if;
  if exists(select from buki_control.ai_hold where player=target_id and expires>now()) then return '{"error":"running"}';end if;
  case payload->>'mode'
   when 'default' then updated:=null;
   when 'unlimited' then updated:=-1;
   when 'add','set' then
    if coalesce(payload->>'amount','') !~ '^[0-9]{1,16}$' then return '{"error":"invalid_value"}';end if;
    updated:=(payload->>'amount')::bigint;
    if payload->>'mode'='add' then
     if prior=-1 or updated=0 then return '{"error":"invalid_value"}';end if;
     updated:=updated+coalesce(prior,0);
    end if;
    if updated>9007199254740991 then return '{"error":"invalid_value"}';end if;
   else return '{"error":"invalid_value"}';
  end case;
  if updated is null then delete from buki_control.ai_wallet where player=target_id;
  else insert into buki_control.ai_wallet values(target_id,updated) on conflict(player) do update set balance=excluded.balance;end if;
  label:=case when prior=-1 then 'Limitsiz' else coalesce(prior::text,'Standart') end||' → '||case when updated=-1 then 'Limitsiz' else coalesce(updated::text,'Standart') end;
 elsif op='report' then
  if val is null or val not in ('open','reviewed','resolved') then return '{"error":"status"}';end if;
  update public.buki_question_reports set status=val,updated_at=now() where id=target_id;
  if not found then return '{"error":"missing"}';end if;
  label:=val;
 elsif op='rotate' then
  if secret is null or secret !~ '^[a-f0-9]{40}$' then return '{"error":"invalid"}';end if;
  update buki_control.manager set verifier=extensions.crypt(secret,extensions.gen_salt('bf',11)) where id=uid;
 elsif op is distinct from 'list' then return '{"error":"operation"}';end if;
 if op<>'list' then
  insert into buki_control.history(actor,action,target,detail) values(uid,op,target_id,label) returning event_id into hid;
  if op in ('xp','undo') then insert into buki_control.xp_log values(hid,target_id,old_xp,new_xp,rev+1);end if;
 end if;
 select jsonb_build_object(
 'plans',(select jsonb_agg(jsonb_build_object('id',plan,'monthly_try',monthly_try,'daily_limit',daily_limit) order by monthly_try) from buki_control.plan_settings),
 'pending',(select coalesce(jsonb_agg(p order by p.created desc),'[]') from buki_control.pending p),
 'keys',(select coalesce(jsonb_agg(jsonb_build_object('code',k.key) order by k.key),'[]') from public.keys k where k.user_id is null and k.key not like '@direct:%'),
 'users',(select coalesce(jsonb_agg(jsonb_build_object('id',u.id,'email',u.email,'created',u.created_at,'last',u.last_sign_in_at,'verified',u.email_confirmed_at is not null,
  'key',case when k.key not like '@direct:%' then k.key end,'direct',coalesce(k.key like '@direct:%',false),'claimed',k.claimed_at,
  'nick',s.nick,'points',coalesce(s.points,0),'av',s.avatar,'rev',coalesce(s.panel_revision,0),'note',n.body,'tokens',w.balance,'plan',coalesce(mm.plan,'free'),'plan_expires',mm.expires) order by u.created_at desc),'[]')
  from auth.users u left join buki_control.membership mm on mm.player=u.id and mm.expires>now() left join buki_control.ai_wallet w on w.player=u.id left join public.keys k on k.user_id=u.id left join public.scores s on s.user_id=u.id left join buki_control.notes n on n.user_id=u.id where u.deleted_at is null),
 'total',(select count(*) from public.keys where key not like '@direct:%'),
 'used',(select count(*) from public.keys where key not like '@direct:%' and user_id is not null),
 'reports',(select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc),'[]') from
  (select q.id,q.cefr,q.item,q.prompt,q.expected,q.reason,q.message,q.status,q.created_at,s.nick
   from public.buki_question_reports q left join public.scores s on q.user_id=s.user_id order by q.created_at desc limit 200) r),
 'history',(select coalesce(jsonb_agg(to_jsonb(h) order by h.event_id desc),'[]') from
  (select a.event_id,a.happened,a.action,a.detail,u.email,a.target from buki_control.history a left join auth.users u on u.id=a.target order by a.event_id desc limit 100) h)
 ) into result;
 return result;
end $function$;
