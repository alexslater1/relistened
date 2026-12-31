import { useState } from "react";
import { useTracks } from "../data/useTracks.ts";
import type { NewListen } from "../lib/albums.ts";
import { today } from "../lib/dates.ts";
import "../styles/form.css";
import { FavouriteTracks } from "./FavouriteTracks.tsx";
import { ScoreInput } from "./ScoreInput.tsx";

interface ListenFormProps {
  /** What the form opens with. The score is null if it should start empty. */
  initial: Omit<NewListen, "score"> & { score: number | null };
  /** The album's ID in MusicBrainz, or null if it was added by hand. */
  releaseGroupId: string | null;
  /** The album's saved track list, or null if it has to be fetched. */
  tracks: string[] | null;
  /**
   * Saves the listen, or returns a message saying why it couldn't. `fetched`
   * is the album's track list if it wasn't saved before.
   */
  onSave(listen: NewListen, fetched: string[] | null): Promise<string | null>;
  /** Adds a Cancel button. */
  onCancel?(): void;
}

export function ListenForm({
  initial,
  releaseGroupId,
  tracks,
  onSave,
  onCancel,
}: ListenFormProps) {
  const { fetched, ...trackList } = useTracks(releaseGroupId, tracks);
  const [score, setScore] = useState(initial.score?.toFixed(1) ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setProblem(null);
    setProblem(
      await onSave(
        {
          listenedOn: String(form.get("date")),
          score: Number(score),
          note: String(form.get("note")).trim() || null,
          favouriteTracks: form.getAll("favourite").map(String),
        },
        fetched?.length ? fetched : null,
      ),
    );
    setBusy(false);
  }

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault(); // keeps what was typed if saving fails
        submit(new FormData(e.currentTarget));
      }}
    >
      <ScoreInput score={score} onChange={setScore} />
      <label>
        Date
        <input
          type="date"
          name="date"
          defaultValue={initial.listenedOn}
          max={today()}
          required
        />
      </label>
      <label>
        Note (optional)
        <textarea name="note" rows={4} defaultValue={initial.note ?? ""} />
      </label>
      <FavouriteTracks {...trackList} initial={initial.favouriteTracks} />
      {problem && <p role="alert">{problem}</p>}
      <button type="submit" disabled={busy}>
        {busy ? "Saving…" : "Save"}
      </button>
      {onCancel && (
        <button
          className="cancel"
          type="button"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </button>
      )}
    </form>
  );
}
