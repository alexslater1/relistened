const API_URL = "https://musicbrainz.org/ws/2";

// MusicBrainz allows one request a second, and often refuses the first few
// tries as too busy
const REQUEST_GAP_MS = 1100;
const KEEP_TRYING_MS = 8000;
// Nobody is waiting for these, so they can take longer
const KEEP_LOOKING_UP_MS = 30_000;
const TIMEOUT_MS = 10_000;

// Sorts after every real date
const UNKNOWN_DATE = "9999";

// Leaves out singles, and bootlegs, which crowd out the albums
const ALBUMS_ONLY = "(primarytype:album OR primarytype:ep) AND status:official";

// What Spotify adds to the title of an edition, such as "(Deluxe Edition)" or
// "- 2011 Remaster". "(Taylor's Version)" is a different album, so it stays.
const EDITION_WORDS =
  "deluxe|editions?|expanded|remaster(?:ed)?|anniversary|bonus|reissue|soundtrack";
const EDITION_ENDING = new RegExp(
  `(?:\\s*[([][^()[\\]]*\\b(?:${EDITION_WORDS})\\b[^()[\\]]*[)\\]]|\\s+-\\s[^-]*\\b(?:${EDITION_WORDS})\\b[^-]*)+$`,
  "i",
);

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

/** An edition of an album, such as a CD or a deluxe version. */
export interface Release {
  id: string;
  /** Such as 1997-05-21 or 1997. Missing or empty if it isn't known. */
  date?: string;
  media: { "track-count": number }[];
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
  return rankAlbums(
    await findGroups(albumQuery(text), signal, KEEP_TRYING_MS, onBusy),
  );
}

/**
 * The album or EP that one on Spotify is an edition of, and how many tracks it
 * usually has. Null if MusicBrainz doesn't have it. Keeps trying while
 * MusicBrainz is busy, and throws if there's still no answer.
 */
export async function findAlbum(
  title: string,
  artist: string,
  signal: AbortSignal,
): Promise<{ album: FoundAlbum; trackCount: number } | null> {
  const name = withoutEdition(title);
  const query = [
    `(releasegroup:${quote(name)} OR release:${quote(name)})`,
    `artist:${quote(artist)}`,
    ALBUMS_ONLY,
  ].join(" AND ");
  const album = pickAlbum(
    await findGroups(query, signal, KEEP_LOOKING_UP_MS),
    name,
  );
  if (!album) return null;
  const trackCount = usualTrackCount(
    await loadEditions(album.releaseGroupId, signal),
  );
  return trackCount === null ? null : { album, trackCount };
}

/**
 * The titles of an album's tracks, in order. Empty if MusicBrainz doesn't list
 * them. Keeps trying while it's busy, and throws if there's still no answer.
 */
export async function loadTracks(
  releaseGroupId: string,
  signal: AbortSignal,
): Promise<string[]> {
  const edition = pickEdition(await loadEditions(releaseGroupId, signal));
  if (!edition) return [];
  // Asked for separately, as including tracks above returns fewer editions
  const { media } = await request<{
    media: { tracks?: { title: string }[] }[];
  }>(
    `release/${edition.id}`,
    { inc: "recordings" },
    signal,
    KEEP_LOOKING_UP_MS,
  );
  return media.flatMap(({ tracks = [] }) => tracks.map(({ title }) => title));
}

async function loadEditions(
  releaseGroupId: string,
  signal: AbortSignal,
): Promise<Release[]> {
  const { releases } = await request<{ releases: Release[] }>(
    "release",
    { "release-group": releaseGroupId, status: "official", inc: "media" },
    signal,
    KEEP_LOOKING_UP_MS,
  );
  return releases;
}

async function findGroups(
  query: string,
  signal: AbortSignal,
  keepTryingMs: number,
  onBusy?: () => void,
): Promise<ReleaseGroup[]> {
  const found = await request<{ "release-groups": ReleaseGroup[] }>(
    "release-group",
    { query },
    signal,
    keepTryingMs,
    onBusy,
  );
  return found["release-groups"];
}

async function request<Answer>(
  path: string,
  search: Record<string, string>,
  signal: AbortSignal,
  keepTryingMs: number,
  onBusy?: () => void,
): Promise<Answer> {
  const params = new URLSearchParams({ ...search, fmt: "json", limit: "100" });
  const giveUpAt = Date.now() + keepTryingMs;
  for (;;) {
    await waitForTurn(signal);
    const response = await fetch(`${API_URL}/${path}?${params}`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
    if (response.ok) return response.json();
    if (response.status !== 503 || Date.now() >= giveUpAt) {
      throw new Error(`MusicBrainz answered with ${response.status}`);
    }
    onBusy?.();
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
    const quoted = quote(word);
    return `(releasegroup:${quoted} OR release:${quoted} OR artist:${quoted})`;
  });
  return [...matches, ALBUMS_ONLY].join(" AND ");
}

function quote(text: string): string {
  return `"${text.replace(/["\\]/g, "\\$&")}"`;
}

/** Takes endings such as "(Deluxe Edition)" off a title from Spotify. */
export function withoutEdition(title: string): string {
  return title.replace(EDITION_ENDING, "");
}

/**
 * The best match for a title. A search for "Rumours" also finds "Rumours Live",
 * so the same title wins, then MusicBrainz's own order.
 */
export function pickAlbum(
  groups: ReleaseGroup[],
  title: string,
): FoundAlbum | undefined {
  const sameTitle = groups.filter(
    (group) => lettersOf(group.title) === lettersOf(title),
  );
  return rankAlbums(sameTitle.length > 0 ? sameTitle : groups.slice(0, 1))[0];
}

/** Spotify and MusicBrainz often differ on capitals, spaces and punctuation. */
function lettersOf(title: string): string {
  return title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

/**
 * The track count most editions share, or the lowest of those that tie. Null if
 * none is known.
 */
export function usualTrackCount(releases: Release[]): number | null {
  const editions = new Map<number, number>();
  for (const release of releases) {
    const tracks = trackCount(release);
    if (tracks > 0) editions.set(tracks, (editions.get(tracks) ?? 0) + 1);
  }
  const [usual] = [...editions].toSorted(
    ([tracksA, a], [tracksB, b]) => b - a || tracksA - tracksB,
  );
  return usual?.[0] ?? null;
}

/** The earliest edition with the usual number of tracks, if there is one. */
export function pickEdition(releases: Release[]): Release | undefined {
  const usual = usualTrackCount(releases);
  const [earliest] = releases
    .filter((release) => trackCount(release) === usual)
    .toSorted((a, b) =>
      (a.date || UNKNOWN_DATE).localeCompare(b.date || UNKNOWN_DATE),
    );
  return earliest;
}

function trackCount({ media }: Release): number {
  return media.reduce((sum, disc) => sum + disc["track-count"], 0);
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
