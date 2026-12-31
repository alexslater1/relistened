import type { Album } from "./albums.ts";

/** Two dates, such as 2026-03-01, and every day between them. */
export interface Period {
  first: string;
  last: string;
}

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

function isWithin(date: string, period: Period | null): boolean {
  return period === null || (date >= period.first && date <= period.last);
}
