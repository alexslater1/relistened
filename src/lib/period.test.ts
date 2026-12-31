import { describe, expect, it } from "vitest";
import type { Album } from "./albums.ts";
import {
  isDate,
  monthOf,
  monthsLogged,
  readPeriod,
  wholeLog,
  wholeMonth,
  wholeYear,
  yearOf,
} from "./period.ts";

function album(listenedOn: string[]): Album {
  return {
    id: 1,
    releaseGroupId: null,
    title: "Paper Lanterns",
    artist: "The Tin Harbour",
    type: null,
    tracks: null,
    heardBefore: false,
    listens: listenedOn.map((date, index) => ({
      id: index + 1,
      listenedOn: date,
      score: 7,
      note: null,
      favouriteTracks: [],
    })),
  };
}

const ALBUMS = [
  album(["2025-11-30", "2026-03-04"]),
  album([]),
  album(["2025-12-01", "2026-03-31"]),
];

describe("wholeMonth", () => {
  it.each([
    ["2026-01", "2026-01-31"],
    ["2026-02", "2026-02-28"],
    ["2028-02", "2028-02-29"],
    ["2026-12", "2026-12-31"],
  ])("ends %s on %s", (month, last) => {
    expect(wholeMonth(month)).toEqual({ first: `${month}-01`, last });
  });
});

describe("yearOf and monthOf", () => {
  it("recognise a whole year", () => {
    expect(yearOf(wholeYear("2026"))).toBe("2026");
    expect(monthOf(wholeYear("2026"))).toBeNull();
  });

  it("recognise a whole month", () => {
    expect(monthOf(wholeMonth("2026-02"))).toBe("2026-02");
    expect(yearOf(wholeMonth("2026-02"))).toBeNull();
  });

  it("don't take other dates for either", () => {
    const period = { first: "2026-01-01", last: "2026-12-30" };
    expect(yearOf(period)).toBeNull();
    expect(monthOf(period)).toBeNull();
  });
});

describe("wholeLog", () => {
  it("runs from the first listen to the last, whatever the album", () => {
    expect(wholeLog(ALBUMS)).toEqual({
      first: "2025-11-30",
      last: "2026-03-31",
    });
  });

  it("is null when nothing has been logged", () => {
    expect(wholeLog([album([])])).toBeNull();
  });
});

describe("monthsLogged", () => {
  it("lists each month with a listen once, newest first", () => {
    expect(monthsLogged(ALBUMS)).toEqual(["2026-03", "2025-12", "2025-11"]);
  });
});

describe("readPeriod", () => {
  it("reads two dates, which can be the same", () => {
    const day = "2026-03-01";
    expect(readPeriod(day, day)).toEqual({ first: day, last: day });
  });

  it.each([
    ["2026-03-02", "2026-03-01"],
    ["2026-02-30", "2026-03-01"],
    ["2026-03-01", ""],
    [null, "2026-03-01"],
  ])("refuses %j to %j", (first, last) => {
    expect(readPeriod(first, last)).toBeNull();
  });
});

describe("isDate", () => {
  it.each(["2026-02-28", "2028-02-29"])("accepts %s", (text) => {
    expect(isDate(text)).toBe(true);
  });

  it.each([
    "",
    "2026",
    "2026-02-29",
    "2026-13-01",
    "2026-3-1",
    "01/03/2026",
    "0002-01-01",
  ])("refuses %j", (text) => {
    expect(isDate(text)).toBe(false);
  });
});
