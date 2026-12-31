import { readEvery, type Row } from "../lib/download.ts";
import { supabase } from "./supabase.ts";

/** Everything logged or saved, as JSON. Throws if any of it can't be read. */
export async function loadDownload(): Promise<string> {
  const [albums, listens, listenLater, suggestions] = await Promise.all([
    readTable("albums", "id"),
    readTable("listens", "id"),
    readTable("listen_later", "album_id"),
    readTable("suggestions", "id"),
  ]);
  return JSON.stringify(
    { albums, listens, listen_later: listenLater, suggestions },
    null,
    2,
  );
}

function readTable(table: string, key: string): Promise<Row[]> {
  return readEvery(key, async (last) => {
    const { data } = await supabase
      .from(table)
      .select("*")
      .gt(key, last)
      .order(key)
      .throwOnError();
    return data;
  });
}
