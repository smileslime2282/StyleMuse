-- Private, opt-in cloud gallery for verified Premium accounts.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('stylemuse-private-looks','stylemuse-private-looks',false,500000,array['image/jpeg'])
on conflict(id) do nothing;
create table if not exists public.sm_looks (
 environment text not null check(environment in ('preview','production')),
 user_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null,
 name text not null check(char_length(name) between 1 and 120),
 created_at timestamptz not null default now(),
 primary key(environment,user_id,id)
);
alter table public.sm_looks enable row level security;
revoke all on public.sm_looks from public,anon,authenticated;
grant select,insert,delete on public.sm_looks to service_role;
create or replace function public.sm_add_look(p_env text,p_user uuid,p_id uuid,p_name text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_env not in ('preview','production') or p_user is null or p_id is null or char_length(p_name) not between 1 and 120 then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended('sm_looks:'||p_env||':'||p_user::text,0));
 if (select count(*) from public.sm_looks where environment=p_env and user_id=p_user)>=10 then return false; end if;
 insert into public.sm_looks(environment,user_id,id,name) values(p_env,p_user,p_id,p_name);
 return true;
end;
$$;
revoke all on function public.sm_add_look(text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.sm_add_look(text,uuid,uuid,text) to service_role;
commit;
