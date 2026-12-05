-- Privacy requests are private and do not themselves delete a user or change billing.
begin;
create table if not exists public.sm_privacy_requests(
 environment text not null check(environment in ('preview','production')),
 user_id uuid not null references auth.users(id) on delete cascade,
 status text not null check(status in ('pending','withdrawn','reviewing')),
 requested_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(environment,user_id)
);
alter table public.sm_privacy_requests enable row level security;
revoke all on public.sm_privacy_requests from public,anon,authenticated;
grant select,insert,update on public.sm_privacy_requests to service_role;
create or replace function public.sm_privacy_request(p_env text,p_user uuid,p_action text)
returns table(status text,requested_at timestamptz,updated_at timestamptz)
language plpgsql security invoker set search_path='' as $$
begin
 if p_env not in ('preview','production') or p_user is null or p_action not in ('request','withdraw') then return; end if;
 if p_action='request' then
 insert into public.sm_privacy_requests as q(environment,user_id,status)
 values(p_env,p_user,'pending')
 on conflict(environment,user_id) do update set status='pending',requested_at=now(),updated_at=now()
 where q.status='withdrawn';
 else
 update public.sm_privacy_requests q set status='withdrawn',updated_at=now()
 where q.environment=p_env and q.user_id=p_user and q.status='pending';
 end if;
 return query select q.status,q.requested_at,q.updated_at from public.sm_privacy_requests q where q.environment=p_env and q.user_id=p_user;
end;
$$;
revoke all on function public.sm_privacy_request(text,uuid,text) from public,anon,authenticated;
grant execute on function public.sm_privacy_request(text,uuid,text) to service_role;
commit;
