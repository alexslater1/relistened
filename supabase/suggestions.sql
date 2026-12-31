-- Made-up suggestions, for the albums in seed.sql
insert into relistened.suggestions
  (album_id, started_at, ended_at, dismissed_at, listen_id)
select
  albums.id, played.started_at, played.started_at + interval '45 minutes',
  case when played.outcome = 'dismissed' then now() end,
  case when played.outcome = 'scored' then (
    select id from relistened.listens
    where album_id = albums.id
    order by listened_on desc limit 1
  ) end
from (values
  ('Low Season', now() - interval '3 hours', 'waiting'),
  -- twice in a row
  ('Night Buses', now() - interval '27 hours', 'waiting'),
  ('Night Buses', now() - interval '26 hours', 'waiting'),
  ('Copper Wire', now() - interval '4 days', 'dismissed'),
  ('Paper Lanterns', now() - interval '5 days', 'scored')
) as played (title, started_at, outcome)
join relistened.albums using (title)
where not exists (select from relistened.suggestions);
