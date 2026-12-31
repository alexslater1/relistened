import { useEffect, useState } from "react";
import { loadTracks } from "./musicbrainz.ts";

/**
 * An album's track list, fetched from MusicBrainz if it isn't `saved` yet.
 * `fetched` is null until it arrives, and for an album added by hand.
 */
export function useTracks(
  releaseGroupId: string | null,
  saved: string[] | null,
) {
  const [fetched, setFetched] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(1);
  const missing = saved === null && releaseGroupId !== null;

  useEffect(() => {
    if (!missing) return;
    const controller = new AbortController();
    loadTracks(releaseGroupId, controller.signal).then(setFetched, (error) => {
      if (controller.signal.aborted) return;
      console.error(error);
      setFailed(true);
    });
    return () => controller.abort();
  }, [missing, releaseGroupId, attempt]);

  function retry() {
    setFailed(false);
    setAttempt(attempt + 1);
  }

  return {
    tracks: saved ?? fetched ?? [],
    fetched,
    loading: missing && fetched === null && !failed,
    failed,
    retry,
  };
}
