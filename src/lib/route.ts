import type { AlbumFilters, PickedAlbum } from "./albums.ts";
import { readPeriod, type Period } from "./period.ts";

export type Route =
  | { screen: "albums"; filters: AlbumFilters }
  | { screen: "album"; id: number; listenId: number | null }
  | { screen: "diary" }
  | { screen: "stats"; period: Period | null }
  | { screen: "later" }
  | { screen: "suggested" }
  | { screen: "suggestion"; id: number }
  | { screen: "login" }
  | { screen: "search"; text: string }
  | { screen: "add" }
  | { screen: "log"; album: PickedAlbum };

const NO_FILTERS: AlbumFilters = { artist: null, lowest: null, highest: null };

/** The screen for an address's hash. Anything unknown is the album list. */
export function parseRoute(hash: string): Route {
  const [path, query] = hash.split("?", 2);
  const params = new URLSearchParams(query);
  if (path === "#/search") {
    return { screen: "search", text: params.get("for")?.trim() ?? "" };
  }
  if (path === "#/log") {
    const title = params.get("title")?.trim();
    const artist = params.get("artist")?.trim();
    if (!title || !artist) return { screen: "albums", filters: NO_FILTERS };
    const releaseGroupId = params.get("group");
    const type = params.get("type");
    return { screen: "log", album: { releaseGroupId, title, artist, type } };
  }
  const albumId = path.match(/^#\/album\/(\d+)$/)?.[1];
  if (albumId) {
    const listenId = Number(params.get("listen")) || null;
    return { screen: "album", id: Number(albumId), listenId };
  }
  const suggestionId = path.match(/^#\/suggested\/(\d+)$/)?.[1];
  if (suggestionId) return { screen: "suggestion", id: Number(suggestionId) };
  if (path === "#/diary") return { screen: "diary" };
  if (path === "#/stats") {
    const period = readPeriod(params.get("from"), params.get("to"));
    return { screen: "stats", period };
  }
  if (path === "#/later") return { screen: "later" };
  if (path === "#/suggested") return { screen: "suggested" };
  if (path === "#/add") return { screen: "add" };
  if (path === "#/login") return { screen: "login" };
  return {
    screen: "albums",
    filters: {
      artist: params.get("artist")?.trim() || null,
      lowest: readScore(params.get("from")),
      highest: readScore(params.get("to")),
    },
  };
}

function readScore(text: string | null): number | null {
  // Number("") is 0, which is a real score
  if (!text?.trim()) return null;
  const score = Number(text);
  return Number.isNaN(score) ? null : score;
}

/** The hash for Top albums, narrowed by the filters. */
export function albumsHash({ artist, lowest, highest }: AlbumFilters): string {
  const params = new URLSearchParams();
  if (artist) params.set("artist", artist);
  if (lowest !== null) params.set("from", String(lowest));
  if (highest !== null) params.set("to", String(highest));
  return params.size > 0 ? `#/?${params}` : "#/";
}

/** The hash for the stats in a period, or of everything if it's null. */
export function statsHash(period: Period | null): string {
  if (!period) return "#/stats";
  const { first, last } = period;
  return `#/stats?${new URLSearchParams({ from: first, to: last })}`;
}

/** The hash for a saved album's page. */
export function albumHash(id: number): string {
  return `#/album/${id}`;
}

/** The hash for an album's page with one listen selected. */
export function listenHash(albumId: number, listenId: number): string {
  return `${albumHash(albumId)}?listen=${listenId}`;
}

/** The hash for scoring a suggestion. */
export function suggestionHash(id: number): string {
  return `#/suggested/${id}`;
}

/** The hash that searches for albums matching `text`. */
export function searchHash(text: string): string {
  return `#/search?${new URLSearchParams({ for: text })}`;
}

/** The hash for logging an album, with all the form needs to know about it. */
export function logHash(album: PickedAlbum): string {
  const { releaseGroupId, title, artist, type } = album;
  const params = new URLSearchParams({ title, artist });
  if (releaseGroupId) params.set("group", releaseGroupId);
  if (type) params.set("type", type);
  return `#/log?${params}`;
}
