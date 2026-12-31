import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadPlays } from "./listenbrainz.ts";

function play(info: object) {
  return {
    listened_at: Date.UTC(2026, 2, 1, 21, 36) / 1000,
    track_metadata: {
      release_name: "Paper Lanterns",
      additional_info: {
        spotify_album_id: "https://open.spotify.com/album/1a2b",
        release_artist_names: ["The Tin Harbour", "Mara Quill"],
        discnumber: 2,
        tracknumber: 7,
        ...info,
      },
    },
  };
}

function answer(...listens: object[]): Response {
  return Response.json({ payload: { listens } });
}

describe("loadPlays", () => {
  const request = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", request);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("reads what was played and when", async () => {
    request.mockResolvedValue(answer(play({})));
    expect(await loadPlays(10)).toEqual({
      lastPlay: new Date("2026-03-01T21:36:00Z"),
      plays: [
        {
          spotifyId: "1a2b",
          title: "Paper Lanterns",
          artist: "The Tin Harbour",
          track: "2-7",
          playedAt: new Date("2026-03-01T21:36:00Z"),
        },
      ],
    });
  });

  it("only uses the time of a play that didn't come from Spotify", async () => {
    request.mockResolvedValue(answer(play({ spotify_album_id: undefined })));
    expect(await loadPlays(10)).toEqual({
      lastPlay: new Date("2026-03-01T21:36:00Z"),
      plays: [],
    });
  });

  it("copes with there being no plays", async () => {
    request.mockResolvedValue(answer());
    expect(await loadPlays(10)).toEqual({ lastPlay: null, plays: [] });
  });

  it("fails when it's sent a page instead of plays", async () => {
    const page = "<!doctype html><title>Verifying your browser</title>";
    request.mockResolvedValue(new Response(page));
    await expect(loadPlays(10)).rejects.toThrow();
  });

  it("fails when it's refused", async () => {
    request.mockResolvedValue(Response.json({ code: 429 }, { status: 429 }));
    await expect(loadPlays(10)).rejects.toThrow("429");
  });
});
