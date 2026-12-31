import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  albumQuery,
  findAlbum,
  loadTracks,
  pickAlbum,
  pickEdition,
  rankAlbums,
  searchAlbums,
  usualTrackCount,
  withoutEdition,
  type ReleaseGroup,
} from "./musicbrainz.ts";

const TYPES = "(primarytype:album OR primarytype:ep) AND status:official";

function group(changes: Partial<ReleaseGroup>): ReleaseGroup {
  return {
    id: "group-1",
    title: "Paper Lanterns",
    count: 1,
    "primary-type": "Album",
    "artist-credit": [{ name: "The Example Band" }],
    ...changes,
  };
}

describe("albumQuery", () => {
  it("looks for each word in the title, an edition's title or the artist", () => {
    expect(albumQuery("  paper  example ")).toBe(
      '(releasegroup:"paper" OR release:"paper" OR artist:"paper") AND ' +
        '(releasegroup:"example" OR release:"example" OR artist:"example") AND ' +
        TYPES,
    );
  });

  it("escapes quotes and backslashes", () => {
    expect(albumQuery('7"\\')).toBe(
      `(releasegroup:"7\\"\\\\" OR release:"7\\"\\\\" OR artist:"7\\"\\\\") AND ${TYPES}`,
    );
  });

  it("ignores a dash between artist and title", () => {
    expect(albumQuery("example - paper")).toBe(albumQuery("example paper"));
  });

  it("keeps a title that's only symbols", () => {
    expect(albumQuery("÷")).toBe(
      `(releasegroup:"÷" OR release:"÷" OR artist:"÷") AND ${TYPES}`,
    );
  });
});

describe("rankAlbums", () => {
  it("puts the album with the most editions first", () => {
    const ranked = rankAlbums([
      group({ id: "tribute", count: 2 }),
      group({ id: "famous", count: 40 }),
      group({ id: "tribute-2", count: 2 }),
    ]);
    expect(ranked.map((album) => album.releaseGroupId)).toEqual([
      "famous",
      "tribute",
      "tribute-2",
    ]);
  });

  it("joins the artists as they're credited", () => {
    const credit = [{ name: "Ann", joinphrase: " & " }, { name: "Bob" }];
    expect(rankAlbums([group({ "artist-credit": credit })])[0].artist).toBe(
      "Ann & Bob",
    );
  });

  it("names the more specific type", () => {
    const [live, ep] = rankAlbums([
      group({ "secondary-types": ["Live"] }),
      group({ "primary-type": "EP" }),
    ]);
    expect(live.type).toBe("Live");
    expect(ep.type).toBe("EP");
  });

  it.each([
    ["1997-05-21", "1997"],
    ["1997", "1997"],
    ["", null],
    [undefined, null],
  ])("reads the year of %j as %j", (date, year) => {
    expect(rankAlbums([group({ "first-release-date": date })])[0].year).toBe(
      year,
    );
  });
});

describe("withoutEdition", () => {
  it.each([
    ["Paper Lanterns (Deluxe Edition)", "Paper Lanterns"],
    ["Paper Lanterns [2011 Remastered]", "Paper Lanterns"],
    ["Paper Lanterns (Deluxe) [Remastered]", "Paper Lanterns"],
    ["Paper Lanterns (Ann Mix - 2023 Remaster)", "Paper Lanterns"],
    ["Paper Lanterns - 2011 Remaster", "Paper Lanterns"],
    ["Paper Lanterns (Original Motion Picture Soundtrack)", "Paper Lanterns"],
  ])("shortens %s", (title, expected) => {
    expect(withoutEdition(title)).toBe(expected);
  });

  it.each([
    "Paper Lanterns",
    "Paper Lanterns (Ann's Version)",
    "Paper Lanterns (Live in Leeds)",
    "(Paper) Lanterns",
    "Bonus Lanterns",
    "Paper - Lanterns",
  ])("leaves %s alone", (title) => {
    expect(withoutEdition(title)).toBe(title);
  });
});

describe("pickAlbum", () => {
  const live = group({ id: "live", title: "Paper Lanterns Live", count: 9 });

  it("prefers the same title, however it's punctuated", () => {
    const studio = group({ id: "studio", title: "Paper / Lanterns" });
    const picked = pickAlbum([live, studio], "paper/lanterns");
    expect(picked?.releaseGroupId).toBe("studio");
  });

  it("picks the best known of several with the same title", () => {
    const groups = [group({ id: "a", count: 2 }), group({ id: "b", count: 5 })];
    expect(pickAlbum(groups, "Paper Lanterns")?.releaseGroupId).toBe("b");
  });

  it("takes the first when only an edition has that title", () => {
    const groups = [group({ id: "first" }), live];
    expect(pickAlbum(groups, "Paper Lanterns XX")?.releaseGroupId).toBe(
      "first",
    );
  });

  it("finds nothing among no albums", () => {
    expect(pickAlbum([], "Paper Lanterns")).toBeUndefined();
  });
});

