-- Empty production tables only. No live payments, keys or customer records are created.
-- Isolated future live tables. Never expose to browser roles.
create table if not exists public.sm_paddle_live_events (
 event_id text primary key check(event_id ~ '^evt_[a-zA-Z0-9]+$' and length(event_id)<=64),
 event_type text not null check(length(event_type)<=64),
 subject_id text not null check(subject_id ~ '^(txn|sub|adj)_[a-zA-Z0-9]+$' and length(subject_id)<=64),
 occurred_at timestamptz not null,received_at timestamptz not null default now()
);
create table if not exists public.sm_paddle_live_checkout (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,
 price_id text not null check(price_id ~ '^pri_[a-z0-9]{26}$'),
 customer_id text check(customer_id ~ '^ctm_[a-z0-9]{26}$'),
 transaction_id text unique check(transaction_id ~ '^txn_[a-z0-9]{26}$'),
 created_at timestamptz not null default now(),closed_at timestamptz,
 check(transaction_id is null or customer_id is not null)
);
create unique index if not exists sm_paddle_live_checkout_open_user on public.sm_paddle_live_checkout(user_id) where closed_at is null;
create table if not exists public.sm_paddle_live_customer (
 user_id uuid primary key references auth.users(id) on delete cascade,
 customer_id text not null unique check(customer_id ~ '^ctm_[a-z0-9]{26}$'),created_at timestamptz not null default now()
);
alter table public.sm_paddle_live_events enable row level security;
alter table public.sm_paddle_live_checkout enable row level security;
alter table public.sm_paddle_live_customer enable row level security;
revoke all on public.sm_paddle_live_events,public.sm_paddle_live_checkout,public.sm_paddle_live_customer from public,anon,authenticated;
grant select,insert,delete on public.sm_paddle_live_events,public.sm_paddle_live_customer to service_role;
grant select,insert,update,delete on public.sm_paddle_live_checkout to service_role;
