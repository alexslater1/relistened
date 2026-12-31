import { useState } from "react";
import type { Album } from "../lib/albums.ts";
import { monthName } from "../lib/dates.ts";
import {
  isDate,
  monthOf,
  monthsLogged,
  readPeriod,
  wholeLog,
  wholeMonth,
  wholeYear,
  yearOf,
  type Period,
} from "../lib/period.ts";
import { statsHash } from "../lib/route.ts";
import "../styles/filter.css";
import { replaceHash } from "./useHash.ts";

interface PeriodFilterProps {
  period: Period | null;
  /** Every album, whether or not it was listened to in the period. */
  albums: Album[];
}

/** Narrows the stats to a year, a month or any two dates. */
export function PeriodFilter({ period, albums }: PeriodFilterProps) {
  // Custom dates can happen to be a whole year or month
  const [choseCustom, setChoseCustom] = useState(false);
  const month = period && monthOf(period);
  const year = month?.slice(0, 4) ?? (period && yearOf(period));
  const custom = period !== null && (choseCustom || year === null);

  // The address can name a year or month without any listens
  const logged = monthsLogged(albums);
  const years = newestFirst([...logged.map((m) => m.slice(0, 4)), year]);
  const months = newestFirst([
    ...logged.filter((m) => m.slice(0, 4) === year),
    month,
  ]);

  function change(value: string) {
    setChoseCustom(value === "custom");
    if (value === "all") show(null);
    else if (value === "custom") show(period ?? wholeLog(albums));
    else show(wholeYear(value));
  }

  return (
    <div className="filter" role="group" aria-label="Filter stats">
      <label className={custom ? "wide" : undefined}>
        Period
        <select
          value={custom ? "custom" : (year ?? "all")}
          onChange={(e) => change(e.target.value)}
        >
          <option value="all">All time</option>
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
          <option value="custom">Custom dates</option>
        </select>
      </label>
      {year && !custom && (
        <label>
          Month
          <select
            value={month ?? ""}
            onChange={(e) =>
              show(
                e.target.value ? wholeMonth(e.target.value) : wholeYear(year),
              )
            }
          >
            <option value="">All months</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
        </label>
      )}
      {custom && <CustomDates period={period} />}
    </div>
  );
}

function CustomDates({ period }: { period: Period }) {
  // What's been typed, kept only while it doesn't make a period
  const [typed, setTyped] = useState<Period | null>(null);
  const { first, last } = typed ?? period;

  function change(first: string, last: string) {
    const changed = readPeriod(first, last);
    setTyped(changed ? null : { first, last });
    if (changed) show(changed);
  }

  return (
    <>
      <label>
        From
        <input
          type="date"
          value={first}
          onChange={(e) => change(e.target.value, last)}
        />
      </label>
      <label>
        To
        <input
          type="date"
          value={last}
          onChange={(e) => change(first, e.target.value)}
        />
      </label>
      {isDate(first) && isDate(last) && first > last && (
        <p role="alert">The first date is after the last one.</p>
      )}
    </>
  );
}

function show(period: Period | null) {
  // Replaced, so the back button goes to the page before
  replaceHash(statsHash(period));
}

function newestFirst(names: (string | null)[]): string[] {
  const unique = new Set(names.filter((name) => name !== null));
  return [...unique].sort().reverse();
}