/** An edition with this many tracks on each disc. */
function release(...discs: number[]) {
  return {
    id: "edition-1",
    media: discs.map((tracks) => ({ "track-count": tracks })),
  };
}

describe("usualTrackCount", () => {
  it("takes the count most editions share, adding up discs", () => {
    const editions = [release(20), release(6, 6), release(12), release(12, 11)];
    expect(usualTrackCount(editions)).toBe(12);
  });

  it("takes the lowest when there's a tie", () => {
    expect(usualTrackCount([release(15), release(12)])).toBe(12);
  });

  it("ignores editions without a track count", () => {
    expect(usualTrackCount([release(0), release(), release(10)])).toBe(10);
    expect(usualTrackCount([release()])).toBeNull();
  });
});

describe("pickEdition", () => {
  function dated(id: string, tracks: number, date?: string) {
    return { ...release(tracks), id, date };
  }

  it("takes the earliest edition with the usual number of tracks", () => {
    const editions = [
      dated("undated", 12),
      dated("blank", 12, ""),
      dated("reissue", 12, "2009-03-24"),
      dated("original", 12, "1997"),
      dated("promo", 4, "1996-11-01"),
    ];
    expect(pickEdition(editions)?.id).toBe("original");
  });

  it("finds nothing when no edition has a track count", () => {
    expect(pickEdition([release()])).toBeUndefined();
    expect(pickEdition([])).toBeUndefined();
  });
});

describe("searching", () => {
  const request = vi.fn<typeof fetch>();
  const onBusy = vi.fn();
  const busy = () => new Response("{}", { status: 503 });
  const found = () => Response.json({ "release-groups": [group({})] });

  // One clock for every test, as the time of the last request is remembered
  beforeAll(() => {
    vi.useFakeTimers();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    vi.advanceTimersByTime(60_000);
    vi.stubGlobal("fetch", request);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  function search(signal = new AbortController().signal) {
    const result = searchAlbums("paper", signal, onBusy);
    result.catch(() => {}); // each test checks it once the time has passed
    return result;
  }

  it("finds the album a deluxe edition belongs to and its track count", async () => {
    request.mockImplementationOnce(async () => found());
    request.mockImplementationOnce(async () => busy());
    request.mockImplementationOnce(async () =>
      Response.json({ releases: [release(10), release(10), release(18)] }),
    );
    const result = findAlbum(
      "Paper Lanterns (Deluxe)",
      "The Example Band",
      new AbortController().signal,
    );
    await vi.advanceTimersByTimeAsync(4000);
    expect(await result).toMatchObject({
      album: { releaseGroupId: "group-1" },
      trackCount: 10,
    });
    const [search, editions] = request.mock.calls.map(
      ([address]) => new URL(String(address)).searchParams,
    );
    expect(search.get("query")).toBe(
      '(releasegroup:"Paper Lanterns" OR release:"Paper Lanterns") AND ' +
        `artist:"The Example Band" AND ${TYPES}`,
    );
    expect(editions.get("release-group")).toBe("group-1");
  });

  it("lists the tracks of every disc in order", async () => {
    request.mockImplementationOnce(async () =>
      Response.json({ releases: [release(2, 1)] }),
    );
    request.mockImplementationOnce(async () =>
      Response.json({
        media: [
          { tracks: [{ title: "Slow Ferry" }, { title: "Low Tide" }] },
          { tracks: [{ title: "Last One Out" }] },
        ],
      }),
    );
    const result = loadTracks("group-1", new AbortController().signal);
    await vi.advanceTimersByTimeAsync(2000);
    expect(await result).toEqual(["Slow Ferry", "Low Tide", "Last One Out"]);
    const { pathname, searchParams } = new URL(
      String(request.mock.calls[1][0]),
    );
    expect(pathname).toBe("/ws/2/release/edition-1");
    expect(searchParams.get("inc")).toBe("recordings");
  });

  it("tries again about a second apart while MusicBrainz is busy", async () => {
    request.mockImplementationOnce(async () => busy());
    request.mockImplementationOnce(async () => busy());
    request.mockImplementationOnce(async () => found());
    const result = search();

    await vi.advanceTimersByTimeAsync(1000);
    expect(request).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000);
    expect(request).toHaveBeenCalledTimes(3);
    expect(onBusy).toHaveBeenCalledTimes(2);
    expect((await result)[0].title).toBe("Paper Lanterns");
  });

  it("gives up after about eight seconds", async () => {
    request.mockImplementation(async () => busy());
    const result = search();
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(result).rejects.toThrow("503");
    expect(request).toHaveBeenCalledTimes(9);
  });

  it("doesn't repeat a request that was refused for another reason", async () => {
    request.mockImplementation(async () => new Response("", { status: 400 }));
    const result = search();
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(result).rejects.toThrow("400");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("stops trying once it's cancelled", async () => {
    request.mockImplementation(async () => busy());
    const controller = new AbortController();
    const result = search(controller.signal);
    await vi.advanceTimersByTimeAsync(500);
    controller.abort();
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(result).rejects.toThrow();
    expect(request).toHaveBeenCalledTimes(1);
  });
});
