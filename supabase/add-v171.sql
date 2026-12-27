-- Run ONCE in the Supabase SQL Editor (after add-v169.sql). Safe to run again.
-- 1) Marks "send to a phone" invites, which can only be added to a Mondo account (never paid as cash).
alter table public.cashout_requests add column if not exists account_only boolean not null default false;

-- 2) Sign-up bonuses for the person who brought a new member.
create table if not exists public.referral_bonuses (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users (id) on delete cascade,
  new_user_id uuid not null references auth.users (id) on delete cascade,
  cashout_id uuid references public.cashout_requests (id) on delete set null,
  amount numeric not null,
  status text not null default 'pending' check (status in ('pending','paying','paid','failed')),
  transfer_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  unique (new_user_id)
);
create index if not exists referral_bonuses_referrer_idx on public.referral_bonuses (referrer_id);
alter table public.referral_bonuses enable row level security;
