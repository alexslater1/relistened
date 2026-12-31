import { AlbumFilter } from "../components/AlbumFilter.tsx";
import { Cover } from "../components/Cover.tsx";
import { DownloadLog } from "../components/DownloadLog.tsx";
import { LoadError } from "../components/LoadError.tsx";
import { useAlbums } from "../data/useAlbums.ts";
import {
  filterRanked,
  rankByLatestScore,
  type AlbumFilters,
} from "../lib/albums.ts";
import { albumHash } from "../lib/route.ts";
import "../styles/album-list.css";

interface TopAlbumsProps {
  filters: AlbumFilters;
  owner: boolean | null;
}

/** The logged albums that fit the filters, highest latest score first. */
export function TopAlbums({ filters, owner }: TopAlbumsProps) {
  const { albums, failed, retry } = useAlbums();

  function list() {
    if (failed) {
      return <LoadError message="Couldn't load the albums." onRetry={retry} />;
    }
    if (!albums) return <p className="lede">Loading…</p>;
    const ranked = rankByLatestScore(albums);
    if (ranked.length === 0) {
      return <p className="lede">No albums have been logged yet.</p>;
    }
    const shown = filterRanked(ranked, filters);
    return (
      <>
        <AlbumFilter filters={filters} ranked={ranked} shown={shown.length} />
        <ol className="album-list">
          {shown.map(({ album, latest }) => (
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
      </>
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
      {albums && owner && <DownloadLog />}
    </>
  );
}
