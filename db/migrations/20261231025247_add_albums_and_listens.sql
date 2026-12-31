-- migrate:up

create schema if not exists relistened;

create table relistened.albums (
  id bigint generated always as identity primary key,
  -- MusicBrainz's ID, shared by all the album's editions. Empty if the album
  -- was added by hand.
  release_group_id uuid unique,
  title text not null check (title ~ '\S'),
  artist text not null check (artist ~ '\S'),
  type text
);

create table relistened.listens (
  id bigint generated always as identity primary key,
  album_id bigint not null references relistened.albums (id),
  listened_on date not null,
  score numeric(3, 1) not null check (score between 0 and 10),
  note text,
  -- Puts listens on the same day in order
  created_at timestamptz not null default now()
);

alter table relistened.albums enable row level security;
alter table relistened.listens enable row level security;

grant usage on schema relistened to anon, authenticated;
grant select on relistened.albums, relistened.listens to anon, authenticated;
grant insert, update, delete on relistened.albums, relistened.listens
  to authenticated;

create policy "Anyone can read albums" on relistened.albums
  for select to anon, authenticated using (true);
create policy "Anyone can read listens" on relistened.listens
  for select to anon, authenticated using (true);

-- Other apps share these accounts, so being logged in isn't enough. Users can
-- change their user_metadata but not their app_metadata, where the mark is.
create policy "The owner can change albums" on relistened.albums
  for all to authenticated
  using ((select auth.jwt()) -> 'app_metadata' -> 'owner' = 'true'::jsonb);
create policy "The owner can change listens" on relistened.listens
  for all to authenticated
  using ((select auth.jwt()) -> 'app_metadata' -> 'owner' = 'true'::jsonb);

-- migrate:down

-- Left empty on purpose: undoing this would delete every listen
