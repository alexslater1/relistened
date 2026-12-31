import {
  findSaved,
  type Album,
  type NewListen,
  type PickedAlbum,
} from "../lib/albums.ts";
import { supabase } from "./supabase.ts";

// The most rows Supabase returns at once
const PAGE_SIZE = 1000;

/** Every saved album and its listens. */
export async function loadAlbums(): Promise<Album[]> {
  const albums: Album[] = [];
  for (;;) {
    const { data } = await supabase
      .from("albums")
      .select(
        "id, releaseGroupId:release_group_id, title, artist, type, tracks, listens(id, listenedOn:listened_on, score, note, favouriteTracks:favourite_tracks)",
      )
      .order("id")
      .order("listened_on", { referencedTable: "listens" })
      .order("created_at", { referencedTable: "listens" })
      .range(albums.length, albums.length + PAGE_SIZE - 1)
      .overrideTypes<Album[], { merge: false }>()
      .throwOnError();
    albums.push(...data);
    if (data.length < PAGE_SIZE) return albums;
  }
}

/**
 * Saves a listen and returns its ID, or a message saying why it couldn't. Any
 * `tracks` are saved with the album.
 */
export async function logListen(
  picked: PickedAlbum,
  listen: NewListen,
  tracks: string[] | null,
): Promise<{ id: number } | { problem: string }> {
  try {
    const albumId = await saveAlbum(picked);
    const { data } = await supabase
      .from("listens")
      .insert({
        album_id: albumId,
        listened_on: listen.listenedOn,
        score: listen.score,
        note: listen.note,
        favourite_tracks: listen.favouriteTracks,
      })
      .select("id")
      .single<{ id: number }>()
      .throwOnError();
    if (tracks) await saveTracks(albumId, tracks);
    return data;
  } catch (error) {
    console.error(error);
    return {
      problem: "Couldn't save the listen. Check your connection and try again.",
    };
  }
}

/** Saves changes to a listen, or returns a message saying why it couldn't. */
export async function updateListen(
  id: number,
  listen: NewListen,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("listens")
    .update({
      listened_on: listen.listenedOn,
      score: listen.score,
      note: listen.note,
      favourite_tracks: listen.favouriteTracks,
    })
    .eq("id", id)
    .select("id");
  if (error) {
    console.error(error);
    return "Couldn't save the listen. Check your connection and try again.";
  }
  // It may have been deleted on another device, which isn't an error
  if (data.length === 0) return "This listen has been deleted.";
  return null;
}

/** Deletes a listen, or returns a message saying why it couldn't. */
export async function deleteListen(id: number): Promise<string | null> {
  const { error } = await supabase.from("listens").delete().eq("id", id);
  if (!error) return null;
  console.error(error);
  return "Couldn't delete the listen. Check your connection and try again.";
}

/** Saves an album's track list. If that fails, the next form fetches it again. */
export async function saveTracks(
  albumId: number,
  tracks: string[],
): Promise<void> {
  const { error } = await supabase
    .from("albums")
    .update({ tracks })
    .eq("id", albumId);
  if (error) console.error(error);
}

/** Saves an album if it's new, and returns the saved one's ID. */
export async function saveAlbum(picked: PickedAlbum): Promise<number> {
  // Loaded again, as a failed try or another device may have added the album
  const saved = findSaved(await loadAlbums(), picked);
  if (!saved) return addAlbum(picked);
  if (!saved.releaseGroupId && picked.releaseGroupId) {
    await linkAlbum(saved.id, picked);
  }
  return saved.id;
}

async function addAlbum(album: PickedAlbum): Promise<number> {
  const { data } = await supabase
    .from("albums")
    .insert({
      release_group_id: album.releaseGroupId,
      title: album.title,
      artist: album.artist,
      type: album.type,
    })
    .select("id")
    .single<{ id: number }>()
    .throwOnError();
  return data.id;
}

/** Gives an album added by hand its MusicBrainz ID, and so its cover. */
async function linkAlbum(id: number, found: PickedAlbum): Promise<void> {
  await supabase
    .from("albums")
    .update({ release_group_id: found.releaseGroupId, type: found.type })
    .eq("id", id)
    .throwOnError();
}
