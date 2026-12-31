import { describe, expect, it } from "vitest";
import { longDate, today } from "./dates.ts";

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
