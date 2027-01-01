import { useEffect, useState } from "react";
import { loadPlays, MOST_PLAYS, type RecentPlays } from "./listenbrainz.ts";

/**
 * Recent plays, or null until they've loaded. Suggestions are only looked for
 * when the owner visits, so anyone else just gets the last play. `owner` is
 * null until that's known.
 */
export function useRecentPlays(owner: boolean | null) {
  const [recent, setRecent] = useState<RecentPlays | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (owner === null) return;
    const controller = new AbortController();
    loadPlays(owner ? MOST_PLAYS : 1, controller.signal).then(
      setRecent,
      (error) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setFailed(true);
      },
    );
    return () => controller.abort();
  }, [owner, attempt]);

  function retry() {
    setFailed(false);
    setAttempt(attempt + 1);
  }

  return { recent, failed, retry };
}
