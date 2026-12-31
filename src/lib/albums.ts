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
}

export interface Listen extends NewListen {
  id: number;
}

export interface Album extends PickedAlbum {
  id: number;
  /** Oldest first. */
  listens: Listen[];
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
      plain(album.title) === plain(picked.title) &&
      plain(album.artist) === plain(picked.artist),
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
export function rankByLatestScore(
  albums: Album[],
): { album: Album; latest: Listen }[] {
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

function lastPlayed(album: Album): string {
  return album.listens.at(-1)?.listenedOn ?? "";
}

/** MusicBrainz uses curly quotes and long dashes, which nobody types. */
function plain(name: string): string {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}
