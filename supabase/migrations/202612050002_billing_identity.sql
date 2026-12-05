-- Sandbox billing identity and concurrent checkout protection.
begin;
create table if not exists public.sm_billing_customer (
 environment text not null check(environment in ('preview','production')),
 user_id uuid not null references auth.users(id) on delete cascade,
 customer_id text not null check(customer_id ~ '^cus_[A-Za-z0-9]+$'),
 created_at timestamptz not null default now(),
 primary key(environment,user_id),
 unique(environment,customer_id)
);
create table if not exists public.sm_checkout_attempt (
 environment text not null check(environment in ('preview','production')),
 user_id uuid not null references auth.users(id) on delete cascade,
 attempt_id uuid not null,
 origin text not null,
 expires_at timestamptz not null,
 primary key(environment,user_id)
);
alter table public.sm_billing_customer enable row level security;
alter table public.sm_checkout_attempt enable row level security;
revoke all on public.sm_billing_customer,public.sm_checkout_attempt from public,anon,authenticated;
grant select,insert,update on public.sm_billing_customer,public.sm_checkout_attempt to service_role;
create or replace function public.sm_checkout_lease(p_env text,p_user uuid,p_origin text)
returns table(attempt_id uuid,origin text,expires_at timestamptz)
language plpgsql security invoker set search_path='' as $$
begin
 if p_env not in ('preview','production') or p_user is null or p_origin is null or length(p_origin)>250 then return; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('sm_checkout:'||p_env||':'||p_user::text,0));
 insert into public.sm_checkout_attempt as a(environment,user_id,attempt_id,origin,expires_at)
 values(p_env,p_user,gen_random_uuid(),p_origin,now()+interval '45 minutes')
 on conflict(environment,user_id) do update set
 attempt_id=excluded.attempt_id,origin=excluded.origin,expires_at=excluded.expires_at
 where a.expires_at<=now();
 return query select a.attempt_id,a.origin,a.expires_at from public.sm_checkout_attempt a where a.environment=p_env and a.user_id=p_user;
end;
$$;
revoke all on function public.sm_checkout_lease(text,uuid,text) from public,anon,authenticated;
grant execute on function public.sm_checkout_lease(text,uuid,text) to service_role;
commit;
