import type { PlayedListen } from "./plays.ts";

/** A listen worked out from plays, and the saved album it was to. */
export interface FoundListen extends PlayedListen {
  albumId: number;
}

export interface SavedListen extends FoundListen {
  id: number;
}

/**
 * Splits what was found into listens to add and saved ones to change. Plays can
 * arrive late, so a listen that overlaps a saved one is the same listen with
 * more of its plays. It only ever gets longer, as its first plays may since
 * have become too old to be read.
 */
export function compareWithSaved(
  found: FoundListen[],
  saved: SavedListen[],
): { added: FoundListen[]; changed: SavedListen[] } {
  const added: FoundListen[] = [];
  const changed: SavedListen[] = [];
  const unmatched = new Set(saved.toSorted(byStart));
  for (const listen of found.toSorted(byStart)) {
    const match = [...unmatched].find((other) => overlap(listen, other));
    if (!match) {
      added.push(listen);
      continue;
    }
    unmatched.delete(match);
    const startsEarlier = listen.startedAt < match.startedAt;
    const endsLater = listen.endedAt > match.endedAt;
    if (!startsEarlier && !endsLater) continue;
    changed.push({
      ...match,
      startedAt: startsEarlier ? listen.startedAt : match.startedAt,
      endedAt: endsLater ? listen.endedAt : match.endedAt,
    });
  }
  return { added, changed };
}

function byStart(a: PlayedListen, b: PlayedListen): number {
  return a.startedAt.getTime() - b.startedAt.getTime();
}

function overlap(a: FoundListen, b: FoundListen): boolean {
  return (
    a.albumId === b.albumId &&
    a.startedAt <= b.endedAt &&
    b.startedAt <= a.endedAt
  );
}
