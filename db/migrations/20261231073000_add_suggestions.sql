-- migrate:up

-- What each edition on Spotify turned out to be, so it's only looked up once
create table relistened.spotify_albums (
  spotify_id text primary key,
  -- Empty, like the track count, if MusicBrainz didn't have the album
  album_id bigint references relistened.albums (id),
  track_count integer check (track_count > 0),
  checked_at timestamptz not null default now(),
  constraint spotify_albums_found_check
    check ((album_id is null) = (track_count is null))
);

create table relistened.suggestions (
  id bigint generated always as identity primary key,
  album_id bigint not null references relistened.albums (id),
  -- When the first and last tracks were played
  started_at timestamptz not null,
  ended_at timestamptz not null,
  dismissed_at timestamptz,
  -- The listen it became. Deleting that listen brings the suggestion back.
  listen_id bigint unique references relistened.listens (id) on delete set null,
  constraint suggestions_ended_at_check check (ended_at >= started_at),
  -- Two devices can find the same listen at once
  unique (album_id, started_at)
);

alter table relistened.spotify_albums enable row level security;
alter table relistened.suggestions enable row level security;

grant select on relistened.spotify_albums, relistened.suggestions
  to anon, authenticated;
grant insert, update, delete on relistened.spotify_albums, relistened.suggestions
  to authenticated;

create policy "Anyone can read Spotify albums" on relistened.spotify_albums
  for select to anon, authenticated using (true);
create policy "Anyone can read suggestions" on relistened.suggestions
  for select to anon, authenticated using (true);

create policy "The owner can change Spotify albums" on relistened.spotify_albums
  for all to authenticated
  using ((select auth.jwt()) -> 'app_metadata' -> 'owner' = 'true'::jsonb);
create policy "The owner can change suggestions" on relistened.suggestions
  for all to authenticated
  using ((select auth.jwt()) -> 'app_metadata' -> 'owner' = 'true'::jsonb);

-- migrate:down

-- Left empty on purpose: undoing this would forget what was dismissed
