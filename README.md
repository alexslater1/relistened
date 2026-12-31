# Relistened

A log of the albums I listen to. Each listen gets a score out of 10, so I can see how my opinion of an album changes over time.

The site is at [alexslater1.github.io/relistened](https://alexslater1.github.io/relistened/). So far it can search for albums, but not log them.

Albums come from [MusicBrainz](https://musicbrainz.org/) and covers from the [Cover Art Archive](https://coverartarchive.org/). MusicBrainz is often busy, so a search keeps trying for about eight seconds.

## Run it yourself

It needs [Node.js](https://nodejs.org/) 24, the version in `.nvmrc`.

```
npm install    # once
npm run dev    # then open http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm test` | Runs the tests with Vitest |
| `npm run lint` | Runs ESLint and checks formatting with Prettier |
| `npm run format` | Formats the code with Prettier |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run build` | Checks types and builds the site into `dist/` |

Every push to `main` that passes the checks is published to GitHub Pages by `.github/workflows/ci.yml`.
