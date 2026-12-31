import { useEffect, useState } from "react";
import { searchAlbums, type FoundAlbum } from "../data/musicbrainz.ts";
import { useListenLater } from "../data/useListenLater.ts";
import { logHash } from "../lib/route.ts";
import "../styles/album-list.css";
import { Cover } from "./Cover.tsx";
import { LoadError } from "./LoadError.tsx";
import { SaveForLater } from "./SaveForLater.tsx";

const MOST_SHOWN = 20;

interface SearchResultsProps {
  text: string;
  onRetry(): void;
}

/** Searches once, when it's first shown. */
export function SearchResults({ text, onRetry }: SearchResultsProps) {
  const [albums, setAlbums] = useState<FoundAlbum[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // If this can't load, saving an album that's already there does no harm
  const { saved } = useListenLater();

  useEffect(() => {
    const controller = new AbortController();
    searchAlbums(text, controller.signal, () => setBusy(true)).then(
      setAlbums,
      () => {
        if (!controller.signal.aborted) setFailed(true);
      },
    );
    return () => controller.abort();
  }, [text]);

  if (failed) {
    return (
      <LoadError
        message="MusicBrainz, the album catalogue, didn't answer."
        onRetry={onRetry}
      />
    );
  }
  if (!albums) {
    return (
      <p className="search-status" role="status">
        {busy ? "The album catalogue is busy. Still looking…" : "Looking…"}
      </p>
    );
  }
  if (albums.length === 0) {
    return (
      <p className="search-status" role="status">
        No albums or EPs match “{text}”.
      </p>
    );
  }
  return (
    <>
      <ul className="album-list">
        {albums.slice(0, MOST_SHOWN).map((album) => (
          <li key={album.releaseGroupId}>
            <a className="album-row" href={logHash(album)}>
              <Cover releaseGroupId={album.releaseGroupId} />
              <span className="details">
                <strong>{album.title}</strong>
                <span>{album.artist}</span>
                <span>
                  {album.type}
                  {album.year && ` · ${album.year}`}
                </span>
              </span>
            </a>
            <SaveForLater
              album={album}
              saved={
                saved?.some(
                  (later) =>
                    later.album.releaseGroupId === album.releaseGroupId,
                ) ?? false
              }
            />
          </li>
        ))}
      </ul>
      {albums.length > MOST_SHOWN && (
        <p className="search-status">
          Only the best-known matches are shown. To narrow them down, search for
          the title and artist together.
        </p>
      )}
    </>
  );
}
