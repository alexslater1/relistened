import { useCallback, useEffect, useState } from "react";
import { loadLastPlay } from "./listenbrainz.ts";

/** When the last play was, undefined until it's loaded or null if there's none. */
export function useLastPlay() {
  const [lastPlay, setLastPlay] = useState<Date | null>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    loadLastPlay().then(setLastPlay, (error) => {
      console.error(error);
      setFailed(true);
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function retry() {
    setFailed(false);
    load();
  }

  return { lastPlay, failed, retry };
}
