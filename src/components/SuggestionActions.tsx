import { useState } from "react";
import { dismissSuggestion, type Suggestion } from "../data/suggestions.ts";
import { suggestionHash } from "../lib/route.ts";
import "../styles/row-actions.css";

interface SuggestionActionsProps {
  suggestion: Suggestion;
  /** Loads the suggestions again, without this one. */
  onDismissed(): Promise<void>;
}

/** The owner's choices for a suggestion: score it or dismiss it. */
export function SuggestionActions({
  suggestion: { id, album },
  onDismissed,
}: SuggestionActionsProps) {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function dismiss() {
    setBusy(true);
    setProblem(null);
    const problem = await dismissSuggestion(id);
    if (problem) setProblem(problem);
    else await onDismissed();
    setBusy(false);
  }

  return (
    <div className="row-actions">
      <a
        className="link-button"
        href={suggestionHash(id)}
        aria-label={`Score ${album.title}`}
      >
        Score
      </a>
      <button
        type="button"
        disabled={busy}
        aria-label={`Dismiss ${album.title}`}
        onClick={dismiss}
      >
        {busy ? "Dismissing…" : "Dismiss"}
      </button>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
