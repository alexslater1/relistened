import type { Album, Listen } from "./albums.ts";
import { isWithin, type Period } from "./period.ts";

export interface Totals {
  listens: number;
  /** Albums listened to, however many times. */
  albums: number;
  /** Albums first logged in the period that hadn't been heard before. */
  newAlbums: number;
}

/** Adds up the listens in a period, or all of them if it's null. */
export function countTotals(albums: Album[], period: Period | null): Totals {
  const totals = { listens: 0, albums: 0, newAlbums: 0 };
  for (const album of albums) {
    const within = listensWithin(album, period);
    if (within.length === 0) continue;
    totals.listens += within.length;
    totals.albums += 1;
    // Listens are oldest first, so this is the first one ever
    if (!album.heardBefore && within[0] === album.listens[0])
      totals.newAlbums += 1;
  }
  return totals;
}

/**
 * How many albums have each score, from 0 to 10, by their latest score in the
 * period. Each covers a whole number, so 8 is 8.0 to 8.9, and 10 is only 10.0.
 */
export function spreadScores(albums: Album[], period: Period | null): number[] {
  const spread = Array<number>(11).fill(0);
  for (const album of albums) {
    const latest = listensWithin(album, period).at(-1);
    if (latest) spread[Math.floor(latest.score)] += 1;
  }
  return spread;
}

/** An album's listens in a period, oldest first. */
function listensWithin({ listens }: Album, period: Period | null): Listen[] {
  return listens.filter(({ listenedOn }) => isWithin(listenedOn, period));
}
