-- Run this in the Supabase SQL Editor to set up FINDASH tables

-- Portfolios
create table if not exists portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null default 'My Portfolio',
  created_at timestamptz default now()
);

-- Holdings (stocks in a portfolio)
create table if not exists holdings (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid references portfolios(id) on delete cascade not null,
  ticker text not null,
  shares numeric not null,
  avg_cost numeric not null,
  added_at timestamptz default now()
);

-- Watchlist items
create table if not exists watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  ticker text not null,
  notes text,
  added_at timestamptz default now(),
  unique(user_id, ticker)
);

-- Row Level Security
alter table portfolios enable row level security;
alter table holdings enable row level security;
alter table watchlist enable row level security;

create policy "Users manage own portfolios" on portfolios
  for all using (auth.uid() = user_id);

create policy "Users manage own holdings" on holdings
  for all using (
    portfolio_id in (select id from portfolios where user_id = auth.uid())
  );

create policy "Users manage own watchlist" on watchlist
  for all using (auth.uid() = user_id);
