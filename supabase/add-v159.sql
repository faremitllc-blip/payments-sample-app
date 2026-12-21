-- Run once in the Supabase SQL Editor. Safe to run again.
-- Adds: payment requests, security settings, passkeys, guardians and recovery, cash-out requests.

-- 1) Payment requests (links and QR codes)
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  amount numeric,                                   -- empty = payer chooses the amount
  note text check (note is null or char_length(note) <= 140),
  status text not null default 'open' check (status in ('open','paid','cancelled')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists payment_requests_user_idx on public.payment_requests (user_id, created_at desc);
alter table public.payment_requests enable row level security;

-- 2) Security settings chosen by the person
create table if not exists public.user_security (
  user_id uuid primary key references auth.users (id) on delete cascade,
  per_tx_limit numeric,
  daily_limit numeric,
  trusted_only boolean not null default false,       -- only send to saved addresses (saved at least 24h ago)
  frozen boolean not null default false,             -- blocks all sends and cash-outs
  passkey_required boolean not null default true,    -- when a passkey exists, confirm sends with it
  passkey_over numeric not null default 0,           -- only for amounts at or above this
  updated_at timestamptz not null default now()
);
alter table public.user_security enable row level security;

-- 3) Passkeys (WebAuthn) and their short-lived challenges
create table if not exists public.passkeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  credential_id text not null unique,
  public_key text not null,
  counter bigint not null default 0,
  transports text[] not null default '{}',
  label text,
  created_at timestamptz not null default now()
);
create index if not exists passkeys_user_idx on public.passkeys (user_id);
alter table public.passkeys enable row level security;

create table if not exists public.passkey_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  purpose text not null,                             -- register, send, cashout
  challenge text not null,
  bound text,                                        -- what the approval is for (recipient and amount)
  approved boolean not null default false,
  used boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists passkey_challenges_user_idx on public.passkey_challenges (user_id, created_at desc);
alter table public.passkey_challenges enable row level security;

-- 4) Guardians and recovery of the passkey
create table if not exists public.guardians (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  owner_email text,
  email text not null,
  label text,
  guardian_user_id uuid references auth.users (id) on delete set null,
  status text not null default 'invited' check (status in ('invited','active')),
  created_at timestamptz not null default now()
);
create unique index if not exists guardians_unique on public.guardians (user_id, lower(email));
create index if not exists guardians_email_idx on public.guardians (lower(email));
alter table public.guardians enable row level security;

create table if not exists public.recovery_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'open' check (status in ('open','done','cancelled')),
  not_before timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists recovery_user_idx on public.recovery_requests (user_id, created_at desc);
alter table public.recovery_requests enable row level security;

create table if not exists public.recovery_approvals (
  request_id uuid not null references public.recovery_requests (id) on delete cascade,
  guardian_id uuid not null references public.guardians (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (request_id, guardian_id)
);
alter table public.recovery_approvals enable row level security;

-- 5) Cash-out requests (pick up money at a partner counter)
create table if not exists public.cashout_requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  request_id uuid not null unique,
  amount numeric not null,                           -- USDC taken from the wallet
  fee numeric not null default 0,
  payout_usd numeric not null,                       -- amount - fee, in US dollars
  currency text not null,                            -- what the person wants to receive
  partner text not null,                             -- dmt, dbi or eab
  country text not null,
  city text,
  payee_name text not null,                          -- name on the ID of the person collecting
  payee_phone text,
  status text not null default 'pending'
    check (status in ('pending','ready','paid','cancel_requested','refunded','failed')),
  transfer_id text,
  paid_at timestamptz,
  paid_by text,
  created_at timestamptz not null default now()
);
create index if not exists cashout_user_idx on public.cashout_requests (user_id, created_at desc);
alter table public.cashout_requests enable row level security;
