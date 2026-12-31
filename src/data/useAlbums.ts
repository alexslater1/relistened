import { useEffect, useState } from "react";
import type { Album } from "../lib/albums.ts";
import { loadAlbums } from "./albums.ts";

/** Every saved album, or null until they've loaded. */
export function useAlbums() {
  const [albums, setAlbums] = useState<Album[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    loadAlbums().then(setAlbums, (error) => {
      console.error(error);
      setFailed(true);
    });
  }, [attempt]);

  function retry() {
    setFailed(false);
    setAttempt(attempt + 1);
  }

  return { albums, failed, retry };
}
