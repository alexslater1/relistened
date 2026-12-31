import type { Album } from "./albums.ts";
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
  for (const { listens, heardBefore } of albums) {
    const within = listens.filter(({ listenedOn }) =>
      isWithin(listenedOn, period),
    );
    if (within.length === 0) continue;
    totals.listens += within.length;
    totals.albums += 1;
    // Listens are oldest first, so this is the first one ever
    if (!heardBefore && within[0] === listens[0]) totals.newAlbums += 1;
  }
  return totals;
}
