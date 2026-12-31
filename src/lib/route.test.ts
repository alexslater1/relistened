import { describe, expect, it } from "vitest";
import {
  albumHash,
  albumsHash,
  listenHash,
  logHash,
  parseRoute,
  searchHash,
  statsHash,
  suggestionHash,
} from "./route.ts";

const NO_FILTERS = { artist: null, lowest: null, highest: null };

describe("parseRoute", () => {
  it("reads an empty search", () => {
    expect(parseRoute("#/search")).toEqual({ screen: "search", text: "" });
  });

  it("reads back what was searched for", () => {
    const text = "Rock & Roll? 100% #1 + Ágætis";
    expect(parseRoute(searchHash(text))).toEqual({ screen: "search", text });
  });

  it("reads back the album being logged", () => {
    const album = {
      releaseGroupId: "00000000-0000-0000-0000-000000000001",
      title: "What? & Why #2",
      artist: "Ann + Bob",
      type: "EP",
    };
    expect(parseRoute(logHash(album))).toEqual({ screen: "log", album });
  });

  it("reads back an album added by hand", () => {
    const album = {
      releaseGroupId: null,
      title: "Tape from the Loft",
      artist: "Dad's Old Band",
      type: null,
    };
    expect(parseRoute(logHash(album))).toEqual({ screen: "log", album });
  });

  it("reads back which album's page to show", () => {
    expect(parseRoute(albumHash(12))).toEqual({
      screen: "album",
      id: 12,
      listenId: null,
    });
  });

  it("reads back which listen to select on an album's page", () => {
    expect(parseRoute(listenHash(12, 34))).toEqual({
      screen: "album",
      id: 12,
      listenId: 34,
    });
  });

  it("ignores a listen that isn't a number", () => {
    expect(parseRoute("#/album/12?listen=x")).toEqual({
      screen: "album",
      id: 12,
      listenId: null,
    });
  });

  it("reads the diary", () => {
    expect(parseRoute("#/diary")).toEqual({ screen: "diary" });
  });

  it.each([null, { first: "2026-03-01", last: "2026-03-31" }])(
    "reads back the period for the stats %j",
    (period) => {
      expect(parseRoute(statsHash(period))).toEqual({
        screen: "stats",
        period,
      });
    },
  );

  it.each([
    "#/stats?from=2026-03-01",
    "#/stats?from=2026-02-30&to=2026-03-31",
    "#/stats?from=2026-03-31&to=2026-03-01",
  ])("reads %j as the stats for all time", (hash) => {
    expect(parseRoute(hash)).toEqual({ screen: "stats", period: null });
  });

  it("reads listen later", () => {
    expect(parseRoute("#/later")).toEqual({ screen: "later" });
  });

  it("reads the suggested page", () => {
    expect(parseRoute("#/suggested")).toEqual({ screen: "suggested" });
  });

  it("reads back which suggestion to score", () => {
    expect(parseRoute(suggestionHash(7))).toEqual({
      screen: "suggestion",
      id: 7,
    });
  });

  it("reads the login screen", () => {
    expect(parseRoute("#/login")).toEqual({ screen: "login" });
  });

  it.each([
    { artist: "Ann + Bob & Co #1", lowest: 0, highest: 7.5 },
    { artist: "The Tin Harbour", lowest: null, highest: null },
    { artist: null, lowest: 8.3, highest: null },
    { artist: null, lowest: null, highest: null },
  ])("reads back the filters %j", (filters) => {
    expect(parseRoute(albumsHash(filters))).toEqual({
      screen: "albums",
      filters,
    });
  });

  it("ignores filters that are empty or not a number", () => {
    expect(parseRoute("#/?artist=&from=x&to=")).toEqual({
      screen: "albums",
      filters: NO_FILTERS,
    });
  });

  it.each([
    "",
    "#",
    "#/",
    "#/other",
    "#search",
    "#/log",
    "#/log?title=Tides",
    "#/album/",
    "#/album/x",
    "#/suggested/x",
  ])("reads %j as the album list", (hash) => {
    expect(parseRoute(hash)).toEqual({
      screen: "albums",
      filters: NO_FILTERS,
    });
  });
});
