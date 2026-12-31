-- Made-up albums to listen to later, from seed.sql
insert into relistened.listen_later (album_id, added_at)
select albums.id, now() - saved.days_ago * interval '1 day'
from (values
  ('Blue Hour Radio', 9),
  ('Low Season', 2),
  -- logged before, and saved to hear again
  ('Copper Wire', 1)
) as saved (title, days_ago)
join relistened.albums using (title)
where not exists (select from relistened.listen_later);
