const DAY_MS = 24 * 60 * 60 * 1000;

/** How much of an album has to be played for it to count as a listen. */
const MOSTLY_PLAYED = 0.75;

/** The fewest tracks worth looking an album up for, as an EP can have four. */
const FEWEST_TRACKS = 3;

/** One track played on Spotify. */
export interface Play {
  /** Spotify's ID for the edition of the album it was played from. */
  spotifyId: string;
  title: string;
  /** The album's first artist, who may not be the track's. */
  artist: string;
  /** Anything that tells the album's tracks apart. */
  track: string;
  playedAt: Date;
}

/** Everything played from one edition of an album. */
export interface PlayedAlbum {
  spotifyId: string;
  title: string;
  artist: string;
  /** Oldest first. */
  plays: Play[];
}

/** One time through most of an album. */
export interface PlayedListen {
  /** When its first and last tracks were played. */
  startedAt: Date;
  endedAt: Date;
}

/** Albums with enough different tracks played to be worth looking up. */
export function groupByAlbum(plays: Play[]): PlayedAlbum[] {
  const oldestFirst = plays.toSorted(
    (a, b) => a.playedAt.getTime() - b.playedAt.getTime(),
  );
  const albums = new Map<string, PlayedAlbum>();
  for (const play of oldestFirst) {
    const { spotifyId, title, artist } = play;
    const album = albums.get(spotifyId);
    if (album) album.plays.push(play);
    else albums.set(spotifyId, { spotifyId, title, artist, plays: [play] });
  }
  return [...albums.values()].filter(
    (album) => countTracks(album.plays) >= FEWEST_TRACKS,
  );
}

/**
 * Each time most of an album was played within a day, oldest first. `plays`
 * are all from that album, oldest first. `trackCount` is how many tracks the
 * album usually has, so a deluxe edition doesn't need its extra ones played.
 */
export function findListens(plays: Play[], trackCount: number): PlayedListen[] {
  const listens: PlayedListen[] = [];
  let run: Play[] = [];

  function finishRun() {
    if (!mostlyPlayed(run, trackCount)) return;
    listens.push({ startedAt: run[0].playedAt, endedAt: run.at(-1)!.playedAt });
    run = [];
  }

  for (const play of plays) {
    const isRepeat = run.some(({ track }) => track === play.track);
    if (isRepeat || (run.length > 0 && !withinDay(run[0], play))) finishRun();
    run.push(play);
    // A track heard the night before shouldn't make the listen start then, if
    // it was played again with the rest
    while (!withinDay(run[0], play) || isPlayedAgain(run)) run.shift();
  }
  finishRun();
  return listens;
}

function mostlyPlayed(plays: Play[], trackCount: number): boolean {
  return countTracks(plays) >= trackCount * MOSTLY_PLAYED;
}

function countTracks(plays: Play[]): number {
  return new Set(plays.map(({ track }) => track)).size;
}

function withinDay(first: Play, last: Play): boolean {
  return last.playedAt.getTime() - first.playedAt.getTime() <= DAY_MS;
}

/** Whether the first track of `run` comes up again later in it. */
function isPlayedAgain([first, ...rest]: Play[]): boolean {
  return rest.some(({ track }) => track === first.track);
}
