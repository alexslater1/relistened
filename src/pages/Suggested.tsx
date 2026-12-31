import { LoadError } from "../components/LoadError.tsx";
import { useLastPlay } from "../data/useLastPlay.ts";
import { dayAndTime } from "../lib/dates.ts";
import "../styles/suggested.css";

/** When the last play arrived, so it's clear if they stop. */
export function Suggested() {
  const { lastPlay, failed, retry } = useLastPlay();

  function received() {
    if (failed) {
      return (
        <LoadError message="Plays can't be read just now." onRetry={retry} />
      );
    }
    if (lastPlay === undefined) return <p className="lede">Loading…</p>;
    if (!lastPlay) return <p className="lede">No plays received yet.</p>;
    return <p className="lede">Last play received: {dayAndTime(lastPlay)}</p>;
  }

  return (
    <>
      <h1>Suggested</h1>
      {received()}
      <p className="plays-source">
        Plays come from Spotify through{" "}
        <a href="https://listenbrainz.org/user/alexslater1/">ListenBrainz</a>,
        and can take a few hours to arrive.
      </p>
    </>
  );
}
