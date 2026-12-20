-- Additive; existing scores, accounts and event histories are untouched.
create table public.buki_universe_profiles(
 owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 prefs jsonb not null default '{}' check(jsonb_typeof(prefs)='object' and octet_length(prefs::text)<=160000));
alter table public.buki_universe_profiles enable row level security;
revoke all on public.buki_universe_profiles from public,anon,authenticated;
grant select,insert,update on public.buki_universe_profiles to authenticated;
create policy own_profile on public.buki_universe_profiles for all to authenticated
 using(owner=auth.uid()) with check(owner=auth.uid());

create table public.buki_arena(
 id uuid primary key default gen_random_uuid(), a uuid not null, b uuid,
 created timestamptz not null default now(), starts timestamptz, mode text not null,
 problems jsonb not null, sa integer, sb integer, changed timestamptz default now());
alter table public.buki_arena enable row level security;
revoke all on public.buki_arena from public,anon,authenticated;
-- Realtime contains no questions or solutions. Participants read game state via RPC only.
create table public.buki_arena_signal(id uuid primary key references public.buki_arena(id), stamp timestamptz not null default now());
alter table public.buki_arena_signal enable row level security;
revoke all on public.buki_arena_signal from public,anon,authenticated;
grant select on public.buki_arena_signal to authenticated;
create function public.buki_participant(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.buki_arena where id=p_id and auth.uid() in (a,b))
$$;
revoke all on function public.buki_participant(uuid) from public,anon;
grant execute on function public.buki_participant(uuid) to authenticated;
create policy participants on public.buki_arena_signal for select to authenticated using(public.buki_participant(id));
alter publication supabase_realtime add table public.buki_arena_signal;
create table public.buki_arena_rewards(
 player uuid not null, day date not null, problem text not null, earned timestamptz default now(),primary key(player,day,problem));
alter table public.buki_arena_rewards enable row level security;
revoke all on public.buki_arena_rewards from public,anon,authenticated;
grant select on public.buki_arena_rewards to authenticated;
create policy my_rewards on public.buki_arena_rewards for select to authenticated using(player=auth.uid());

create function public.buki_race(cmd text, room uuid default null, mode_name text default 'mix', picks jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r public.buki_arena; qs jsonb; s int; mine int; other int; q jsonb; i int; t timestamptz; 
begin
 if u is null or not exists(select from public.keys where user_id=u) then raise exception 'access'; end if;
 if cmd='create' then
  perform pg_advisory_xact_lock(hashtext(u::text));
  if mode_name not in ('mix','grammar','words') or (select count(*) from public.buki_arena where a=u and created>now()-interval '10 min')>=10 then raise exception 'limit';end if;
  select jsonb_agg(jsonb_build_object('text',p,'answer',ans,'options',(select jsonb_agg(x order by random()) from unnest(array[ans,z,y,w]) x))) into qs
  from (select * from (values
   ('grammar','She ___ here since May.','has lived','lives','live','is living'),
   ('grammar','We arrived ___ midnight.','at','on','in','over'),
   ('grammar','If I ___ you, I would stay.','were','am','will be','have been'),
   ('grammar','He enjoys ___ new people.','meeting','meet','to meet','met'),
   ('grammar','Neither answer ___ correct.','is','are','be','were'),
   ('grammar','By the time I arrived, the bus ___ already left.','had','has','will','is'),
   ('grammar','They ___ the museum yesterday.','visited','have visited','visit','visiting'),
   ('grammar','This is the woman ___ designed the bridge.','who','whose','which','what'),
   ('words','___ a decision','make','do','put','say'),
   ('words','Opposite of scarce','abundant','rare','limited','brief'),
   ('words','Choose a synonym for rapid.','fast','late','heavy','gentle'),
   ('words','A person who writes novels is a ___ .','novelist','painter','pilot','chemist'),
   ('words','___ attention to detail','pay','spend','give up','cost'),
   ('words','Choose a synonym for postpone.','delay','cancel','finish','begin'),
   ('words','The opposite of accept is ___ .','reject','invite','allow','believe'),
   ('words','To buy at a lower price, ask for a ___ .','discount','receipt','refund','loan')
  ) pool(m,p,ans,z,y,w) where mode_name='mix' or m=mode_name order by random() limit 5) deck;
  insert into public.buki_arena(a,mode,problems) values(u,mode_name,qs) returning * into r;
  insert into public.buki_arena_signal(id) values(r.id);
 else
  select * into r from public.buki_arena where id=room for update;
  if not found then raise exception 'room';end if;
  if cmd='join' and r.a<>u and r.b is null and r.created>now()-interval '10 minutes' then
   update public.buki_arena set b=u,starts=clock_timestamp()+interval '5 seconds' where id=room returning * into r;
   update public.buki_arena_signal set stamp=clock_timestamp() where id=room;
  end if;
  if u<>r.a and u is distinct from r.b then raise exception 'closed';end if;
 end if;
 t:=clock_timestamp();
 mine:=case when u=r.a then r.sa else r.sb end;
 if cmd='submit' and mine is null and t>=r.starts and t<r.starts+interval '60 seconds' then
  if jsonb_typeof(picks) is distinct from 'array' or jsonb_array_length(picks)<>5 then raise exception 'input';end if;
  s:=0;
  for i in 0..4 loop
   q:=r.problems->i;
   if picks->>i=q->>'answer' then
    s:=s+1;
    insert into public.buki_arena_rewards(player,day,problem) values(u,(t at time zone 'Europe/Istanbul')::date,q->>'text') on conflict do nothing;
   end if;
  end loop;
  update public.buki_arena set sa=case when a=u then s else sa end,sb=case when b=u then s else sb end where id=room returning * into r;
  update public.buki_arena_signal set stamp=t where id=room;mine:=s;
 end if;
 other:=case when u=r.a then r.sb else r.sa end;
 return jsonb_build_object('id',r.id,'mode',r.mode,'mine',mine,'other',other,'expired',r.b is null and r.created<now()-interval '10 minutes',
 'elapsed',extract(epoch from t-r.starts),'questions',case when t>=r.starts and t<r.starts+interval '60 seconds' and mine is null then (select jsonb_agg(v-'answer' order by ord) from jsonb_array_elements(r.problems) with ordinality f(v,ord)) end);
end $$;
revoke all on function public.buki_race(text,uuid,text,jsonb) from public,anon;
grant execute on function public.buki_race(text,uuid,text,jsonb) to authenticated;
