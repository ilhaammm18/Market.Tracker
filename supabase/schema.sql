-- ==============================================================================
-- Market.Tracker v2.0.0 — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- ==============================================================================
-- Jalankan skrip ini pada Supabase SQL Editor untuk membuat seluruh tabel,
-- index, trigger updated_at, dan kebijakan RLS berbasis auth.uid().

-- Extension untuk UUID generator
create extension if not exists pgcrypto;

-- Helper trigger function untuk memperbarui kolom updated_at otomatis
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

-- ==============================================================================
-- 1. TABLE: portfolio_positions
-- ==============================================================================
create table if not exists public.portfolio_positions (
  user_id uuid not null references auth.users(id) on delete cascade,
  ticker text not null,
  name text not null default '',
  exchange text not null default 'GLOBAL',
  quantity numeric(18, 6) not null check (quantity > 0),
  avg_price numeric(18, 4) not null check (avg_price > 0),
  currency text not null default 'IDR' check (currency in ('IDR', 'USD', 'AUD', 'KRW')),
  asset_class text not null default 'IDX',
  updated_at timestamptz not null default timezone('utc'::text, now()),
  primary key (user_id, ticker)
);

create index if not exists idx_portfolio_positions_user_updated
  on public.portfolio_positions (user_id, updated_at desc);

drop trigger if exists trg_portfolio_positions_updated_at on public.portfolio_positions;
create trigger trg_portfolio_positions_updated_at
  before update on public.portfolio_positions
  for each row execute function public.handle_updated_at();

alter table public.portfolio_positions enable row level security;

drop policy if exists "Users can view own portfolio positions" on public.portfolio_positions;
create policy "Users can view own portfolio positions"
  on public.portfolio_positions
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own portfolio positions" on public.portfolio_positions;
create policy "Users can insert own portfolio positions"
  on public.portfolio_positions
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own portfolio positions" on public.portfolio_positions;
create policy "Users can update own portfolio positions"
  on public.portfolio_positions
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own portfolio positions" on public.portfolio_positions;
create policy "Users can delete own portfolio positions"
  on public.portfolio_positions
  for delete
  using (auth.uid() = user_id);

-- ==============================================================================
-- 2. TABLE: transactions
-- ==============================================================================
create table if not exists public.transactions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  ticker text not null,
  type text not null check (type in ('BUY', 'SELL', 'DIVIDEND')),
  quantity numeric(18, 6) not null check (quantity > 0),
  price numeric(18, 4) not null check (price > 0),
  currency text not null default 'IDR' check (currency in ('IDR', 'USD', 'AUD', 'KRW')),
  total_idr numeric(20, 2) not null default 0,
  timestamp timestamptz not null default timezone('utc'::text, now()),
  note text
);

create index if not exists idx_transactions_user_timestamp
  on public.transactions (user_id, timestamp desc);

create index if not exists idx_transactions_user_type
  on public.transactions (user_id, type);

alter table public.transactions enable row level security;

drop policy if exists "Users can view own transactions" on public.transactions;
create policy "Users can view own transactions"
  on public.transactions
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own transactions" on public.transactions;
create policy "Users can insert own transactions"
  on public.transactions
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own transactions" on public.transactions;
create policy "Users can update own transactions"
  on public.transactions
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own transactions" on public.transactions;
create policy "Users can delete own transactions"
  on public.transactions
  for delete
  using (auth.uid() = user_id);

-- ==============================================================================
-- 3. TABLE: watchlists
-- ==============================================================================
create table if not exists public.watchlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  ticker text not null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  primary key (user_id, ticker)
);

create index if not exists idx_watchlists_user_created
  on public.watchlists (user_id, created_at desc);

alter table public.watchlists enable row level security;

drop policy if exists "Users can view own watchlist" on public.watchlists;
create policy "Users can view own watchlist"
  on public.watchlists
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own watchlist" on public.watchlists;
create policy "Users can insert own watchlist"
  on public.watchlists
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own watchlist" on public.watchlists;
create policy "Users can delete own watchlist"
  on public.watchlists
  for delete
  using (auth.uid() = user_id);

-- ==============================================================================
-- 4. TABLE: price_alerts
-- ==============================================================================
create table if not exists public.price_alerts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  ticker text not null,
  name text not null default '',
  target_price numeric(18, 4) not null check (target_price > 0),
  condition text not null check (condition in ('target_buy', 'target_sell')),
  currency text not null default 'USD',
  currency_symbol text not null default '$',
  active boolean not null default true,
  triggered_at timestamptz,
  created_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_price_alerts_user_active
  on public.price_alerts (user_id, active);

alter table public.price_alerts enable row level security;

drop policy if exists "Users can view own price alerts" on public.price_alerts;
create policy "Users can view own price alerts"
  on public.price_alerts
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own price alerts" on public.price_alerts;
create policy "Users can insert own price alerts"
  on public.price_alerts
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own price alerts" on public.price_alerts;
create policy "Users can update own price alerts"
  on public.price_alerts
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own price alerts" on public.price_alerts;
create policy "Users can delete own price alerts"
  on public.price_alerts
  for delete
  using (auth.uid() = user_id);

-- ==============================================================================
-- 5. TABLE: user_preferences
-- ==============================================================================
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  risk_profile text not null default 'Moderate' check (risk_profile in ('Moderate', 'Volatile', 'Aggressive')),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.handle_updated_at();

alter table public.user_preferences enable row level security;

drop policy if exists "Users can view own preferences" on public.user_preferences;
create policy "Users can view own preferences"
  on public.user_preferences
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own preferences" on public.user_preferences;
create policy "Users can insert own preferences"
  on public.user_preferences
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own preferences" on public.user_preferences;
create policy "Users can update own preferences"
  on public.user_preferences
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
