-- Run ONCE in the Supabase SQL Editor. It lets a payment request also accept a bank
-- transfer in US dollars or euros. Safe to run again.
alter table public.payment_requests add column if not exists bank_currency text;
