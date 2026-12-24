-- Run ONCE in the Supabase SQL Editor. It lets a payment request remember the
-- local currency it was asked in (for example 50 EUR). Safe to run again.
alter table public.payment_requests add column if not exists fiat_currency text;
alter table public.payment_requests add column if not exists fiat_amount numeric;
