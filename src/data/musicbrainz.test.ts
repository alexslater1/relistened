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
  rankAlbums,
  searchAlbums,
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

describe("searchAlbums", () => {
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
