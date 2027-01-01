# Relistened

A log of the albums I listen to. Each listen gets a score out of 10, in halves, so I can see how my opinion of an album changes over time.

The site is at [alexslater1.github.io/relistened](https://alexslater1.github.io/relistened/). It opens on every album I've logged, ordered by its latest score, and can be narrowed to one artist or a range of scores. An album's page has a chart of its scores, and picking one shows that listen's date, note and favourite tracks. An album I already knew when I first logged it can be marked as heard before. The diary lists every listen by month, newest first. Stats covers all time, a year, a month or any two dates. It counts my listens, how many different albums they cover and how many of those were new to me, charts how their scores are spread, and ranks artists by average score and by number of listens. Logging in lets me search for an album and log a listen, or edit and delete old ones. Listen later is a list of albums I want to hear, saved from search. Logging one takes it off the list. The Suggested page lists albums I've recently played at least half of on Spotify, and shows when the last play arrived. When I'm logged in, I can score one, which logs it with the date it was played, or dismiss it.

![An album's page, with a line chart of four scores rising from 6.5 to 9 and one listen's score, date and note below](docs/album-page.png)

Albums come from [MusicBrainz](https://musicbrainz.org/) and covers from the [Cover Art Archive](https://coverartarchive.org/). MusicBrainz is often busy, so a search keeps trying for about eight seconds. An album it can't find can be added by hand. Track lists, for picking favourites, come from MusicBrainz too, and are saved with the album the first time it's logged.

Plays come from [ListenBrainz](https://listenbrainz.org/), which reads them from Spotify. An album is suggested once half of its tracks have been played within a day. Its editions can have different numbers of tracks, so the number most of them share is used.

## Log in

Only I can log in, with the link in the top bar, and there's no way to sign up. Logging out only affects the device it's done on.

## Download everything

When I'm logged in, **Download everything logged**, below Top albums, saves one dated JSON file with every album, listen, listen-later entry and suggestion, including dismissed suggestions. It's read fresh from the database, with every field. An `album_id` or `listen_id` is the `id` of that album or listen in the same file. If any of it can't be read, there's a message instead of a file with listens missing.

## Run it yourself

It needs [Node.js](https://nodejs.org/) 24, the version in `.nvmrc`.

```
npm install    # once
npm run dev    # then open http://localhost:5173
```

The site also needs a database for the login and the listens. Set up the local one below, then copy `.env.example` to `.env` and fill it in. `npx supabase status` shows the address (the API URL) and the publishable key.

| Command | What it does |
|---|---|
| `npm test` | Runs the tests with Vitest |
| `npm run lint` | Runs ESLint and checks formatting with Prettier |
| `npm run format` | Formats the code with Prettier |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run build` | Checks types and builds the site into `dist/` |

### Local database

Albums, listens and suggestions are kept in a Postgres database on [Supabase](https://supabase.com/). You can run a copy with made-up ones. It needs [Docker](https://docs.docker.com/get-started/get-docker/).

```
npx supabase start    # the first time downloads a few images
npm run db:migrate    # makes the tables
npm run db:seed       # adds the made-up data and an account
npx supabase stop     # when you're done
```

The made-up account is `owner@example.com`, with the password `password`. It only exists in the local database.

The tables are in `db/migrations/`. Anyone can read them, but only an account marked as the owner can change them. `db/access.test.ts` checks that with `npm test`, which doesn't need Docker.

## Publishing

Every push to `main` that passes the checks is published to GitHub Pages by `.github/workflows/ci.yml`.
