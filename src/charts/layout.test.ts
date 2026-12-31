import { describe, expect, it } from "vitest";
import { nearest, placeListens } from "./layout.ts";

const PLOT = { left: 20, right: 120, top: 10, bottom: 210 };

function listens(...scores: [listenedOn: string, score: number][]) {
  return scores.map(([listenedOn, score], id) => ({
    id,
    listenedOn,
    score,
    note: null,
    favouriteTracks: [],
  }));
}

describe("placeListens", () => {
  it("spaces listens by the days between them", () => {
    const points = placeListens(
      listens(["2026-03-01", 5], ["2026-03-02", 5], ["2026-03-11", 5]),
      PLOT,
    );
    expect(points.map(({ x }) => x)).toEqual([20, 30, 120]);
  });

  it("puts 10 at the top and 0 at the bottom", () => {
    const points = placeListens(
      listens(["2026-03-01", 10], ["2026-03-02", 0]),
      PLOT,
    );
    expect(points.map(({ y }) => y)).toEqual([10, 210]);
  });

  it("puts listens that are all on one day in the middle", () => {
    const points = placeListens(
      listens(["2026-03-01", 6], ["2026-03-01", 8]),
      PLOT,
    );
    expect(points.map(({ x }) => x)).toEqual([70, 70]);
  });
});

describe("nearest", () => {
  const points = [
    { x: 20, y: 100 },
    { x: 80, y: 100 },
    { x: 80, y: 60 },
  ];

  it.each([
    [{ x: 0, y: 90 }, 0],
    [{ x: 85, y: 200 }, 1],
    [{ x: 85, y: 70 }, 2],
  ])("finds the closest point to %j", (to, expected) => {
    expect(nearest(points, to)).toBe(expected);
  });
});
