-- Brick & Bull — sellers list their own trucks (safe to re-run).
--
-- Owner listings live in external_listings next to the daily finds, so cards,
-- filters, comments and Truck of the Week all work the same. Differences:
--   source = 'owner', user_id = the seller, no source_url, several photos,
--   YouTube videos, and they never expire on their own (the seller marks them
--   sold or removes them). Contact details sit in listing_contacts, which has
--   no public policy, so the public key can't read sellers' phone numbers.

alter table external_listings drop constraint if exists external_listings_source_check;
alter table external_listings add constraint external_listings_source_check check (source in ('facebook','owner'));
alter table external_listings alter column source_url drop not null;

alter table external_listings add column if not exists user_id     uuid references profiles(id) on delete cascade;
alter table external_listings add column if not exists photos      text[] not null default '{}';
alter table external_listings add column if not exists videos      text[] not null default '{}';   -- YouTube video ids
alter table external_listings add column if not exists miles       integer check (miles is null or miles between 0 and 3000000);
alter table external_listings add column if not exists description text;
alter table external_listings add column if not exists sold_at     timestamptz;
alter table external_listings add column if not exists updated_at  timestamptz;
create index if not exists external_listings_user_idx on external_listings (user_id) where user_id is not null;

create table if not exists listing_contacts (
  listing_id  uuid primary key references external_listings(id) on delete cascade,
  phone       text,
  texts_ok    boolean not null default true,
  email       text,
  url         text
);
alter table listing_contacts enable row level security;   -- service role only

-- No more "may be sold": those go back to plain active listings
update external_listings set status = 'active' where status = 'may_be_sold';
