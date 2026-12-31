import type { Album } from "./albums.ts";

/** Two dates, such as 2026-03-01, and every day between them. */
export interface Period {
  first: string;
  last: string;
}

/** Whether a date is in a period. Every date is if it's null. */
export function isWithin(date: string, period: Period | null): boolean {
  return period === null || (date >= period.first && date <= period.last);
}

/** The whole of a year, such as 2026. */
export function wholeYear(year: string): Period {
  return { first: `${year}-01-01`, last: `${year}-12-31` };
}

/** The whole of a month, such as 2026-03. */
export function wholeMonth(month: string): Period {
  const first = `${month}-01`;
  const end = new Date(first);
  end.setUTCMonth(end.getUTCMonth() + 1);
  end.setUTCDate(0); // the day before the 1st
  return { first, last: end.toISOString().slice(0, 10) };
}

/** The year a period is exactly all of, or null. */
export function yearOf(period: Period): string | null {
  const year = period.first.slice(0, 4);
  return isSamePeriod(period, wholeYear(year)) ? year : null;
}

/** The month a period is exactly all of, or null. */
export function monthOf(period: Period): string | null {
  const month = period.first.slice(0, 7);
  return isSamePeriod(period, wholeMonth(month)) ? month : null;
}

function isSamePeriod(a: Period, b: Period): boolean {
  return a.first === b.first && a.last === b.last;
}

/** The dates of the first and last listens, or null if there aren't any. */
export function wholeLog(albums: Album[]): Period | null {
  const dates = listenDates(albums);
  if (dates.length === 0) return null;
  return { first: dates[0], last: dates[dates.length - 1] };
}

/** Every month with a listen, such as 2026-03, newest first. */
export function monthsLogged(albums: Album[]): string[] {
  const months = listenDates(albums).map((date) => date.slice(0, 7));
  return [...new Set(months)].reverse();
}

function listenDates(albums: Album[]): string[] {
  return albums
    .flatMap(({ listens }) => listens.map(({ listenedOn }) => listenedOn))
    .sort();
}

/** The period between two dates, or null if they don't make one. */
export function readPeriod(
  first: string | null,
  last: string | null,
): Period | null {
  if (!first || !last || !isDate(first) || !isDate(last)) return null;
  return first <= last ? { first, last } : null;
}

/** Whether it's a real date, such as 2026-02-28 but not 2026-02-30. */
export function isDate(text: string): boolean {
  // A year being typed goes through dates like 0002-01-01 on the way
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text
  );
}
