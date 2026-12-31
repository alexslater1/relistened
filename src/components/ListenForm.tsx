import { useState } from "react";
import type { NewListen } from "../lib/albums.ts";
import { today } from "../lib/dates.ts";
import "../styles/form.css";
import { ScoreInput } from "./ScoreInput.tsx";

interface ListenFormProps {
  /** What the form opens with. The score is null if it should start empty. */
  initial: Omit<NewListen, "score"> & { score: number | null };
  /** Saves the listen, or returns a message saying why it couldn't. */
  onSave(listen: NewListen): Promise<string | null>;
  /** Adds a Cancel button. */
  onCancel?(): void;
}

export function ListenForm({ initial, onSave, onCancel }: ListenFormProps) {
  const [score, setScore] = useState(initial.score?.toFixed(1) ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setProblem(null);
    setProblem(
      await onSave({
        listenedOn: String(form.get("date")),
        score: Number(score),
        note: String(form.get("note")).trim() || null,
      }),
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
