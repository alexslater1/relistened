-- migrate:up

alter table relistened.albums
  -- Titles in order. Empty until they've been fetched from MusicBrainz.
  add column tracks text[],
  add column heard_before boolean not null default false;

alter table relistened.listens
  -- Titles, so they still read properly if the album's track list changes
  add column favourite_tracks text[] not null default '{}';

create table relistened.listen_later (
  album_id bigint primary key references relistened.albums (id),
  added_at timestamptz not null default now(),
  -- Empty while the album is waiting to be heard
  logged_at timestamptz
);

alter table relistened.listen_later enable row level security;

grant select on relistened.listen_later to anon, authenticated;
grant insert, update, delete on relistened.listen_later to authenticated;

create policy "Anyone can read listen later" on relistened.listen_later
  for select to anon, authenticated using (true);
create policy "The owner can change listen later" on relistened.listen_later
  for all to authenticated
  using ((select auth.jwt()) -> 'app_metadata' -> 'owner' = 'true'::jsonb);

-- Done here so that logging an album and taking it off the list can't be
-- half finished
create function relistened.mark_listen_later_logged() returns trigger
language plpgsql set search_path = '' as $$
begin
  update relistened.listen_later set logged_at = now()
    where album_id = new.album_id and logged_at is null;
  return null;
end
$$;

create trigger mark_listen_later_logged
  after insert on relistened.listens
  for each row execute function relistened.mark_listen_later_logged();

-- migrate:down

-- Left empty on purpose: undoing this would delete the list and the favourites
