import { describe, expect, it } from "vitest";
import type { Album } from "./albums.ts";
import {
  artistStats,
  countTotals,
  rankByAverage,
  rankByListens,
  spreadScores,
} from "./stats.ts";

const MARCH = { first: "2026-03-01", last: "2026-03-31" };

function scored(...scores: [listenedOn: string, score: number][]): Album {
  const listens = scores.map(([listenedOn, score], index) => ({
    id: index + 1,
    listenedOn,
    score,
    note: null,
    favouriteTracks: [],
  }));
  return { ...album([]), listens };
}

function album(listenedOn: string[], heardBefore = false): Album {
  return {
    id: 1,
    releaseGroupId: null,
    title: "Paper Lanterns",
    artist: "The Tin Harbour",
    type: null,
    tracks: null,
    heardBefore,
    listens: listenedOn.map((date, index) => ({
      id: index + 1,
      listenedOn: date,
      score: 7,
      note: null,
      favouriteTracks: [],
    })),
  };
}

describe("countTotals", () => {
  it("counts everything when there's no period", () => {
    const albums = [
      album(["2025-01-01", "2026-03-04", "2026-03-04"]),
      album(["2026-05-01"]),
    ];
    expect(countTotals(albums, null)).toEqual({
      listens: 4,
      albums: 2,
      newAlbums: 2,
    });
  });

  it("counts both end dates and nothing outside them", () => {
    const albums = [
      album(["2026-02-28"]),
      album(["2026-03-01"]),
      album(["2026-03-31"]),
      album(["2026-04-01"]),
    ];
    expect(countTotals(albums, MARCH)).toEqual({
      listens: 2,
      albums: 2,
      newAlbums: 2,
    });
  });

  it("doesn't count an album first logged before the period as new", () => {
    const albums = [album(["2026-02-28", "2026-03-10", "2026-03-20"])];
    expect(countTotals(albums, MARCH)).toEqual({
      listens: 2,
      albums: 1,
      newAlbums: 0,
    });
  });

  it("never counts an album heard before as new", () => {
    const albums = [album(["2026-03-10"], true)];
    const totals = { listens: 1, albums: 1, newAlbums: 0 };
    expect(countTotals(albums, MARCH)).toEqual(totals);
    expect(countTotals(albums, null)).toEqual(totals);
  });

  it("leaves out an album with no listens", () => {
    expect(countTotals([album([])], null)).toEqual({
      listens: 0,
      albums: 0,
      newAlbums: 0,
    });
  });
});

describe("spreadScores", () => {
  it("groups scores by whole number, with 10 on its own", () => {
    const albums = [0, 0.5, 1, 9, 9.5, 10].map((score) =>
      scored(["2026-03-10", score]),
    );
    expect(spreadScores(albums, null)).toEqual([
      2, 1, 0, 0, 0, 0, 0, 0, 0, 2, 1,
    ]);
  });

  it("counts an album once, by its latest score", () => {
    const albums = [scored(["2026-03-10", 4.5], ["2026-03-10", 6.2])];
    expect(spreadScores(albums, null)).toEqual([
      0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0,
    ]);
  });

  it("uses the score an album had within the period", () => {
    const albums = [
      scored(["2026-02-28", 2], ["2026-03-10", 7.4], ["2026-04-01", 9]),
      scored(["2026-04-01", 5]),
    ];
    expect(spreadScores(albums, MARCH)).toEqual([
      0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
    ]);
  });

  it("leaves out an album with no listens", () => {
    expect(spreadScores([album([])], null)).toEqual(Array(11).fill(0));
  });
});

describe("artistStats", () => {
  function by(artist: string, ...scores: [string, number][]): Album {
    return { ...scored(...scores), artist };
  }

  it("averages the latest score of each album and counts every listen", () => {
    const albums = [
      by("Mara Quill", ["2026-03-01", 2], ["2026-03-02", 8]),
      by("Mara Quill", ["2026-03-03", 9]),
    ];
    expect(artistStats(albums, null)).toEqual([
      { artist: "Mara Quill", albums: 2, listens: 3, average: 8.5 },
    ]);
  });

  it("only uses listens within the period", () => {
    const albums = [
      by("Mara Quill", ["2026-02-28", 2], ["2026-03-10", 7], ["2026-04-01", 9]),
      by("Mara Quill", ["2026-04-01", 1]),
      by("Ines Calder", ["2026-04-01", 10]),
    ];
    expect(artistStats(albums, MARCH)).toEqual([
      { artist: "Mara Quill", albums: 1, listens: 1, average: 7 },
    ]);
  });

  it("counts an artist once however the name is written", () => {
    const albums = [
      by("Guns N’ Lanterns", ["2026-03-01", 6]),
      by("guns n' lanterns", ["2026-03-02", 7]),
    ];
    expect(artistStats(albums, null)).toEqual([
      { artist: "Guns N’ Lanterns", albums: 2, listens: 2, average: 6.5 },
    ]);
  });

  it("gives the same average to artists with the same scores", () => {
    const albums = [
      by("Mara Quill", ["2026-03-01", 8.3]),
      ...Array.from({ length: 3 }, () => by("Zinc", ["2026-03-01", 8.3])),
    ];
    const ranked = rankByAverage(artistStats(albums, null));
    expect(ranked.map(({ average }) => average)).toEqual([8.3, 8.3]);
    expect(ranked[0].artist).toBe("Zinc");
  });

  it("leaves out an album with no listens", () => {
    expect(artistStats([album([])], null)).toEqual([]);
  });
});

describe("ranking artists", () => {
  const artists = [
    { artist: "Odd Weather", albums: 1, listens: 1, average: 7 },
    { artist: "Mara Quill", albums: 1, listens: 5, average: 7 },
    { artist: "Zinc", albums: 2, listens: 2, average: 7 },
    { artist: "Ines Calder", albums: 1, listens: 1, average: 10 },
  ];

  it("orders by average, then number of albums, then name", () => {
    expect(rankByAverage(artists).map(({ artist }) => artist)).toEqual([
      "Ines Calder",
      "Zinc",
      "Mara Quill",
      "Odd Weather",
    ]);
  });

  it("orders by listens, then name", () => {
    expect(rankByListens(artists).map(({ artist }) => artist)).toEqual([
      "Mara Quill",
      "Zinc",
      "Ines Calder",
      "Odd Weather",
    ]);
  });
});
