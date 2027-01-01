import { describe, expect, it } from "vitest";
import { findListens, groupByAlbum, type Play } from "./plays.ts";

const TRACK_MINUTES = 4;

/** Tracks played one after another, starting at a time such as 2026-03-01 21:00. */
function played(
  start: string,
  tracks: number[],
  spotifyId = "paper-lanterns",
): Play[] {
  const startedAt = Date.parse(`${start.replace(" ", "T")}Z`);
  return tracks.map((track, index) => ({
    spotifyId,
    title: "Paper Lanterns",
    artist: "The Tin Harbour",
    track: `track ${track}`,
    playedAt: new Date(startedAt + index * TRACK_MINUTES * 60_000),
  }));
}

function tracks(first: number, last: number): number[] {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

/** Start and end times, for an album that usually has 12 tracks. */
function listens(...plays: Play[][]): string[] {
  return findListens(plays.flat(), 12).map(({ startedAt, endedAt }) =>
    [startedAt, endedAt]
      .map((time) => time.toISOString().slice(0, 16).replace("T", " "))
      .join(" to "),
  );
}

describe("findListens", () => {
  it("finds an album played all the way through", () => {
    expect(listens(played("2026-03-01 20:00", tracks(1, 12)))).toEqual([
      "2026-03-01 20:00 to 2026-03-01 20:44",
    ]);
  });

  it("needs half of the tracks", () => {
    expect(listens(played("2026-03-01 20:00", tracks(1, 5)))).toEqual([]);
    expect(listens(played("2026-03-01 20:00", tracks(1, 6)))).toHaveLength(1);
  });

  it("needs three tracks, even from a short EP", () => {
    const two = played("2026-03-01 20:00", tracks(1, 2));
    const three = played("2026-03-01 20:00", tracks(1, 3));
    expect(findListens(two, 4)).toEqual([]);
    expect(findListens(three, 4)).toHaveLength(1);
  });

  it("allows skipped tracks and any order", () => {
    const shuffled = [12, 3, 7, 1, 10, 5];
    expect(listens(played("2026-03-01 20:00", shuffled))).toHaveLength(1);
  });

  it("doesn't count a repeated track twice", () => {
    const repeats = [1, 2, 2, 2, 3, 4, 5];
    expect(listens(played("2026-03-01 20:00", repeats))).toEqual([]);
  });

  it("keeps one listen when a track is repeated part of the way through", () => {
    const early = [1, 2, 3, 2, ...tracks(4, 12)];
    const halfway = [...tracks(1, 6), 6, ...tracks(7, 12)];
    const late = [...tracks(1, 10), 5, 11, 12];
    expect(listens(played("2026-03-01 20:00", early))).toHaveLength(1);
    expect(listens(played("2026-03-01 20:00", halfway))).toHaveLength(1);
    expect(listens(played("2026-03-01 20:00", late))).toHaveLength(1);
  });

  it("finds two listens in a row", () => {
    const twice = [...tracks(1, 12), ...tracks(1, 12)];
    expect(listens(played("2026-03-01 20:00", twice))).toEqual([
      "2026-03-01 20:00 to 2026-03-01 20:44",
      "2026-03-01 20:48 to 2026-03-01 21:32",
    ]);
  });

  it("finds one listen when an album is given up on and started again", () => {
    const restarted = [...tracks(1, 8), ...tracks(1, 12)];
    expect(listens(played("2026-03-01 20:00", restarted))).toEqual([
      "2026-03-01 20:32 to 2026-03-01 21:16",
    ]);
  });

  it("keeps a listen that runs past midnight whole", () => {
    expect(listens(played("2026-03-01 23:40", tracks(1, 12)))).toEqual([
      "2026-03-01 23:40 to 2026-03-02 00:24",
    ]);
  });

  it("joins parts played within a day, but not further apart", () => {
    const start = played("2026-03-01 20:00", tracks(1, 4));
    const nextMorning = played("2026-03-02 09:00", tracks(5, 8));
    const nextNight = played("2026-03-02 21:00", tracks(5, 8));
    expect(listens(start, nextMorning)).toHaveLength(1);
    expect(listens(start, nextNight)).toEqual([]);
  });

  it("starts with the album, not a track heard the day before", () => {
    const wholeAlbum = played("2026-03-02 19:50", tracks(1, 12));
    const expected = ["2026-03-02 19:50 to 2026-03-02 20:34"];
    // A day after the first of these comes in the middle of the album
    expect(listens(played("2026-03-01 20:00", [5]), wholeAlbum)).toEqual(
      expected,
    );
    expect(listens(played("2026-03-01 23:00", [1]), wholeAlbum)).toEqual(
      expected,
    );
  });

  it("treats a deluxe edition's extra tracks as part of the same listen", () => {
    expect(listens(played("2026-03-01 20:00", tracks(1, 20)))).toEqual([
      "2026-03-01 20:00 to 2026-03-01 21:16",
    ]);
  });

  it("finds nothing when nothing was played", () => {
    expect(listens()).toEqual([]);
  });
});

describe("groupByAlbum", () => {
  it("separates albums played in turns and puts plays oldest first", () => {
    const plays = [
      ...played("2026-03-01 20:00", [1, 2, 3], "one"),
      ...played("2026-03-01 20:02", [1, 2, 3], "two"),
    ];
    const albums = groupByAlbum(plays.toReversed());
    expect(albums.map(({ spotifyId }) => spotifyId)).toEqual(["one", "two"]);
    expect(albums[0].plays).toEqual(plays.slice(0, 3));
  });

  it("leaves out albums with fewer than three different tracks played", () => {
    const plays = [
      ...played("2026-03-01 20:00", [1, 2, 1, 2], "single"),
      ...played("2026-03-01 21:00", [1, 2, 3], "ep"),
    ];
    expect(groupByAlbum(plays).map(({ spotifyId }) => spotifyId)).toEqual([
      "ep",
    ]);
  });

  it("puts albums with the most different tracks played first", () => {
    const plays = [
      ...played("2026-03-01 20:00", [1, 2, 3, 1, 2, 3, 1], "repeated"),
      ...played("2026-03-01 21:00", [1, 2, 3, 4, 5], "most"),
    ];
    expect(groupByAlbum(plays).map(({ spotifyId }) => spotifyId)).toEqual([
      "most",
      "repeated",
    ]);
  });
});
