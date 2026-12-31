/** An album chosen to log, which may not have been logged before. */
export interface PickedAlbum {
  /** MusicBrainz's ID, or null if the album was added by hand. */
  releaseGroupId: string | null;
  title: string;
  artist: string;
  /** Such as Album, EP or Live. */
  type: string | null;
}

export interface NewListen {
  /** Such as 2026-03-01. */
  listenedOn: string;
  score: number;
  note: string | null;
  /** Titles of the tracks picked, in the album's order. */
  favouriteTracks: string[];
}

export interface Listen extends NewListen {
  id: number;
}

export interface SavedAlbum extends PickedAlbum {
  id: number;
}

export interface Album extends SavedAlbum {
  /** Titles in order, or null until they've been fetched. */
  tracks: string[] | null;
  /** Whether it had been heard before it was first logged. */
  heardBefore: boolean;
  /** Oldest first. */
  listens: Listen[];
}

/** What a listen's form can change about its album. Null leaves that part alone. */
export interface AlbumChanges {
  tracks: string[] | null;
  heardBefore: boolean | null;
}

/** What Top albums is narrowed to. Null leaves that part open. */
export interface AlbumFilters {
  artist: string | null;
  lowest: number | null;
  highest: number | null;
}

export interface RankedAlbum {
  album: Album;
  latest: Listen;
}

/**
 * The saved album that a new listen belongs to. Albums match by MusicBrainz ID,
 * or by title and artist if either was added by hand.
 */
export function findSaved(
  albums: Album[],
  picked: PickedAlbum,
): Album | undefined {
  const sameId = albums.find(
    (album) =>
      album.releaseGroupId !== null &&
      album.releaseGroupId === picked.releaseGroupId,
  );
  if (sameId) return sameId;

  const sameName = albums.filter(
    (album) =>
      (album.releaseGroupId === null || picked.releaseGroupId === null) &&
      isSameName(album.title, picked.title) &&
      isSameName(album.artist, picked.artist),
  );
  // Different albums can share a name, so take the one played last
  return sameName.toSorted((a, b) =>
    lastPlayed(b).localeCompare(lastPlayed(a)),
  )[0];
}

/**
 * Albums that have been logged, highest latest score first. Of two with the
 * same score, the one played last comes first.
 */
export function rankByLatestScore(albums: Album[]): RankedAlbum[] {
  return albums
    .flatMap((album) => {
      // An album has no listens if saving its first one failed
      const latest = album.listens.at(-1);
      return latest ? [{ album, latest }] : [];
    })
    .toSorted(
      (a, b) =>
        b.latest.score - a.latest.score ||
        b.latest.listenedOn.localeCompare(a.latest.listenedOn),
    );
}

/** The albums that fit every filter, by their latest scores. */
export function filterRanked(
  ranked: RankedAlbum[],
  { artist, lowest, highest }: AlbumFilters,
): RankedAlbum[] {
  return ranked.filter(
    ({ album, latest }) =>
      (artist === null || isSameName(album.artist, artist)) &&
      (lowest === null || latest.score >= lowest) &&
      (highest === null || latest.score <= highest),
  );
}

/** Each name once, in alphabetical order. */
export function uniqueNames(names: string[]): string[] {
  const unique = new Map<string, string>();
  for (const name of names) {
    const key = plainName(name);
    if (!unique.has(key)) unique.set(key, name);
  }
  return [...unique.values()].toSorted((a, b) => a.localeCompare(b));
}

/** Whether two names match, ignoring capitals and styles of punctuation. */
export function isSameName(a: string, b: string): boolean {
  return plainName(a) === plainName(b);
}

function lastPlayed(album: Album): string {
  return album.listens.at(-1)?.listenedOn ?? "";
}

/**
 * A name without its capitals and styles of punctuation, for matching.
 * MusicBrainz uses curly quotes and long dashes, which nobody types.
 */
export function plainName(name: string): string {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}
