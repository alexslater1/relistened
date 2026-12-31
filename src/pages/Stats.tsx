import { LoadError } from "../components/LoadError.tsx";
import { PeriodFilter } from "../components/PeriodFilter.tsx";
import { useAlbums } from "../data/useAlbums.ts";
import type { Album } from "../lib/albums.ts";
import { wholeLog, type Period } from "../lib/period.ts";
import { countTotals } from "../lib/stats.ts";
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
        <p className="totals-note">
          An album heard before it was logged here doesn't count as new.
        </p>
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
