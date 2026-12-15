-- Run once in the Supabase SQL Editor. Safe to run again.
-- 1) A tamper-resistant audit trail of money movements and safety decisions.
-- 2) Saved recipients (an address book) for the Send page.

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  action text not null,            -- e.g. transfer.sent, transfer.blocked, recipient.saved
  subject text,                    -- e.g. the destination address
  amount numeric,                  -- USDC amount when the action has one
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_user_idx on public.audit_log (user_id, action, created_at desc);

-- Rows can be added but never changed or removed, not even by the server key.
create or replace function public.audit_log_immutable() returns trigger as $$
begin
  raise exception 'audit_log rows cannot be changed or deleted';
end;
$$ language plpgsql;

drop trigger if exists audit_log_no_change on public.audit_log;
create trigger audit_log_no_change
  before update or delete on public.audit_log
  for each row execute function public.audit_log_immutable();

alter table public.audit_log enable row level security;

create table if not exists public.recipients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 40),
  address text not null,
  created_at timestamptz not null default now(),
  unique (user_id, address)
);

create index if not exists recipients_user_idx on public.recipients (user_id, created_at desc);
alter table public.recipients enable row level security;
