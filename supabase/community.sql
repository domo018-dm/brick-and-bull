-- Brick & Bull — community: profiles, forum, listing comments, member trucks,
-- reports, Truck of the Week. Run in the Supabase SQL editor (safe to re-run).
--
-- All writes go through the server (service role) after checking the signed-in
-- user, so the only RLS policies are public reads of visible content.

create table if not exists profiles (
  id            uuid        primary key references auth.users(id) on delete cascade,
  display_name  text        check (display_name ~ '^[A-Za-z0-9_-]{3,24}$'),
  state         text,
  bio           text,
  banned        boolean     not null default false,
  created_at    timestamptz not null default now()
);
create unique index if not exists profiles_display_name_lower on profiles (lower(display_name));

create table if not exists member_trucks (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references profiles(id) on delete cascade,
  year        integer     not null check (year between 1980 and 1997),
  model       text        not null,
  engine      text,
  drive       text,
  nickname    text,
  story       text,
  photo_url   text,
  hidden      boolean     not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists member_trucks_user_idx on member_trucks (user_id);

create table if not exists threads (
  id             uuid        primary key default gen_random_uuid(),
  board          text        not null check (board in ('tech','buying','show','parts','general')),
  user_id        uuid        not null references profiles(id) on delete cascade,
  title          text        not null,
  body           text        not null,
  photo_url      text,
  pinned         boolean     not null default false,
  hidden         boolean     not null default false,
  reply_count    integer     not null default 0,
  last_reply_at  timestamptz not null default now(),
  created_at     timestamptz not null default now()
);
create index if not exists threads_board_idx on threads (board, pinned desc, last_reply_at desc);

create table if not exists posts (
  id          uuid        primary key default gen_random_uuid(),
  thread_id   uuid        not null references threads(id) on delete cascade,
  user_id     uuid        not null references profiles(id) on delete cascade,
  body        text        not null,
  hidden      boolean     not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists posts_thread_idx on posts (thread_id, created_at);

create table if not exists listing_comments (
  id          uuid        primary key default gen_random_uuid(),
  listing_id  uuid        not null references external_listings(id) on delete cascade,
  user_id     uuid        not null references profiles(id) on delete cascade,
  body        text        not null,
  hidden      boolean     not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists listing_comments_listing_idx on listing_comments (listing_id, created_at);

create table if not exists reports (
  id           uuid        primary key default gen_random_uuid(),
  target_type  text        not null check (target_type in ('thread','post','listing_comment','member_truck')),
  target_id    uuid        not null,
  reporter_id  uuid        not null references profiles(id) on delete cascade,
  reason       text,
  resolved     boolean     not null default false,
  created_at   timestamptz not null default now(),
  unique (target_type, target_id, reporter_id)
);

create table if not exists featured_trucks (
  id           uuid        primary key default gen_random_uuid(),
  target_type  text        not null check (target_type in ('member_truck','listing')),
  target_id    uuid        not null,
  blurb        text,
  created_at   timestamptz not null default now()
);

-- Keep thread reply counts and "last activity" in step with visible replies
create or replace function refresh_thread_stats(t uuid) returns void
language sql as $$
  update threads set
    reply_count   = (select count(*) from posts where thread_id = t and not hidden),
    last_reply_at = greatest(created_at, coalesce((select max(created_at) from posts where thread_id = t and not hidden), created_at))
  where id = t;
$$;

create or replace function posts_after_change() returns trigger
language plpgsql as $$
begin
  perform refresh_thread_stats(coalesce(new.thread_id, old.thread_id));
  return null;
end $$;

drop trigger if exists posts_stats on posts;
create trigger posts_stats after insert or update of hidden or delete on posts
  for each row execute function posts_after_change();

-- Public reads of visible content only
alter table profiles         enable row level security;
alter table member_trucks    enable row level security;
alter table threads          enable row level security;
alter table posts            enable row level security;
alter table listing_comments enable row level security;
alter table reports          enable row level security;   -- service role only
alter table featured_trucks  enable row level security;

drop policy if exists "Public read" on profiles;
create policy "Public read" on profiles for select using (display_name is not null);
drop policy if exists "Public read visible" on member_trucks;
create policy "Public read visible" on member_trucks for select using (not hidden);
drop policy if exists "Public read visible" on threads;
create policy "Public read visible" on threads for select using (not hidden);
drop policy if exists "Public read visible" on posts;
create policy "Public read visible" on posts for select using (not hidden);
drop policy if exists "Public read visible" on listing_comments;
create policy "Public read visible" on listing_comments for select using (not hidden);
drop policy if exists "Public read" on featured_trucks;
create policy "Public read" on featured_trucks for select using (true);
