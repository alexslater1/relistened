import { useCallback, useEffect, useState } from "react";

/**
 * What `load` returns, or null until it has loaded. `load` has to be the same
 * function each time, as a new one loads everything again.
 */
export function useLoaded<Loaded>(load: () => Promise<Loaded>) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);

  /** Loads again, keeping what's there until the new version arrives. */
  const reload = useCallback(
    () =>
      load().then(
        (latest) => {
          setLoaded(latest);
          setFailed(false);
        },
        (error) => {
          console.error(error);
          setFailed(true);
        },
      ),
    [load],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  /** Starts again after a failure, showing that it's loading. */
  function retry() {
    setLoaded(null);
    setFailed(false);
    reload();
  }

  return { loaded, failed, reload, retry };
}
