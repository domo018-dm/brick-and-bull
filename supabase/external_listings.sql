-- Brick & Bull — "Found on Marketplace" external listings
-- Run this in your Supabase SQL editor (safe to re-run)

-- The admin form writes trucks.description; make sure the column exists
alter table trucks add column if not exists description text;

create table if not exists external_listings (
  id               uuid        primary key default gen_random_uuid(),
  source           text        not null default 'facebook' check (source in ('facebook')),
  source_id        text        not null unique,
  source_url       text        not null,
  year             integer     not null check (year between 1980 and 1997),
  model            text        not null check (model in ('F-150','F-250','F-350')),
  cab              text,
  bed              text,
  engine           text,
  fuel             text        not null default 'unknown' check (fuel in ('diesel','gas','unknown')),
  drive            text        not null default 'unknown' check (drive in ('4x4','2wd','unknown')),
  transmission     text,
  price            integer,                       -- null = not listed
  city             text,
  state            text,                          -- 2-letter, uppercase
  lat              double precision,
  lng              double precision,
  title_status     text        not null default 'unknown' check (title_status in ('clean','rebuilt','none','unknown')),
  runs             text        not null default 'unknown' check (runs in ('yes','no','unknown')),
  summary          text,
  photo_url        text,                          -- Cloudinary URL (null = show placeholder)
  first_seen_at    timestamptz not null default now(),
  last_seen_at     timestamptz not null default now(),
  status           text        not null default 'active' check (status in ('active','may_be_sold','hidden')),
  hidden_by_admin  boolean     not null default false  -- true = stays hidden even if the daily job sees it again
);

create index if not exists external_listings_status_idx    on external_listings (status);
create index if not exists external_listings_last_seen_idx on external_listings (last_seen_at);

alter table external_listings enable row level security;

drop policy if exists "Public read visible" on external_listings;
create policy "Public read visible" on external_listings
  for select using (status <> 'hidden');

-- "Is this your truck?" requests from sellers (written by the API with the service role)
create table if not exists listing_requests (
  id          uuid        primary key default gen_random_uuid(),
  listing_id  uuid        not null references external_listings(id) on delete cascade,
  kind        text        not null check (kind in ('remove','claim')),
  name        text        not null,
  contact     text        not null,
  message     text,
  resolved    boolean     not null default false,
  created_at  timestamptz not null default now()
);

alter table listing_requests enable row level security;   -- no public policies: service role only

-- "List yours free" submissions from the homepage (service role only)
create table if not exists seller_leads (
  id          uuid        primary key default gen_random_uuid(),
  year        text,
  model       text,
  state       text,
  price       text,
  name        text        not null,
  contact     text        not null,
  notes       text,
  resolved    boolean     not null default false,
  created_at  timestamptz not null default now()
);

alter table seller_leads enable row level security;
