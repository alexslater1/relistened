import type { useTracks } from "../data/useTracks.ts";
import "../styles/favourite-tracks.css";
import { LoadError } from "./LoadError.tsx";

interface FavouriteTracksProps extends Pick<
  ReturnType<typeof useTracks>,
  "tracks" | "loading" | "failed" | "retry"
> {
  /** The titles ticked to start with. */
  initial: string[];
}

/** Tick boxes for an album's tracks, each named "favourite" in the form. */
export function FavouriteTracks({
  tracks,
  loading,
  failed,
  retry,
  initial,
}: FavouriteTracksProps) {
  // Earlier picks stay on offer even if the track list has changed. Two tracks
  // can share a title, and then they share a box.
  const titles = [...new Set([...tracks, ...initial])];
  if (titles.length === 0 && !loading && !failed) return null;

  return (
    <fieldset className="favourite-tracks">
      <legend>Favourite tracks (optional)</legend>
      {titles.map((title) => (
        <label key={title} className="tick">
          <input
            type="checkbox"
            name="favourite"
            value={title}
            defaultChecked={initial.includes(title)}
          />
          {title}
        </label>
      ))}
      {loading && <p role="status">Fetching the track list…</p>}
      {failed && (
        <LoadError
          message="Couldn't fetch the track list. You can save without it."
          onRetry={retry}
        />
      )}
    </fieldset>
  );
}
