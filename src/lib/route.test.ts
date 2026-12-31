import { describe, expect, it } from "vitest";
import {
  albumHash,
  logHash,
  parseRoute,
  searchHash,
  suggestionHash,
} from "./route.ts";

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
    expect(parseRoute(albumHash(12))).toEqual({ screen: "album", id: 12 });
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
    expect(parseRoute(hash)).toEqual({ screen: "albums" });
  });
});
