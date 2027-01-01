-- migrate:up

alter table relistened.listens
  add constraint listens_score_halves_check check (score % 0.5 = 0);

-- migrate:down

alter table relistened.listens drop constraint listens_score_halves_check;
