import { useState } from "react";
import { removeFromLater, type SavedForLater } from "../data/listenLater.ts";
import { logHash } from "../lib/route.ts";
import "../styles/row-actions.css";

interface ListenLaterActionsProps {
  album: SavedForLater["album"];
  /** Loads the list again, without this album. */
  onRemoved(): Promise<void>;
}

/** The owner's choices for a saved album: log it or remove it. */
export function ListenLaterActions({
  album,
  onRemoved,
}: ListenLaterActionsProps) {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    setProblem(null);
    const problem = await removeFromLater(album.id);
    if (problem) setProblem(problem);
    else await onRemoved();
    setBusy(false);
  }

  return (
    <div className="row-actions">
      <a
        className="link-button"
        href={logHash(album)}
        aria-label={`Log ${album.title}`}
      >
        Log
      </a>
      <button
        type="button"
        disabled={busy}
        aria-label={`Remove ${album.title}`}
        onClick={remove}
      >
        {busy ? "Removing…" : "Remove"}
      </button>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
