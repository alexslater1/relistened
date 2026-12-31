import { useCallback, useEffect, useState } from "react";
import type { Album } from "../lib/albums.ts";
import { loadAlbums } from "./albums.ts";

/** Every saved album, or null until they've loaded. */
export function useAlbums() {
  const [albums, setAlbums] = useState<Album[] | null>(null);
  const [failed, setFailed] = useState(false);

  /** Loads them again, keeping the old ones until the new ones arrive. */
  const reload = useCallback(
    () =>
      loadAlbums().then(
        (loaded) => {
          setAlbums(loaded);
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
    setAlbums(null);
    setFailed(false);
    reload();
  }

  return { albums, failed, reload, retry };
}
