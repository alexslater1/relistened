import { useCallback, useEffect, useState } from "react";
import { loadSuggestions, type Suggestion } from "./suggestions.ts";

/** Suggestions still to be scored or dismissed, or null until they've loaded. */
export function useSuggestions() {
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [failed, setFailed] = useState(false);

  /** Loads them again, keeping the old ones until the new ones arrive. */
  const reload = useCallback(
    () =>
      loadSuggestions().then(
        (loaded) => {
          setSuggestions(loaded);
          setFailed(false);
        },
        (error) => {
          console.error(error);
          setFailed(true);
        },
      ),
    [],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  /** Starts again after a failure, showing that it's loading. */
  function retry() {
    setSuggestions(null);
    setFailed(false);
    reload();
  }

  return { suggestions, failed, reload, retry };
}
