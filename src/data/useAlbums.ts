import { loadAlbums } from "./albums.ts";
import { useLoaded } from "./useLoaded.ts";

/** Every saved album, or null until they've loaded. */
export function useAlbums() {
  const { loaded: albums, ...rest } = useLoaded(loadAlbums);
  return { albums, ...rest };
}
