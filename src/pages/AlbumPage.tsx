import { useState } from "react";
import { ScoreChart } from "../charts/ScoreChart.tsx";
import { Cover } from "../components/Cover.tsx";
import { ListenActions } from "../components/ListenActions.tsx";
import { ListenForm } from "../components/ListenForm.tsx";
import { LoadError } from "../components/LoadError.tsx";
import { updateListen } from "../data/albums.ts";
import { useAlbums } from "../data/useAlbums.ts";
import type { Album, AlbumChanges, NewListen } from "../lib/albums.ts";
import { longDate } from "../lib/dates.ts";
import { logHash } from "../lib/route.ts";
import "../styles/album-page.css";

interface AlbumPageProps {
  id: number;
  /** The listen to show first, if the page was opened from the diary. */
  listenId: number | null;
  owner: boolean | null;
}

/** An album's scores over time, with one listen in full below. */
export function AlbumPage({ id, listenId, owner }: AlbumPageProps) {
  const { albums, failed, reload, retry } = useAlbums();
  const [editing, setEditing] = useState(false);
  const album = albums?.find((saved) => saved.id === id);

  function content() {
    if (failed) {
      return <LoadError message="Couldn't load the album." onRetry={retry} />;
    }
    if (!albums) return <p className="lede">Loading…</p>;
    if (!album)
      return <p className="lede">This album isn&apos;t in the log.</p>;
    return (
      <>
        <header className="album-head">
          <Cover releaseGroupId={album.releaseGroupId} />
          <div>
            <h1>{album.title}</h1>
            <p>{album.artist}</p>
            {album.type && <p>{album.type}</p>}
            {album.heardBefore && <p>Heard before logging</p>}
          </div>
        </header>
        {album.listens.length > 0 ? (
          <Scores
            album={album}
            openedAt={listenId}
            owner={owner}
            editing={editing}
            onEditing={setEditing}
            onChange={reload}
          />
        ) : (
          <p className="lede">No listens have been logged yet.</p>
        )}
        {owner && !editing && (
          <a className="link-button" href={logHash(album)}>
            {album.listens.length > 0 ? "Log again" : "Log a listen"}
          </a>
        )}
      </>
    );
  }

  return (
    <>
      <a className="back-link" href={listenId ? "#/diary" : "#"}>
        {listenId ? "← Diary" : "← Top albums"}
      </a>
      {content()}
    </>
  );
}

interface ScoresProps {
  album: Album;
  /** The listen to select first, or null for the latest. */
  openedAt: number | null;
  owner: boolean | null;
  editing: boolean;
  onEditing(editing: boolean): void;
  /** Loads the listens again after one has been changed or deleted. */
  onChange(): Promise<void>;
}

function Scores({
  album,
  openedAt,
  owner,
  editing,
  onEditing,
  onChange,
}: ScoresProps) {
  const { listens } = album;
  // Kept by ID, as changing a listen's date can move it along the chart
  const [selectedId, setSelectedId] = useState(openedAt);
  const found = listens.findIndex((listen) => listen.id === selectedId);
  const selected = found === -1 ? listens.length - 1 : found;
  const listen = listens[selected];

  function select(index: number) {
    setSelectedId(listens[index].id);
  }

  async function save(changed: NewListen, changes: AlbumChanges) {
    const problem = await updateListen(listen.id, changed, changes);
    if (problem) return problem;
    setSelectedId(listen.id);
    await onChange();
    onEditing(false);
    return null;
  }

  if (owner && editing) {
    return (
      <>
        <h2 className="edit-heading">Edit listen</h2>
        <ListenForm
          initial={listen}
          releaseGroupId={album.releaseGroupId}
          tracks={album.tracks}
          heardBefore={selected === 0 ? album.heardBefore : null}
          onSave={save}
          onCancel={() => onEditing(false)}
        />
      </>
    );
  }

  return (
    <>
      <ScoreChart listens={listens} selected={selected} onSelect={select} />
      {listens.length > 1 && (
        <div className="listen-steps">
          <button
            type="button"
            disabled={selected === 0}
            onClick={() => select(selected - 1)}
          >
            Earlier
          </button>
          <span>
            Listen {selected + 1} of {listens.length}
          </span>
          <button
            type="button"
            disabled={selected === listens.length - 1}
            onClick={() => select(selected + 1)}
          >
            Later
          </button>
        </div>
      )}
      <section className="listen" aria-label="Listen" aria-live="polite">
        <p className="listen-score">{listen.score.toFixed(1)}</p>
        <p>{longDate(listen.listenedOn)}</p>
        {listen.note && <p className="note">{listen.note}</p>}
        {listen.favouriteTracks.length > 0 && (
          <>
            <h2>Favourite tracks</h2>
            <ul>
              {listen.favouriteTracks.map((title) => (
                <li key={title}>{title}</li>
              ))}
            </ul>
          </>
        )}
      </section>
      {owner && (
        <ListenActions
          key={listen.id}
          listen={listen}
          onEdit={() => onEditing(true)}
          onDeleted={onChange}
        />
      )}
    </>
  );
}
