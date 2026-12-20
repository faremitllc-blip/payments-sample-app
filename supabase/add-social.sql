-- Run ONCE in the Supabase SQL Editor (New query -> paste -> Run). Safe to run again.
-- Adds the Mondo feed: profiles for the feed, posts, follows, likes and reports.
-- Nothing here touches money tables. Browsers cannot read these tables directly
-- (row level security is on with no policies); the app's own routes check who is signed in.

-- 1) Each person's feed settings. Auto-posting is on, but posts stay private
--    ("me") until the person finishes the set-up and picks an audience.
create table if not exists public.social_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  handle text check (handle ~ '^[a-z0-9_]{3,20}$'),
  display_name text check (char_length(display_name) <= 40),
  auto_post boolean not null default true,
  default_audience text not null default 'me' check (default_audience in ('public', 'followers', 'me')),
  show_amounts boolean not null default false,
  muted_kinds text[] not null default '{}',
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists social_settings_handle_idx on public.social_settings (lower(handle)) where handle is not null;
alter table public.social_settings enable row level security;

-- 2) Posts. One post per activity (kind + ref), so an activity can never post twice.
create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('send', 'topup', 'bridge', 'pocket', 'note')),
  ref text,
  body text check (char_length(body) <= 280),
  meta jsonb not null default '{}'::jsonb,
  audience text not null default 'me' check (audience in ('public', 'followers', 'me')),
  show_amount boolean not null default false,
  auto boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
create index if not exists social_posts_time_idx on public.social_posts (created_at desc);
create index if not exists social_posts_user_idx on public.social_posts (user_id, created_at desc);
create index if not exists social_posts_aud_idx on public.social_posts (audience, created_at desc);
alter table public.social_posts enable row level security;

-- 3) Who follows whom. A request stays "pending" until the other person accepts it.
create table if not exists public.social_follows (
  follower_id uuid not null references auth.users (id) on delete cascade,
  followee_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index if not exists social_follows_followee_idx on public.social_follows (followee_id, status);
alter table public.social_follows enable row level security;

-- 4) Likes.
create table if not exists public.social_likes (
  post_id uuid not null references public.social_posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.social_likes enable row level security;

-- 5) Reports, so a person can flag a post for review.
create table if not exists public.social_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.social_posts (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);
alter table public.social_reports enable row level security;
