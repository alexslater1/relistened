import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import App from "./App.tsx";
import { useHash } from "./components/useHash.ts";
import { useOwner } from "./data/useOwner.ts";

// Making the real client needs an address and key
vi.mock("./data/supabase.ts", () => ({ supabase: {} }));
vi.mock("./data/useOwner.ts", () => ({ useOwner: vi.fn(() => false) }));
vi.mock("./components/useHash.ts", () => ({ useHash: vi.fn(() => "") }));

describe("App", () => {
  it("renders the app name", () => {
    expect(renderToString(<App />)).toContain("Relistened");
  });

  it("only offers search to the owner", () => {
    expect(renderToString(<App />)).not.toContain('href="#/search"');
    vi.mocked(useOwner).mockReturnValueOnce(true);
    expect(renderToString(<App />)).toContain('href="#/search"');
  });

  it("asks anyone else to log in before searching", () => {
    vi.mocked(useHash).mockReturnValueOnce("#/search");
    const html = renderToString(<App />);
    expect(html).toContain('type="password"');
    expect(html).not.toContain('type="search"');
  });

  it("shows an album's page to anyone", () => {
    vi.mocked(useHash).mockReturnValueOnce("#/album/1");
    const html = renderToString(<App />);
    expect(html).toContain("← Top albums");
    expect(html).not.toContain('type="password"');
  });

  it("goes back to the diary from a listen opened there", () => {
    vi.mocked(useHash).mockReturnValueOnce("#/album/1?listen=2");
    expect(renderToString(<App />)).toContain("← Diary");
  });

  it("shows the diary to anyone", () => {
    vi.mocked(useHash).mockReturnValueOnce("#/diary");
    const html = renderToString(<App />);
    expect(html).toContain("<h1>Diary</h1>");
    expect(html).not.toContain('type="password"');
  });

  it("shows the stats to anyone", () => {
    vi.mocked(useHash).mockReturnValueOnce("#/stats");
    const html = renderToString(<App />);
    expect(html).toContain("<h1>Stats</h1>");
    expect(html).not.toContain('type="password"');
  });

  it("shows listen later to anyone", () => {
    vi.mocked(useHash).mockReturnValueOnce("#/later");
    const html = renderToString(<App />);
    expect(html).toContain("<h1>Listen later</h1>");
    expect(html).not.toContain('type="password"');
  });

  it("shows the suggested page to anyone", () => {
    vi.mocked(useHash).mockReturnValueOnce("#/suggested");
    const html = renderToString(<App />);
    expect(html).toContain("<h1>Suggested</h1>");
    expect(html).not.toContain('type="password"');
  });

  it("asks anyone else to log in before scoring a suggestion", () => {
    vi.mocked(useHash).mockReturnValueOnce("#/suggested/1");
    expect(renderToString(<App />)).toContain('type="password"');
  });

  it("doesn't ask before it knows who's logged in", () => {
    vi.mocked(useHash).mockReturnValueOnce("#/search");
    vi.mocked(useOwner).mockReturnValueOnce(null);
    expect(renderToString(<App />)).not.toContain('type="password"');
  });
});
