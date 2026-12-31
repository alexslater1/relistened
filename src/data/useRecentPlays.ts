import { useCallback, useEffect, useState } from "react";
import { loadPlays, MOST_PLAYS, type RecentPlays } from "./listenbrainz.ts";

/**
 * Recent plays, or null until they've loaded. Suggestions are only looked for
 * when the owner visits, so anyone else just gets the last play. `owner` is
 * null until that's known.
 */
export function useRecentPlays(owner: boolean | null) {
  const [recent, setRecent] = useState<RecentPlays | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    if (owner === null) return;
    loadPlays(owner ? MOST_PLAYS : 1).then(setRecent, (error) => {
      console.error(error);
      setFailed(true);
    });
  }, [owner]);

  useEffect(() => {
    load();
  }, [load]);

  function retry() {
    setFailed(false);
    load();
  }

  return { recent, failed, retry };
}
