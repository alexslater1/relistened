import { Cover } from "../components/Cover.tsx";
import { ListenLaterActions } from "../components/ListenLaterActions.tsx";
import { LoadError } from "../components/LoadError.tsx";
import { useListenLater } from "../data/useListenLater.ts";
import { longDate, today } from "../lib/dates.ts";
import { albumHash } from "../lib/route.ts";
import "../styles/album-list.css";

/** Albums saved from search, until they're logged or removed. */
export function ListenLater({ owner }: { owner: boolean | null }) {
  const { saved, failed, reload, retry } = useListenLater();

  function list() {
    if (failed) {
      return <LoadError message="Couldn't load the list." onRetry={retry} />;
    }
    if (!saved) return <p className="lede">Loading…</p>;
    if (saved.length === 0) {
      return <p className="lede">No albums are waiting to be heard.</p>;
    }
    return (
      <ul className="album-list">
        {saved.map(({ addedAt, album }) => (
          <li key={album.id}>
            <a className="album-row" href={albumHash(album.id)}>
              <Cover releaseGroupId={album.releaseGroupId} />
              <span className="details">
                <strong>{album.title}</strong>
                <span>{album.artist}</span>
                <span>Saved {longDate(today(new Date(addedAt)))}</span>
              </span>
            </a>
            {owner && <ListenLaterActions album={album} onRemoved={reload} />}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>Listen later</h1>
        {owner && (
          <a className="link-button" href="#/search">
            Find an album
          </a>
        )}
      </div>
      {list()}
    </>
  );
}
