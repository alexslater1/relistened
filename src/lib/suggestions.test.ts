import { describe, expect, it } from "vitest";
import {
  compareWithSaved,
  type FoundListen,
  type SavedListen,
} from "./suggestions.ts";

/** A listen on 1 March 2026, between times such as 20:00 and 20:45. */
function found(start: string, end: string, albumId = 1): FoundListen {
  return {
    albumId,
    startedAt: new Date(`2026-03-01T${start}Z`),
    endedAt: new Date(`2026-03-01T${end}Z`),
  };
}

function saved(id: number, start: string, end: string): SavedListen {
  return { id, ...found(start, end) };
}

describe("compareWithSaved", () => {
  it("adds a listen that isn't saved", () => {
    const listen = found("20:00", "20:45");
    expect(compareWithSaved([listen], [])).toEqual({
      added: [listen],
      changed: [],
    });
  });

  it("does nothing with one that's already saved", () => {
    expect(
      compareWithSaved([found("20:00", "20:45")], [saved(1, "20:00", "20:45")]),
    ).toEqual({ added: [], changed: [] });
  });

  it("changes a saved listen when more of its plays arrive", () => {
    expect(
      compareWithSaved([found("19:50", "20:55")], [saved(1, "20:00", "20:45")]),
    ).toEqual({ added: [], changed: [saved(1, "19:50", "20:55")] });
  });

  it("keeps the start of a listen whose first plays are too old to read", () => {
    expect(
      compareWithSaved([found("20:08", "20:45")], [saved(1, "20:00", "20:45")]),
    ).toEqual({ added: [], changed: [] });
  });

  it("adds the second of two listens in a row", () => {
    const second = found("20:48", "21:32");
    expect(
      compareWithSaved(
        [found("20:00", "20:45"), second],
        [saved(1, "20:00", "20:45")],
      ),
    ).toEqual({ added: [second], changed: [] });
  });

  it("doesn't match one saved listen twice", () => {
    const second = found("20:40", "21:20");
    expect(
      compareWithSaved(
        [second, found("20:00", "20:36")],
        [saved(1, "20:00", "20:45")],
      ),
    ).toEqual({ added: [second], changed: [] });
  });

  it("keeps albums played at the same time apart", () => {
    const other = found("20:00", "20:45", 2);
    expect(compareWithSaved([other], [saved(1, "20:00", "20:45")])).toEqual({
      added: [other],
      changed: [],
    });
  });
});
