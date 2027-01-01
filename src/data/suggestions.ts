import type { SavedAlbum } from "../lib/albums.ts";
import {
  findListens,
  groupByAlbum,
  type Play,
  type PlayedAlbum,
} from "../lib/plays.ts";
import { compareWithSaved, type FoundListen } from "../lib/suggestions.ts";
import { saveAlbum } from "./albums.ts";
import { findAlbum } from "./musicbrainz.ts";
import { supabase } from "./supabase.ts";

/** How long before looking again for an album MusicBrainz didn't have. */
const CHECK_AGAIN_MS = 7 * 24 * 60 * 60 * 1000;

/** A listen that hasn't been scored or dismissed. */
export interface Suggestion {
  id: number;
  startedAt: string;
  album: SavedAlbum;
}

/** The album being looked up, and how far through the new ones it is. */
export interface Lookup {
  title: string;
  position: number;
  total: number;
}

/** What an album on Spotify turned out to be. */
interface CheckedAlbum {
  spotifyId: string;
  /** Null, like the track count, if MusicBrainz didn't have it. */
  albumId: number | null;
  trackCount: number | null;
  checkedAt: string;
}

/** Suggestions still to be scored or dismissed, newest first. */
export async function loadSuggestions(): Promise<Suggestion[]> {
  const { data } = await supabase
    .from("suggestions")
    .select(
      "id, startedAt:started_at, album:albums(id, releaseGroupId:release_group_id, title, artist, type)",
    )
    .is("dismissed_at", null)
    .is("listen_id", null)
    .order("started_at", { ascending: false })
    .overrideTypes<Suggestion[], { merge: false }>()
    .throwOnError();
  return data;
}

/** Hides a suggestion for good, or returns a message saying why it couldn't. */
export async function dismissSuggestion(id: number): Promise<string | null> {
  const { error } = await supabase
    .from("suggestions")
    .update({ dismissed_at: new Date().toISOString() })
    .eq("id", id);
  if (!error) return null;
  console.error(error);
  return "Couldn't dismiss this. Check your connection and try again.";
}

/**
 * Takes a suggestion off the list by linking it to the listen it became.
 * Returns whether that worked.
 */
export async function linkListen(
  id: number,
  listenId: number,
): Promise<boolean> {
  const { error } = await supabase
    .from("suggestions")
    .update({ listen_id: listenId })
    .eq("id", id);
  if (error) console.error(error);
  return !error;
}

/**
 * Saves a suggestion for each time half of an album was played, calling
 * `onSaved` when there are some. Albums that haven't been seen before are
 * looked up in MusicBrainz, which can take several seconds each, calling
 * `onLookUp` before each one. Throws if one can't be, keeping what was saved
 * before it.
 */
export async function findSuggestions(
  plays: Play[],
  signal: AbortSignal,
  onSaved: () => void,
  onLookUp: (lookup: Lookup) => void,
): Promise<void> {
  const played = groupByAlbum(plays);
  const checked = await loadChecked(played.map(({ spotifyId }) => spotifyId));
  signal.throwIfAborted();

  // Saved first, so they don't wait for MusicBrainz
  const known = played.flatMap((album) =>
    listensTo(album, checked.get(album.spotifyId)),
  );
  if (await saveListens(known)) onSaved();

  const unchecked = played.filter(({ spotifyId }) =>
    needsChecking(checked.get(spotifyId)),
  );
  for (const [index, album] of unchecked.entries()) {
    onLookUp({
      title: album.title,
      position: index + 1,
      total: unchecked.length,
    });
    const result = await checkAlbum(album, signal);
    if (await saveListens(listensTo(album, result))) onSaved();
  }
}

async function loadChecked(
  spotifyIds: string[],
): Promise<Map<string, CheckedAlbum>> {
  const { data } = await supabase
    .from("spotify_albums")
    .select(
      "spotifyId:spotify_id, albumId:album_id, trackCount:track_count, checkedAt:checked_at",
    )
    .in("spotify_id", spotifyIds)
    .overrideTypes<CheckedAlbum[], { merge: false }>()
    .throwOnError();
  return new Map(data.map((album) => [album.spotifyId, album]));
}

function needsChecking(checked: CheckedAlbum | undefined): boolean {
  if (!checked) return true;
  if (checked.albumId !== null) return false;
  return Date.now() - Date.parse(checked.checkedAt) > CHECK_AGAIN_MS;
}

/** Looks an album up in MusicBrainz and saves the answer. */
async function checkAlbum(
  { spotifyId, title, artist }: PlayedAlbum,
  signal: AbortSignal,
): Promise<CheckedAlbum> {
  const found = await findAlbum(title, artist, signal);
  signal.throwIfAborted();
  const checked: CheckedAlbum = {
    spotifyId,
    albumId: found && (await saveAlbum(found.album)),
    trackCount: found?.trackCount ?? null,
    checkedAt: new Date().toISOString(),
  };
  await supabase
    .from("spotify_albums")
    .upsert({
      spotify_id: checked.spotifyId,
      album_id: checked.albumId,
      track_count: checked.trackCount,
      checked_at: checked.checkedAt,
    })
    .throwOnError();
  return checked;
}

function listensTo(
  { plays }: PlayedAlbum,
  checked: CheckedAlbum | undefined,
): FoundListen[] {
  if (!checked) return [];
  const { albumId, trackCount } = checked;
  if (albumId === null || trackCount === null) return [];
  return findListens(plays, trackCount).map((listen) => ({
    ...listen,
    albumId,
  }));
}

/** Returns whether there was anything new to save. */
async function saveListens(found: FoundListen[]): Promise<boolean> {
  if (found.length === 0) return false;
  const earliest = Math.min(
    ...found.map(({ startedAt }) => startedAt.getTime()),
  );
  const { data } = await supabase
    .from("suggestions")
    .select("id, albumId:album_id, startedAt:started_at, endedAt:ended_at")
    .in("album_id", [...new Set(found.map(({ albumId }) => albumId))])
    .gte("ended_at", new Date(earliest).toISOString())
    .overrideTypes<
      { id: number; albumId: number; startedAt: string; endedAt: string }[],
      { merge: false }
    >()
    .throwOnError();
  const saved = data.map((row) => ({
    ...row,
    startedAt: new Date(row.startedAt),
    endedAt: new Date(row.endedAt),
  }));

  const { added, changed } = compareWithSaved(found, saved);
  for (const { id, startedAt, endedAt } of changed) {
    await supabase
      .from("suggestions")
      .update({
        started_at: startedAt.toISOString(),
        ended_at: endedAt.toISOString(),
      })
      .eq("id", id)
      .throwOnError();
  }
  if (added.length > 0) {
    await supabase
      .from("suggestions")
      .upsert(
        added.map(({ albumId, startedAt, endedAt }) => ({
          album_id: albumId,
          started_at: startedAt.toISOString(),
          ended_at: endedAt.toISOString(),
        })),
        // Another device may have just added the same one
        { onConflict: "album_id,started_at", ignoreDuplicates: true },
      )
      .throwOnError();
  }
  return added.length > 0 || changed.length > 0;
}
