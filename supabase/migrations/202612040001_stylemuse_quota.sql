-- Additive migration. No existing records are modified.
begin;
create table if not exists public.sm_usage (
 environment text not null check (environment in ('preview','production')),
 subject text not null,
 feature text not null check (feature in ('analysis','image','chat')),
 period date not null,
 used integer not null default 0 check (used >= 0),
 primary key(environment,subject,feature,period)
);
alter table public.sm_usage enable row level security;
revoke all on public.sm_usage from public, anon, authenticated;
grant select,insert,update on public.sm_usage to service_role;
create or replace function public.sm_reserve_usage(p_env text,p_user uuid,p_feature text,p_limit integer,p_global_limit integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
 today date := (now() at time zone 'UTC')::date;
 month_start date := date_trunc('month',now() at time zone 'UTC')::date;
 global_used integer;
 user_used integer;
begin
 if p_env not in ('preview','production') or p_feature not in ('analysis','image','chat') or p_user is null or p_limit < 1 or p_global_limit < 1 then
  return false;
 end if;
 insert into public.sm_usage(environment,subject,feature,period) values(p_env,'global',p_feature,today) on conflict do nothing;
 select used into global_used from public.sm_usage where environment=p_env and subject='global' and feature=p_feature and period=today for update;
 if global_used>=p_global_limit then return false; end if;
 insert into public.sm_usage(environment,subject,feature,period) values(p_env,p_user::text,p_feature,month_start) on conflict do nothing;
 select used into user_used from public.sm_usage where environment=p_env and subject=p_user::text and feature=p_feature and period=month_start for update;
 if user_used>=p_limit then return false; end if;
 update public.sm_usage set used=used+1 where environment=p_env and feature=p_feature and ((subject='global' and period=today) or (subject=p_user::text and period=month_start));
 return true;
end;
$$;
revoke all on function public.sm_reserve_usage(text,uuid,text,integer,integer) from public,anon,authenticated;
grant execute on function public.sm_reserve_usage(text,uuid,text,integer,integer) to service_role;
commit;
