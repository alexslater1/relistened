import type { Album, Listen } from "./albums.ts";

export interface DiaryEntry {
  album: Album;
  listen: Listen;
}

export interface DiaryMonth {
  /** Such as 2026-03. */
  month: string;
  /** Newest first. */
  entries: DiaryEntry[];
}

/** Every listen, grouped by month, newest first. */
export function groupByMonth(albums: Album[]): DiaryMonth[] {
  const entries = albums
    .flatMap((album) => album.listens.map((listen) => ({ album, listen })))
    .toSorted(
      (a, b) =>
        b.listen.listenedOn.localeCompare(a.listen.listenedOn) ||
        // IDs go up, so on the same day the one logged last comes first
        b.listen.id - a.listen.id,
    );

  const months: DiaryMonth[] = [];
  for (const entry of entries) {
    const month = entry.listen.listenedOn.slice(0, 7);
    const current = months.at(-1);
    if (current?.month === month) current.entries.push(entry);
    else months.push({ month, entries: [entry] });
  }
  return months;
}
