import { describe, expect, it } from "vitest";
import { readEvery, type Row } from "./download.ts";

/** A table that returns at most `limit` rows at a time. */
function table(key: string, rows: Row[], limit: number) {
  return async (last: number) =>
    rows.filter((row) => Number(row[key]) > last).slice(0, limit);
}

describe("readEvery", () => {
  // Deleted listens leave gaps in the IDs
  const listens = [2, 3, 7, 8, 20, 21].map((id) => ({ id, score: 7.5 }));

  it.each([1, 3, 4, 6, 1000])(
    "reads every row once when given %i at a time",
    async (limit) => {
      expect(await readEvery("id", table("id", listens, limit))).toEqual(
        listens,
      );
    },
  );

  it("follows a key that isn't called id", async () => {
    const saved = [4, 9, 12].map((album_id) => ({ album_id }));
    expect(await readEvery("album_id", table("album_id", saved, 2))).toEqual(
      saved,
    );
  });

  it("reads an empty table", async () => {
    expect(await readEvery("id", table("id", [], 1000))).toEqual([]);
  });

  it("fails if a later page does, rather than leaving listens out", async () => {
    const readAfter = async (last: number) => {
      if (last > 0) throw new Error("Connection lost");
      return listens.slice(0, 3);
    };
    await expect(readEvery("id", readAfter)).rejects.toThrow("Connection lost");
  });
});
