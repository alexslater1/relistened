import { LoadError } from "../components/LoadError.tsx";
import { useAlbums } from "../data/useAlbums.ts";
import { countTotals } from "../lib/stats.ts";
import "../styles/stats.css";

/** How much has been listened to. */
export function Stats() {
  const { albums, failed, retry } = useAlbums();

  function totals() {
    if (failed) {
      return <LoadError message="Couldn't load the stats." onRetry={retry} />;
    }
    if (!albums) return <p className="lede">Loading…</p>;
    const { listens, albums: unique, newAlbums } = countTotals(albums, null);
    if (listens === 0) {
      return <p className="lede">No listens have been logged yet.</p>;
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
      {totals()}
    </>
  );
}
