-- Run ONCE in the Supabase SQL Editor. It lets the person who receives a cash
-- pickup link add the money to their own Mondo account instead. Safe to run again.
alter table public.cashout_requests add column if not exists claimed_by uuid references auth.users (id) on delete set null;
alter table public.cashout_requests add column if not exists claimed_at timestamptz;
alter table public.cashout_requests add column if not exists claim_transfer_id text;

alter table public.cashout_requests drop constraint if exists cashout_requests_status_check;
alter table public.cashout_requests add constraint cashout_requests_status_check
  check (status in ('pending','ready','paid','cancel_requested','refunded','failed','claiming','claimed'));
