import { describe, expect, it } from "vitest";
import {
  filterRanked,
  findSaved,
  rankByLatestScore,
  uniqueNames,
  type Album,
  type AlbumFilters,
  type PickedAlbum,
} from "./albums.ts";

const GROUP = "00000000-0000-0000-0000-000000000001";
const OTHER_GROUP = "00000000-0000-0000-0000-000000000002";

function picked(changes: Partial<PickedAlbum> = {}): PickedAlbum {
  return {
    releaseGroupId: null,
    title: "Paper Lanterns",
    artist: "The Tin Harbour",
    type: null,
    ...changes,
  };
}

function saved(id: number, changes: Partial<Album> = {}): Album {
  return {
    ...picked(),
    id,
    tracks: null,
    heardBefore: false,
    listens: [],
    ...changes,
  };
}

function playedOn(listenedOn: string) {
  return {
    listens: [{ id: 1, listenedOn, score: 7, note: null, favouriteTracks: [] }],
  };
}

describe("findSaved", () => {
  it("finds an album by its ID, whatever it's called", () => {
    const albums = [
      saved(1, { title: "Paper Lanterns (Deluxe)" }),
      saved(2, { title: "Lanterns", releaseGroupId: GROUP }),
    ];
    expect(findSaved(albums, picked({ releaseGroupId: GROUP }))?.id).toBe(2);
  });

  it("keeps two MusicBrainz albums with the same name apart", () => {
    const albums = [saved(1, { releaseGroupId: OTHER_GROUP })];
    expect(findSaved(albums, picked({ releaseGroupId: GROUP }))).toBe(
      undefined,
    );
  });

  it("finds a saved MusicBrainz album when adding by hand", () => {
    const albums = [saved(1, { releaseGroupId: GROUP })];
    expect(findSaved(albums, picked())?.id).toBe(1);
  });

  it("finds an album added by hand when it's picked from search", () => {
    const albums = [saved(1)];
    expect(findSaved(albums, picked({ releaseGroupId: GROUP }))?.id).toBe(1);
  });

  it("ignores capitals, spacing and the style of quotes and dashes", () => {
    const albums = [
      saved(1, { title: "Don’t Look – Live", artist: "Mara Quill" }),
    ];
    const typed = picked({
      title: "don't  look - live",
      artist: "mara quill ",
    });
    expect(findSaved(albums, typed)?.id).toBe(1);
  });

  it("needs both the title and the artist to match", () => {
    const albums = [
      saved(1, { artist: "Someone Else" }),
      saved(2, { title: "÷" }),
    ];
    expect(findSaved(albums, picked())).toBe(undefined);
    expect(findSaved(albums, picked({ title: "+" }))).toBe(undefined);
  });

  it("takes the one played last if two have the same name", () => {
    const albums = [
      saved(1, playedOn("2026-01-05")),
      saved(2, playedOn("2026-03-01")),
      saved(3),
    ];
    expect(findSaved(albums, picked())?.id).toBe(2);
  });
});

describe("rankByLatestScore", () => {
  function scored(
    id: number,
    ...scores: [listenedOn: string, score: number][]
  ) {
    const listens = scores.map(([listenedOn, score], index) => ({
      id: id * 10 + index,
      listenedOn,
      score,
      note: null,
      favouriteTracks: [],
    }));
    return saved(id, { listens });
  }

  function rankedIds(albums: Album[]) {
    return rankByLatestScore(albums).map(({ album }) => album.id);
  }

  it("goes by the latest score, not the best one", () => {
    const albums = [
      scored(1, ["2026-01-05", 9.8], ["2026-03-01", 6.2]),
      scored(2, ["2026-02-01", 7]),
      scored(3, ["2026-02-02", 10]),
    ];
    expect(rankedIds(albums)).toEqual([3, 2, 1]);
  });

  it("puts the one played last first when scores are the same", () => {
    const albums = [
      scored(1, ["2026-01-05", 8.3]),
      scored(2, ["2026-03-01", 8.3]),
    ];
    expect(rankedIds(albums)).toEqual([2, 1]);
  });

  it("keeps an album scored 0 and leaves out one with no listens", () => {
    expect(rankedIds([scored(1), scored(2, ["2026-01-05", 0])])).toEqual([2]);
  });
});

describe("filterRanked", () => {
  const ranked = rankByLatestScore([
    saved(1, {
      artist: "Guns N’ Lanterns",
      listens: [
        {
          id: 1,
          listenedOn: "2026-01-05",
          score: 9.5,
          note: null,
          favouriteTracks: [],
        },
        {
          id: 2,
          listenedOn: "2026-03-01",
          score: 6,
          note: null,
          favouriteTracks: [],
        },
      ],
    }),
    saved(2, { artist: "Guns N' Lanterns", ...playedOn("2026-02-01") }),
    saved(3, playedOn("2026-01-01")),
  ]);

  function filteredIds(filters: Partial<AlbumFilters>) {
    const all = { artist: null, lowest: null, highest: null };
    return filterRanked(ranked, { ...all, ...filters }).map(
      ({ album }) => album.id,
    );
  }

  it("keeps everything without filters", () => {
    expect(filteredIds({})).toEqual([2, 3, 1]);
  });

  it("finds an artist however the name was typed", () => {
    expect(filteredIds({ artist: "guns n' lanterns" })).toEqual([2, 1]);
  });

  it("goes by the latest score and includes both ends of the range", () => {
    expect(filteredIds({ lowest: 7 })).toEqual([2, 3]);
    expect(filteredIds({ highest: 6 })).toEqual([1]);
    expect(filteredIds({ lowest: 6, highest: 7 })).toEqual([2, 3, 1]);
    expect(filteredIds({ highest: 0 })).toEqual([]);
  });

  it("needs the artist and the score to fit", () => {
    expect(filteredIds({ artist: "Guns N’ Lanterns", lowest: 7 })).toEqual([2]);
  });
});

describe("uniqueNames", () => {
  it("lists each name once, in order, whatever its punctuation", () => {
    const names = ["Mara Quill", "Don’t Look", "ann", "Don't Look"];
    expect(uniqueNames(names)).toEqual(["ann", "Don’t Look", "Mara Quill"]);
  });
});
