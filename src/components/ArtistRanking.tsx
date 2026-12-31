import { useState } from "react";
import type { ArtistStats } from "../lib/stats.ts";
import "../styles/artist-ranking.css";

const SHOWN_AT_FIRST = 10;

interface ArtistRankingProps {
  /** Best first. */
  artists: ArtistStats[];
  /** The number they're ranked by. */
  shows: "average" | "listens";
}

/** The top artists, with a button for the rest. */
export function ArtistRanking({ artists, shows }: ArtistRankingProps) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? artists : artists.slice(0, SHOWN_AT_FIRST);

  return (
    <>
      <ol className="artist-ranking">
        {shown.map(({ artist, albums, average, listens }) => (
          <li key={artist}>
            <span className="artist">{artist}</span>
            {shows === "average" && (
              <span className="albums">
                {albums === 1
                  ? "1 album"
                  : `${albums.toLocaleString("en-GB")} albums`}
              </span>
            )}
            <strong>
              {shows === "average"
                ? average.toFixed(2)
                : listens.toLocaleString("en-GB")}
            </strong>
          </li>
        ))}
      </ol>
      {artists.length > SHOWN_AT_FIRST && (
        <button
          type="button"
          className="show-all"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll
            ? `Show the top ${SHOWN_AT_FIRST}`
            : `Show all ${artists.length.toLocaleString("en-GB")} artists`}
        </button>
      )}
    </>
  );
}
