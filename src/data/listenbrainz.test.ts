import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadLastPlay } from "./listenbrainz.ts";

describe("loadLastPlay", () => {
  const request = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", request);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("reads when the newest play started", async () => {
    const listens = [{ listened_at: Date.UTC(2026, 2, 1, 21, 36) / 1000 }];
    request.mockResolvedValue(Response.json({ payload: { listens } }));
    expect(await loadLastPlay()).toEqual(new Date("2026-03-01T21:36:00Z"));
  });

  it("copes with there being no plays", async () => {
    request.mockResolvedValue(Response.json({ payload: { listens: [] } }));
    expect(await loadLastPlay()).toBeNull();
  });

  it("fails when it's sent a page instead of plays", async () => {
    const page = "<!doctype html><title>Verifying your browser</title>";
    request.mockResolvedValue(new Response(page));
    await expect(loadLastPlay()).rejects.toThrow();
  });

  it("fails when it's refused", async () => {
    request.mockResolvedValue(Response.json({ code: 429 }, { status: 429 }));
    await expect(loadLastPlay()).rejects.toThrow("429");
  });
});
