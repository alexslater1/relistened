import { describe, expect, it } from "vitest";
import {
  dayAndTime,
  longDate,
  monthAndYear,
  monthName,
  shortDate,
  today,
} from "./dates.ts";

describe("today", () => {
  it.each([
    [new Date(2026, 6, 1, 0, 30), "2026-07-01"],
    [new Date(2026, 11, 31, 23, 30), "2026-12-31"],
  ])("uses the device's own day for %s", (now, expected) => {
    expect(today(now)).toBe(expected);
  });
});

describe("longDate", () => {
  it("writes the date in full", () => {
    expect(longDate("2026-03-01")).toBe("1 March 2026");
  });
});

describe("shortDate", () => {
  it("writes the day and month", () => {
    expect(shortDate("2026-03-01")).toBe("1 Mar");
  });
});

describe("monthAndYear", () => {
  it("writes the month in full", () => {
    expect(monthAndYear("2026-03")).toBe("March 2026");
  });
});

describe("monthName", () => {
  it("leaves out the year", () => {
    expect(monthName("2026-03")).toBe("March");
  });
});

describe("dayAndTime", () => {
  const now = new Date(2026, 2, 1, 9, 0);

  it.each([
    [new Date(2026, 2, 1, 0, 5), "today, 00:05"],
    [new Date(2026, 1, 28, 21, 36), "yesterday, 21:36"],
    [new Date(2026, 1, 27, 21, 36), "27 February 2026, 21:36"],
    [new Date(2025, 2, 1, 9, 0), "1 March 2025, 09:00"],
  ])("writes %s as %s", (time, expected) => {
    expect(dayAndTime(time, now)).toBe(expected);
  });
});
