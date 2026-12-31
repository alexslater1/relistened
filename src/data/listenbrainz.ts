import type { Play } from "../lib/plays.ts";

const PLAYS_URL = "https://api.listenbrainz.org/1/user/alexslater1/listens";
const TIMEOUT_MS = 10_000;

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
 * The newest plays, up to `count`. Throws if ListenBrainz sends anything else,
 * such as its "Verifying your browser" page.
 */
export async function loadPlays(count: number): Promise<RecentPlays> {
  const response = await fetch(`${PLAYS_URL}?count=${count}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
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
