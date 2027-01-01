import { ScoreSpread } from "../charts/ScoreSpread.tsx";
import { ArtistRanking } from "../components/ArtistRanking.tsx";
import { LoadError } from "../components/LoadError.tsx";
import { PeriodFilter } from "../components/PeriodFilter.tsx";
import { useAlbums } from "../data/useAlbums.ts";
import type { Album } from "../lib/albums.ts";
import { wholeLog, type Period } from "../lib/period.ts";
import {
  artistStats,
  countTotals,
  rankByAverage,
  rankByListens,
  spreadScores,
} from "../lib/stats.ts";
import "../styles/stats.css";

/** How much was listened to in a period, or ever if it's null. */
export function Stats({ period }: { period: Period | null }) {
  const { albums, failed, retry } = useAlbums();

  function stats() {
    if (failed) {
      return <LoadError message="Couldn't load the stats." onRetry={retry} />;
    }
    if (!albums) return <p className="lede">Loading…</p>;
    if (!wholeLog(albums)) {
      return <p className="lede">No listens have been logged yet.</p>;
    }
    return (
      <>
        <PeriodFilter period={period} albums={albums} />
        {totals(albums)}
      </>
    );
  }

  function totals(albums: Album[]) {
    const { listens, albums: unique, newAlbums } = countTotals(albums, period);
    if (listens === 0) {
      return <p className="lede">No listens in this period.</p>;
    }
    const artists = artistStats(albums, period);
    return (
      <>
        <dl className="totals">
          <div>
            <dt>Total listens</dt>
            <dd>{listens.toLocaleString("en-GB")}</dd>
          </div>
          <div>
            <dt>Unique albums</dt>
            <dd>{unique.toLocaleString("en-GB")}</dd>
          </div>
          <div>
            <dt>New albums</dt>
            <dd>{newAlbums.toLocaleString("en-GB")}</dd>
          </div>
        </dl>
        <p className="stats-note">
          An album heard before it was logged here doesn't count as new.
        </p>
        <h2 className="stats-heading">Score spread</h2>
        <ScoreSpread spread={spreadScores(albums, period)} />
        <p className="stats-note">
          Each album counts once, by its latest score in the period. 8 covers
          8.0 and 8.5, and 10 is only 10.0.
        </p>
        <h2 className="stats-heading">Top artists by average score</h2>
        <ArtistRanking artists={rankByAverage(artists)} shows="average" />
        <h2 className="stats-heading">Top artists by listens</h2>
        <ArtistRanking artists={rankByListens(artists)} shows="listens" />
      </>
    );
  }

  return (
    <>
      <h1>Stats</h1>
      {stats()}
    </>
  );
}
