import type { Play } from "../lib/plays.ts";

const PLAYS_URL = "https://api.listenbrainz.org/1/user/alexslater1/listens";
const TIMEOUT_MS = 10_000;

// ListenBrainz allows one request a second, and often sends its "Verifying
// your browser" page instead of plays
const REQUEST_GAP_MS = 1100;
const MOST_TRIES = 8;

/** The most plays ListenBrainz returns at once. */
export const MOST_PLAYS = 1000;

export interface RecentPlays {
  /** When the newest play started, or null if there are no plays. */
  lastPlay: Date | null;
  /** The ones from Spotify, which say what album they were played from. */
  plays: Play[];
}

/** The parts used of a play, which only has the details if Spotify sent it. */
interface ListenBrainzPlay {
  listened_at: number;
  track_metadata: {
    release_name?: string;
    additional_info?: {
      spotify_album_id?: string;
      release_artist_names?: string[];
      discnumber?: number;
      tracknumber?: number;
    };
  };
}

/**
 * The newest plays, up to `count`. Asks again if the browser can't read the
 * answer, and throws if it never can or ListenBrainz refuses.
 */
export async function loadPlays(
  count: number,
  signal: AbortSignal,
): Promise<RecentPlays> {
  const response = await request(count, signal);
  if (!response.ok) {
    throw new Error(`ListenBrainz answered with ${response.status}`);
  }
  const { payload }: { payload: { listens: ListenBrainzPlay[] } } =
    await response.json();
  const newest = payload.listens.at(0);
  return {
    lastPlay: newest ? readTime(newest) : null,
    plays: payload.listens.flatMap(readPlay),
  };
}

async function request(count: number, signal: AbortSignal): Promise<Response> {
  for (let tries = 1; ; tries++) {
    try {
      return await fetch(`${PLAYS_URL}?count=${count}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
      });
    } catch (error) {
      // Browsers hide the "Verifying your browser" page from other sites, so
      // it looks the same as a lost connection
      if (!(error instanceof TypeError) || tries === MOST_TRIES) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, REQUEST_GAP_MS));
    signal.throwIfAborted();
  }
}

function readPlay(listen: ListenBrainzPlay): Play[] {
  const { release_name: title, additional_info: info } = listen.track_metadata;
  const artist = info?.release_artist_names?.[0];
  if (!title || !artist || !info?.spotify_album_id) return [];
  return [
    {
      // It's sent as an address, such as https://open.spotify.com/album/1a2b
      spotifyId: info.spotify_album_id.split("/").at(-1)!,
      title,
      artist,
      // Spotify can give the same track more than one ID, but not position
      track: `${info.discnumber}-${info.tracknumber}`,
      playedAt: readTime(listen),
    },
  ];
}

function readTime(listen: ListenBrainzPlay): Date {
  return new Date(listen.listened_at * 1000);
}
