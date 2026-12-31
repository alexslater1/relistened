import { useState } from "react";
import { Cover } from "../components/Cover.tsx";
import { ListenForm } from "../components/ListenForm.tsx";
import { LoadError } from "../components/LoadError.tsx";
import { logListen } from "../data/albums.ts";
import { useAlbums } from "../data/useAlbums.ts";
import { findSaved, type NewListen, type PickedAlbum } from "../lib/albums.ts";
import { longDate, today } from "../lib/dates.ts";
import "../styles/log.css";

/** The form for logging a listen to an album, whether or not it's new. */
export function Log({ album }: { album: PickedAlbum }) {
  const { albums, failed, reload } = useAlbums();
  const [logged, setLogged] = useState<NewListen | null>(null);

  async function save(listen: NewListen) {
    const problem = await logListen(album, listen);
    if (!problem) setLogged(listen);
    return problem;
  }

  if (failed) {
    return (
      <>
        <h1>Log a listen</h1>
        <LoadError
          message="Couldn't load your earlier listens."
          onRetry={reload}
        />
      </>
    );
  }
  if (!albums) return <p className="lede">Loading…</p>;

  const saved = findSaved(albums, album);
  const { title, artist } = saved ?? album;
  const last = saved?.listens.at(-1);

  return (
    <>
      <h1>{logged ? "Listen logged" : "Log a listen"}</h1>
      <div className="logging">
        <Cover
          releaseGroupId={album.releaseGroupId ?? saved?.releaseGroupId ?? null}
        />
        <div>
          <strong>{title}</strong>
          <span>{artist}</span>
          {last && !logged && (
            <span>
              Last score {last.score.toFixed(1)}, {longDate(last.listenedOn)}
            </span>
          )}
          {logged && (
            <span role="status">
              Scored {logged.score.toFixed(1)}, {longDate(logged.listenedOn)}
            </span>
          )}
        </div>
      </div>
      {logged ? (
        <a className="log-another" href="#/search">
          Log another album
        </a>
      ) : (
        <ListenForm
          initial={{
            listenedOn: today(),
            score: last?.score ?? null,
            note: null,
          }}
          onSave={save}
        />
      )}
    </>
  );
}
