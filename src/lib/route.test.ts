import { describe, expect, it } from "vitest";
import { parseRoute, searchHash } from "./route.ts";

describe("parseRoute", () => {
  it("reads an empty search", () => {
    expect(parseRoute("#/search")).toEqual({ screen: "search", text: "" });
  });

  it("reads back what was searched for", () => {
    const text = "Rock & Roll? 100% #1 + Ágætis";
    expect(parseRoute(searchHash(text))).toEqual({ screen: "search", text });
  });

  it("reads the login screen", () => {
    expect(parseRoute("#/login")).toEqual({ screen: "login" });
  });

  it.each(["", "#", "#/", "#/other", "#search"])(
    "reads %j as the album list",
    (hash) => {
      expect(parseRoute(hash)).toEqual({ screen: "albums" });
    },
  );
});
