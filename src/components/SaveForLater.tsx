import { useState } from "react";
import { saveForLater } from "../data/listenLater.ts";
import type { PickedAlbum } from "../lib/albums.ts";
import "../styles/row-actions.css";

interface SaveForLaterProps {
  album: PickedAlbum;
  /** Whether it was already on the list. */
  saved: boolean;
}

/** The button that puts a search result in Listen later. */
export function SaveForLater({ album, saved }: SaveForLaterProps) {
  const [justSaved, setJustSaved] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setProblem(null);
    const problem = await saveForLater(album);
    if (problem) setProblem(problem);
    else setJustSaved(true);
    setBusy(false);
  }

  return (
    <div className="row-actions">
      {saved || justSaved ? (
        <p role="status">
          Saved in <a href="#/later">Listen later</a>
        </p>
      ) : (
        <button
          type="button"
          disabled={busy}
          aria-label={`Listen later: ${album.title}`}
          onClick={save}
        >
          {busy ? "Saving…" : "Listen later"}
        </button>
      )}
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
