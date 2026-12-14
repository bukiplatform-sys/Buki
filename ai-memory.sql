create table public.buki_ai_memory (
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 course text not null check(course in ('A1','A2','B1','B2')),
 item text not null check(char_length(item) between 1 and 80),
 stamp bigint not null check(stamp>0),
 payload jsonb check(octet_length(payload::text)<=2000000),
 primary key(owner_id,course,item)
);
alter table public.buki_ai_memory enable row level security;
revoke all on public.buki_ai_memory from anon,public,authenticated;
grant select,insert,update on public.buki_ai_memory to authenticated;
create policy "own private AI memory" on public.buki_ai_memory for all to authenticated
using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create or replace function public.buki_ai_sync(p_course text,p_changes jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'auth'; end if;
 insert into public.buki_ai_memory as m(owner_id,course,item,stamp,payload)
 select auth.uid(),p_course,x.item,x.stamp,x.payload from jsonb_to_recordset(p_changes) as x(item text,stamp bigint,payload jsonb)
 on conflict(owner_id,course,item) do update set stamp=excluded.stamp,payload=excluded.payload
 where excluded.stamp>m.stamp and (m.payload is not null or excluded.payload is null);
 return (select coalesce(jsonb_agg(jsonb_build_object('item',item,'stamp',stamp,'payload',payload) order by stamp desc),'[]'::jsonb)
 from public.buki_ai_memory where owner_id=auth.uid() and course=p_course);
end;
$$;
revoke all on function public.buki_ai_sync(text,jsonb) from public,anon;
grant execute on function public.buki_ai_sync(text,jsonb) to authenticated;
