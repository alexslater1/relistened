import { useState } from "react";
import { ScoreChart } from "../charts/ScoreChart.tsx";
import { Cover } from "../components/Cover.tsx";
import { LoadError } from "../components/LoadError.tsx";
import { useAlbums } from "../data/useAlbums.ts";
import type { Album } from "../lib/albums.ts";
import { longDate } from "../lib/dates.ts";
import { logHash } from "../lib/route.ts";
import "../styles/album-page.css";

interface AlbumPageProps {
  id: number;
  owner: boolean | null;
}

/** An album's scores over time, with one listen in full below. */
export function AlbumPage({ id, owner }: AlbumPageProps) {
  const { albums, failed, retry } = useAlbums();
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
          </div>
        </header>
        {album.listens.length > 0 ? (
          <Scores listens={album.listens} />
        ) : (
          <p className="lede">No listens have been logged yet.</p>
        )}
        {owner && (
          <a className="link-button" href={logHash(album)}>
            Log again
          </a>
        )}
      </>
    );
  }

  return (
    <>
      <a className="back-link" href="#">
        ← Top albums
      </a>
      {content()}
    </>
  );
}

function Scores({ listens }: Pick<Album, "listens">) {
  const [selected, setSelected] = useState(listens.length - 1);
  const listen = listens[selected];

  return (
    <>
      <ScoreChart
        listens={listens}
        selected={selected}
        onSelect={setSelected}
      />
      {listens.length > 1 && (
        <div className="listen-steps">
          <button
            type="button"
            disabled={selected === 0}
            onClick={() => setSelected(selected - 1)}
          >
            Earlier
          </button>
          <span>
            Listen {selected + 1} of {listens.length}
          </span>
          <button
            type="button"
            disabled={selected === listens.length - 1}
            onClick={() => setSelected(selected + 1)}
          >
            Later
          </button>
        </div>
      )}
      <section className="listen" aria-label="Listen" aria-live="polite">
        <p className="listen-score">{listen.score.toFixed(1)}</p>
        <p>{longDate(listen.listenedOn)}</p>
        {listen.note && <p className="note">{listen.note}</p>}
      </section>
    </>
  );
}
