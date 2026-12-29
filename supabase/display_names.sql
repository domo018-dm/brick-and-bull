-- Brick & Bull — normal display names (safe to re-run).
--
-- Names can have spaces and . ' - _ ("William Sans", "Dave O'Neil Jr.").
-- Each profile's page address comes from its name: lowercase, apostrophes
-- dropped, anything else that isn't a letter or digit becomes one hyphen
-- (/members/william-sans). Two names with the same address count as taken.
-- lib/slug.ts makes the same address in the app; keep the two in step.

alter table profiles drop constraint if exists profiles_display_name_check;
alter table profiles add constraint profiles_display_name_check check (
  char_length(display_name) between 3 and 24
  and display_name ~ '^[A-Za-z0-9][A-Za-z0-9 ._''-]*[A-Za-z0-9.]$'
  and display_name !~ '  '
);

alter table profiles add column if not exists slug text generated always as (
  btrim(regexp_replace(regexp_replace(lower(display_name), '''', '', 'g'), '[^a-z0-9]+', '-', 'g'), '-')
) stored;

create unique index if not exists profiles_slug_key on profiles (slug);
drop index if exists profiles_display_name_lower;   -- the slug index is stricter
