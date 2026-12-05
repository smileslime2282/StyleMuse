-- Restrict account usage inspection to the server role, as for quota reservations.
begin;
create or replace function public.sm_read_usage(p_env text,p_user uuid)
returns table(feature text,used integer)
language sql stable security invoker set search_path=''
as $$
 select u.feature,u.used from public.sm_usage u
 where u.environment=p_env and u.subject=p_user::text
 and u.period=date_trunc('month',now() at time zone 'UTC')::date
$$;
revoke all on function public.sm_read_usage(text,uuid) from public,anon,authenticated;
grant execute on function public.sm_read_usage(text,uuid) to service_role;
commit;
