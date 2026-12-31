const SEARCH_URL = "https://musicbrainz.org/ws/2/release-group";

// MusicBrainz allows one request a second, and often refuses the first few
// tries as too busy
const REQUEST_GAP_MS = 1100;
const KEEP_TRYING_MS = 8000;
const TIMEOUT_MS = 10_000;

/** An album in MusicBrainz, shared by all its editions. */
export interface FoundAlbum {
  releaseGroupId: string;
  title: string;
  artist: string;
  /** Such as Album, EP or Live. */
  type: string;
  year: string | null;
}

/** The parts used of a release group, which is an album's set of editions. */
export interface ReleaseGroup {
  id: string;
  title: string;
  /** How many editions it has. */
  count: number;
  "primary-type": string;
  "secondary-types"?: string[];
  "first-release-date"?: string;
  "artist-credit": { name: string; joinphrase?: string }[];
}

/**
 * Albums and EPs matching a title, an artist or some of both, best known
 * first. While MusicBrainz is busy it keeps trying, calling `onBusy` each time
 * it's refused, and throws if there's still no answer.
 */
export async function searchAlbums(
  text: string,
  signal: AbortSignal,
  onBusy: () => void,
): Promise<FoundAlbum[]> {
  const params = new URLSearchParams({
    query: albumQuery(text),
    fmt: "json",
    limit: "100",
  });
  const giveUpAt = Date.now() + KEEP_TRYING_MS;
  for (;;) {
    await waitForTurn(signal);
    const response = await fetch(`${SEARCH_URL}?${params}`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
    if (response.ok) {
      const found: { "release-groups": ReleaseGroup[] } = await response.json();
      return rankAlbums(found["release-groups"]);
    }
    if (response.status !== 503 || Date.now() >= giveUpAt) {
      throw new Error(`MusicBrainz answered with ${response.status}`);
    }
    onBusy();
  }
}

/**
 * The search, where each word can be in the album's title, the title of one of
 * its editions or the artist's name.
 */
export function albumQuery(text: string): string {
  const words = text.trim().split(/\s+/);
  const spelt = words.filter((word) => /[\p{L}\p{N}]/u.test(word));
  // A title can be only symbols, such as "÷"
  const matches = (spelt.length > 0 ? spelt : words).map((word) => {
    const quoted = `"${word.replace(/["\\]/g, "\\$&")}"`;
    return `(releasegroup:${quoted} OR release:${quoted} OR artist:${quoted})`;
  });
  return [
    ...matches,
    "(primarytype:album OR primarytype:ep)",
    "status:official", // leaves out bootlegs, which crowd out the albums
  ].join(" AND ");
}

/**
 * Ordered by number of editions, as MusicBrainz's own order can put a
 * well-known album below dozens of others with the same name.
 */
export function rankAlbums(groups: ReleaseGroup[]): FoundAlbum[] {
  return groups
    .toSorted((a, b) => b.count - a.count)
    .map((group) => ({
      releaseGroupId: group.id,
      title: group.title,
      artist: group["artist-credit"]
        .map(({ name, joinphrase = "" }) => name + joinphrase)
        .join(""),
      type: group["secondary-types"]?.[0] ?? group["primary-type"],
      year: group["first-release-date"]?.slice(0, 4) || null,
    }));
}

let nextRequestAt = 0;

/** Waits until another request is allowed. Throws if `signal` is aborted. */
async function waitForTurn(signal: AbortSignal): Promise<void> {
  const wait = nextRequestAt - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  signal.throwIfAborted();
  nextRequestAt = Date.now() + REQUEST_GAP_MS;
}
