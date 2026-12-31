-- Made-up listens for trying the app on this computer
with new_albums as (
  insert into relistened.albums (title, artist, type, heard_before, tracks)
  select * from (values
    ('Paper Lanterns', 'The Tin Harbour', 'Album', false, array['Harbour Wall', 'Paper Lanterns', 'Slow Ferry', 'Rope and Tar', 'Every Window Lit', 'Low Tide, Late Train', 'Last One Out']),
    ('Night Buses', 'Mara Quill', 'Album', true, array['N29', 'Top Deck', 'Someone Else''s Umbrella', 'Request Stop', 'Night Buses']),
    ('Night Buses: Live in Leeds', 'Mara Quill', 'Live', false, null),
    ('Copper Wire', 'Static Orchard', 'EP', false, array['Copper Wire', 'Hum', 'Earth', 'Fuse']),
    ('Saltwater', 'Ines Calder', 'Album', false, null),
    -- suggested but never logged
    ('Low Season', 'The Tin Harbour', 'Album', false, null),
    -- only saved to listen to later
    ('Blue Hour Radio', 'Odd Weather', 'Album', false, null),
    ('Tape from the Loft', 'Dad''s Old Band', null, true, null),
    ('Songs for a Very Long Walk Home Past the Edge of a Phone Screen', 'Benedict Farrow and the Northern Lights Ensemble', 'Compilation', false, null)
  ) as album (title, artist, type, heard_before, tracks)
  -- so running this twice doesn't add everything twice
  where not exists (select from relistened.albums)
  returning id, title
)
insert into relistened.listens
  (album_id, listened_on, score, note, favourite_tracks, created_at)
select
  new_albums.id, current_date - listen.days_ago, listen.score, listen.note,
  listen.favourites,
  now() - listen.days_ago * interval '1 day' - (2 - listen.nth) * interval '1 hour'
from (values
  ('Paper Lanterns', 340, 1, 6.5, 'Too long, but the last two songs are great.', array['Low Tide, Late Train', 'Last One Out']),
  ('Paper Lanterns', 211, 1, 7.8, null, '{}'),
  ('Paper Lanterns', 96, 1, 8.3, 'Makes sense on headphones.', array['Slow Ferry', 'Last One Out']),
  ('Paper Lanterns', 5, 1, 9.1, null, '{}'),
  ('Night Buses', 150, 1, 9.4, 'Every song.', array['N29', 'Top Deck', 'Someone Else''s Umbrella', 'Request Stop', 'Night Buses']),
  ('Night Buses', 32, 1, 8.6, null, '{}'),
  -- twice in one day
  ('Night Buses', 32, 2, 8.9, 'Better the second time round.', array['Request Stop']),
  ('Night Buses: Live in Leeds', 30, 1, 7.0, null, '{}'),
  ('Copper Wire', 74, 1, 5.2, null, '{}'),
  ('Copper Wire', 12, 1, 3.9, 'Went off it.', '{}'),
  ('Saltwater', 0, 1, 10.0, null, '{}'),
  ('Tape from the Loft', 60, 1, 0.0, 'Mostly hiss.', '{}'),
  ('Songs for a Very Long Walk Home Past the Edge of a Phone Screen', 18, 1, 6.7, null, '{}')
) as listen (title, days_ago, nth, score, note, favourites)
join new_albums using (title);
