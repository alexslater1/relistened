import type { Album, PickedAlbum } from "../lib/albums.ts";
import { saveAlbum } from "./albums.ts";
import { supabase } from "./supabase.ts";

/** An album waiting to be heard. */
export interface SavedForLater {
  addedAt: string;
  album: Omit<Album, "listens" | "tracks">;
}

/** Albums saved to listen to later and not logged since, newest first. */
export async function loadListenLater(): Promise<SavedForLater[]> {
  const { data } = await supabase
    .from("listen_later")
    .select(
      "addedAt:added_at, album:albums(id, releaseGroupId:release_group_id, title, artist, type)",
    )
    .is("logged_at", null)
    .order("added_at", { ascending: false })
    .overrideTypes<SavedForLater[], { merge: false }>()
    .throwOnError();
  return data;
}

/** Saves an album for later, or returns a message saying why it couldn't. */
export async function saveForLater(
  picked: PickedAlbum,
): Promise<string | null> {
  try {
    await supabase
      .from("listen_later")
      // The album already has a row if it was saved before and then logged
      .upsert({
        album_id: await saveAlbum(picked),
        added_at: new Date().toISOString(),
        logged_at: null,
      })
      .throwOnError();
    return null;
  } catch (error) {
    console.error(error);
    return "Couldn't save this. Check your connection and try again.";
  }
}

/** Takes an album off the list, or returns a message saying why it couldn't. */
export async function removeFromLater(albumId: number): Promise<string | null> {
  const { error } = await supabase
    .from("listen_later")
    .delete()
    .eq("album_id", albumId);
  if (!error) return null;
  console.error(error);
  return "Couldn't remove this. Check your connection and try again.";
}
