import { useState } from "react";
import { Cover } from "../components/Cover.tsx";
import { LoadError } from "../components/LoadError.tsx";
import { SuggestionActions } from "../components/SuggestionActions.tsx";
import { SuggestionFinder } from "../components/SuggestionFinder.tsx";
import { useRecentPlays } from "../data/useRecentPlays.ts";
import { useSuggestions } from "../data/useSuggestions.ts";
import { dayAndTime } from "../lib/dates.ts";
import { albumHash } from "../lib/route.ts";
import "../styles/album-list.css";
import "../styles/suggested.css";

/** Albums that were mostly played, and when the last play arrived. */
export function Suggested({ owner }: { owner: boolean | null }) {
  const { recent, failed, retry } = useRecentPlays(owner);
  const saved = useSuggestions();
  const [attempt, setAttempt] = useState(0);

  function received() {
    if (failed) {
      return (
        <LoadError message="Plays can't be read just now." onRetry={retry} />
      );
    }
    if (!recent) return <p className="lede">Loading…</p>;
    if (!recent.lastPlay) return <p className="lede">No plays received yet.</p>;
    return (
      <p className="lede">Last play received: {dayAndTime(recent.lastPlay)}</p>
    );
  }

  function list() {
    if (saved.failed) {
      return (
        <LoadError
          message="Couldn't load the suggestions."
          onRetry={saved.retry}
        />
      );
    }
    if (!saved.suggestions) return <p className="lede">Loading…</p>;
    if (saved.suggestions.length === 0) {
      return <p className="lede">No albums to suggest at the moment.</p>;
    }
    return (
      <ul className="album-list">
        {saved.suggestions.map((suggestion) => {
          const { id, startedAt, album } = suggestion;
          return (
            <li key={id}>
              <a className="album-row" href={albumHash(album.id)}>
                <Cover releaseGroupId={album.releaseGroupId} />
                <span className="details">
                  <strong>{album.title}</strong>
                  <span>{album.artist}</span>
                  <span>Played {dayAndTime(new Date(startedAt))}</span>
                </span>
              </a>
              {owner && (
                <SuggestionActions
                  suggestion={suggestion}
                  onDismissed={saved.reload}
                />
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <>
      <h1>Suggested</h1>
      {received()}
      {owner && recent && (
        <SuggestionFinder
          key={attempt}
          plays={recent.plays}
          onSaved={saved.reload}
          onRetry={() => setAttempt(attempt + 1)}
        />
      )}
      {list()}
      <p className="plays-source">
        An album is suggested once about three quarters of it has been played
        within a day. Plays come from Spotify through{" "}
        <a href="https://listenbrainz.org/user/alexslater1/">ListenBrainz</a>,
        and can take a few hours to arrive.
      </p>
    </>
  );
}
