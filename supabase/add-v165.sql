-- Run ONCE in the Supabase SQL Editor (New query -> paste -> Run) before using
-- "Send to a bank". It only adds two tables. Safe to run again.

-- Saved bank accounts people can pay out to (the details live at Bridge; here
-- we keep only a label and the last 4 digits).
create table if not exists public.bank_payees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  currency text not null check (currency in ('usd', 'eur')),
  bridge_external_id text not null unique,
  bank_name text,
  last4 text not null,
  owner_name text not null,
  created_at timestamptz not null default now()
);
create index if not exists bank_payees_user_idx on public.bank_payees (user_id);

-- Every payout to a bank.
create table if not exists public.bank_payouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  request_id text not null,
  payee_id uuid,
  payee_label text not null,
  last4 text not null,
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null,
  rail text not null,
  bridge_transfer_id text unique,
  circle_transfer_id text,
  status text not null default 'created',
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);
create index if not exists bank_payouts_user_idx on public.bank_payouts (user_id, created_at desc);

alter table public.bank_payees enable row level security;
alter table public.bank_payouts enable row level security;
