create table public.buki_voice_budget (
  period date not null, owner_id uuid not null, used int not null check(used >= 0),
  primary key(period,owner_id)
);
alter table public.buki_voice_budget enable row level security;
revoke all on public.buki_voice_budget from public, anon, authenticated;
create function public.buki_reserve_voice(p_user uuid, chars integer) returns boolean
language plpgsql security invoker set search_path='' as $$
declare m date := date_trunc('month',now() at time zone 'UTC')::date;
g uuid := '00000000-0000-0000-0000-000000000000';
begin
 if chars is null or chars not between 1 and 3000 or p_user is null or p_user=g then return false; end if;
 perform pg_advisory_xact_lock(332119871);
 if exists(select 1 from public.buki_voice_budget where period=m and
 ((owner_id=g and used+chars>15000) or (owner_id=p_user and used+chars>6000))) then return false; end if;
 insert into public.buki_voice_budget as b values(m,g,chars),(m,p_user,chars)
 on conflict(period,owner_id) do update set used=b.used+excluded.used;
 return true;
end $$;
revoke execute on function public.buki_reserve_voice(uuid,integer) from public,anon,authenticated;
grant execute on function public.buki_reserve_voice(uuid,integer) to service_role;
grant select,insert,update on public.buki_voice_budget to service_role;
