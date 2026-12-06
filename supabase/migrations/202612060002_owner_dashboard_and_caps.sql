-- Additive, service-role-only. Existing reserve function and records are unchanged.
begin;
create or replace function public.sm_reserve_usage_capped(p_env text,p_user uuid,p_feature text,p_limit integer,p_global_limit integer,p_monthly_limit integer)
returns boolean language plpgsql security invoker set search_path='' as $$
declare today date := (now() at time zone 'UTC')::date;
 month_start date := date_trunc('month',now() at time zone 'UTC')::date;
 total bigint;
begin
 if p_env is null or p_env not in ('preview','production') or p_feature is null or p_feature not in ('analysis','image','chat') or p_user is null or p_limit is null or p_global_limit is null or p_monthly_limit is null or p_limit < 1 or p_global_limit < 1 or p_monthly_limit < 1 then return false; end if;
 if p_global_limit > (case p_feature when 'analysis' then 100 when 'image' then 20 else 200 end) or p_monthly_limit > 31*p_global_limit then return false; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('stylemuse-cap:'||p_env||':'||p_feature,0));
 select coalesce(sum(used),0) into total from public.sm_usage where environment=p_env and subject='global' and feature=p_feature and period between month_start and today;
 if total >= p_monthly_limit then return false; end if;
 return public.sm_reserve_usage(p_env,p_user,p_feature,p_limit,p_global_limit);
end;
$$;
revoke all on function public.sm_reserve_usage_capped(text,uuid,text,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.sm_reserve_usage_capped(text,uuid,text,integer,integer,integer) to service_role;
create or replace function public.sm_owner_summary(p_env text)
returns jsonb language sql stable security invoker set search_path='' as $$
 with dates as (select (now() at time zone 'UTC')::date as today,date_trunc('month',now() at time zone 'UTC')::date as month_start),
 usage as (select f.feature,coalesce(sum(u.used) filter(where u.period=d.today),0) as today,coalesce(sum(u.used),0) as month from (values('analysis'),('image'),('chat')) f(feature) cross join dates d left join public.sm_usage u on u.environment=p_env and u.subject='global' and u.feature=f.feature and u.period between d.month_start and d.today group by f.feature)
 select case when p_env in ('preview','production') then jsonb_build_object(
 'usage',(select jsonb_agg(to_jsonb(usage) order by feature) from usage),
 'activeAiUsersThisMonth',(select count(distinct subject) from public.sm_usage u cross join dates d where u.environment=p_env and u.subject<>'global' and u.period=d.month_start and u.used>0),
 'pendingPrivacyRequests',(select count(*) from public.sm_privacy_requests where environment=p_env and status='pending'),
 'linkedOpenSandboxCheckouts',case when p_env='preview' then (select count(*) from public.sm_paddle_preview_checkout where closed_at is null and transaction_id is not null) else null end,
 'sandboxCompletionReceipts',case when p_env='preview' then (select count(distinct c.transaction_id) from public.sm_paddle_preview_checkout c join public.sm_paddle_preview_events e on e.subject_id=c.transaction_id and e.event_type='transaction.completed' where c.closed_at is null) else null end
 ) else null end;
$$;
revoke all on function public.sm_owner_summary(text) from public,anon,authenticated;
grant execute on function public.sm_owner_summary(text) to service_role;
commit;
