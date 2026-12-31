import { useState } from "react";
import { Cover } from "../components/Cover.tsx";
import { ListenForm } from "../components/ListenForm.tsx";
import { LoadError } from "../components/LoadError.tsx";
import { logListen } from "../data/albums.ts";
import { linkListen, type Suggestion } from "../data/suggestions.ts";
import { useAlbums } from "../data/useAlbums.ts";
import {
  findSaved,
  type AlbumChanges,
  type NewListen,
  type PickedAlbum,
} from "../lib/albums.ts";
import { longDate, today } from "../lib/dates.ts";
import "../styles/log.css";

interface LogProps {
  album: PickedAlbum;
  /** The suggestion being scored, if the album came from one. */
  suggestion?: Pick<Suggestion, "id" | "startedAt">;
}

/** The form for logging a listen to an album, whether or not it's new. */
export function Log({ album, suggestion }: LogProps) {
  const { albums, failed, retry } = useAlbums();
  const [logged, setLogged] = useState<NewListen | null>(null);
  const [stillSuggested, setStillSuggested] = useState(false);

  async function save(listen: NewListen, changes: AlbumChanges) {
    const result = await logListen(album, listen, changes);
    if ("problem" in result) return result.problem;
    // The listen is safe by now, so saving again would log it twice
    if (suggestion && !(await linkListen(suggestion.id, result.id))) {
      setStillSuggested(true);
    }
    setLogged(listen);
    return null;
  }

  if (failed) {
    return (
      <>
        <h1>Log a listen</h1>
        <LoadError
          message="Couldn't load your earlier listens."
          onRetry={retry}
        />
      </>
    );
  }
  if (!albums) return <p className="lede">Loading…</p>;

  const saved = findSaved(albums, album);
  const { title, artist } = saved ?? album;
  const releaseGroupId = album.releaseGroupId ?? saved?.releaseGroupId ?? null;
  const last = saved?.listens.at(-1);

  return (
    <>
      <h1>{logged ? "Listen logged" : "Log a listen"}</h1>
      <div className="logging">
        <Cover releaseGroupId={releaseGroupId} />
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
      {stillSuggested && (
        <p role="alert">
          The listen is saved, but it&apos;s still in Suggested. You can dismiss
          it there.
        </p>
      )}
      {logged ? (
        <a
          className="log-another"
          href={suggestion ? "#/suggested" : "#/search"}
        >
          {suggestion ? "Back to Suggested" : "Log another album"}
        </a>
      ) : (
        <ListenForm
          initial={{
            listenedOn: today(
              suggestion ? new Date(suggestion.startedAt) : undefined,
            ),
            score: last?.score ?? null,
            note: null,
            favouriteTracks: [],
          }}
          releaseGroupId={releaseGroupId}
          tracks={saved?.tracks ?? null}
          heardBefore={last ? null : (saved?.heardBefore ?? false)}
          onSave={save}
        />
      )}
    </>
  );
}
