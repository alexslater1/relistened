import { useState } from "react";
import { deleteListen } from "../data/albums.ts";
import type { Listen } from "../lib/albums.ts";
import { longDate } from "../lib/dates.ts";
import "../styles/listen-actions.css";

interface ListenActionsProps {
  listen: Listen;
  onEdit(): void;
  onDeleted(): Promise<void>;
}

/** The owner's buttons for editing and deleting a listen. */
export function ListenActions({
  listen,
  onEdit,
  onDeleted,
}: ListenActionsProps) {
  const [problem, setProblem] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    const name = `the ${listen.score.toFixed(1)} from ${longDate(listen.listenedOn)}`;
    if (!window.confirm(`Delete ${name}? This can't be undone.`)) return;
    setDeleting(true);
    setProblem(null);
    const problem = await deleteListen(listen.id);
    if (problem) setProblem(problem);
    else await onDeleted();
    setDeleting(false);
  }

  return (
    <div className="listen-actions">
      <button type="button" disabled={deleting} onClick={onEdit}>
        Edit
      </button>
      <button type="button" disabled={deleting} onClick={confirmDelete}>
        {deleting ? "Deleting…" : "Delete"}
      </button>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
