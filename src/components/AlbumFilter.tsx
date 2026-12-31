import {
  isSameName,
  uniqueNames,
  type AlbumFilters,
  type RankedAlbum,
} from "../lib/albums.ts";
import { albumsHash } from "../lib/route.ts";
import "../styles/filter.css";
import { replaceHash } from "./useHash.ts";

interface AlbumFilterProps {
  filters: AlbumFilters;
  /** Every logged album, whether or not it fits the filters. */
  ranked: RankedAlbum[];
  /** How many albums fit. */
  shown: number;
}

/** Narrows Top albums by artist and score. The address keeps the choices. */
export function AlbumFilter({ filters, ranked, shown }: AlbumFilterProps) {
  const { artist, lowest, highest } = filters;
  const names = ranked.map(({ album }) => album.artist);
  // The address can name an artist whose listens have all been deleted
  const artists = uniqueNames(artist ? [...names, artist] : names);
  const filtering = artist !== null || lowest !== null || highest !== null;

  function change(changed: Partial<AlbumFilters>) {
    // Replaced, so the back button doesn't undo a filter one key at a time
    replaceHash(albumsHash({ ...filters, ...changed }));
  }

  return (
    <div
      className="filter album-filter"
      role="group"
      aria-label="Filter albums"
    >
      <label className="wide">
        Artist
        <select
          value={artist ? artists.find((name) => isSameName(name, artist)) : ""}
          onChange={(e) => change({ artist: e.target.value || null })}
        >
          <option value="">All artists</option>
          {artists.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <ScoreLimit
        label="Lowest score"
        placeholder="0"
        score={lowest}
        onChange={(lowest) => change({ lowest })}
      />
      <ScoreLimit
        label="Highest score"
        placeholder="10"
        score={highest}
        onChange={(highest) => change({ highest })}
      />
      {filtering && (
        <p>
          <span role="status">
            {shown === 0
              ? "No albums match"
              : `${shown} of ${ranked.length} albums`}
          </span>
          <a href="#/">Clear filters</a>
        </p>
      )}
    </div>
  );
}

interface ScoreLimitProps {
  label: string;
  placeholder: string;
  score: number | null;
  onChange(score: number | null): void;
}

function ScoreLimit({ label, placeholder, score, onChange }: ScoreLimitProps) {
  return (
    <label>
      {label}
      <input
        type="number"
        inputMode="decimal"
        min={0}
        max={10}
        step={0.1}
        placeholder={placeholder}
        value={score ?? ""}
        onChange={(e) =>
          onChange(e.target.value === "" ? null : Number(e.target.value))
        }
      />
    </label>
  );
}
