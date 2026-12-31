import { Cover } from "../components/Cover.tsx";
import { LoadError } from "../components/LoadError.tsx";
import { useAlbums } from "../data/useAlbums.ts";
import { rankByLatestScore } from "../lib/albums.ts";
import { albumHash } from "../lib/route.ts";
import "../styles/album-list.css";

/** Every logged album, highest latest score first. */
export function TopAlbums({ owner }: { owner: boolean | null }) {
  const { albums, failed, reload } = useAlbums();

  function list() {
    if (failed) {
      return <LoadError message="Couldn't load the albums." onRetry={reload} />;
    }
    if (!albums) return <p className="lede">Loading…</p>;
    const ranked = rankByLatestScore(albums);
    if (ranked.length === 0) {
      return <p className="lede">No albums have been logged yet.</p>;
    }
    return (
      <ol className="album-list">
        {ranked.map(({ album, latest }) => (
          <li key={album.id}>
            <a className="album-row" href={albumHash(album.id)}>
              <Cover releaseGroupId={album.releaseGroupId} />
              <span className="details">
                <strong>{album.title}</strong>
                <span>{album.artist}</span>
              </span>
              <span className="score">{latest.score.toFixed(1)}</span>
            </a>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>Top albums</h1>
        {owner && (
          <a className="link-button" href="#/search">
            Log an album
          </a>
        )}
      </div>
      {list()}
    </>
  );
}
