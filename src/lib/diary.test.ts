import { describe, expect, it } from "vitest";
import type { Album } from "./albums.ts";
import { groupByMonth } from "./diary.ts";

function album(id: number, ...listens: [id: number, listenedOn: string][]) {
  return {
    id,
    releaseGroupId: null,
    title: "Paper Lanterns",
    artist: "The Tin Harbour",
    type: null,
    tracks: null,
    heardBefore: false,
    listens: listens.map(([id, listenedOn]) => ({
      id,
      listenedOn,
      score: 7,
      note: null,
      favouriteTracks: [],
    })),
  };
}

function listenIds(albums: Album[]) {
  return groupByMonth(albums).map(({ month, entries }) => [
    month,
    entries.map(({ listen }) => listen.id),
  ]);
}

describe("groupByMonth", () => {
  it("shows an album once for each listen, under the right months", () => {
    const albums = [
      album(1, [1, "2026-01-31"], [3, "2026-02-01"], [4, "2026-02-28"]),
      album(2, [2, "2026-02-14"]),
    ];
    expect(listenIds(albums)).toEqual([
      ["2026-02", [4, 2, 3]],
      ["2026-01", [1]],
    ]);
  });

  it("keeps the same month of different years apart", () => {
    const albums = [album(1, [1, "2025-03-01"], [2, "2026-03-01"])];
    expect(listenIds(albums)).toEqual([
      ["2026-03", [2]],
      ["2025-03", [1]],
    ]);
  });

  it("puts the listen logged last first on the same day", () => {
    const albums = [
      album(1, [1, "2026-03-01"], [3, "2026-03-01"]),
      album(2, [2, "2026-03-01"]),
    ];
    expect(listenIds(albums)).toEqual([["2026-03", [3, 2, 1]]]);
  });

  it("has no months when nothing has been logged", () => {
    expect(listenIds([album(1)])).toEqual([]);
  });
});
