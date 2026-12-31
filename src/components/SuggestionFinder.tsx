import { useEffect, useState } from "react";
import { findSuggestions } from "../data/suggestions.ts";
import type { Play } from "../lib/plays.ts";
import { LoadError } from "./LoadError.tsx";

interface SuggestionFinderProps {
  plays: Play[];
  onSaved(): void;
  onRetry(): void;
}

/** Looks for new suggestions once, when it's first shown. */
export function SuggestionFinder({
  plays,
  onSaved,
  onRetry,
}: SuggestionFinderProps) {
  const [status, setStatus] = useState<"looking" | "done" | "failed">(
    "looking",
  );

  useEffect(() => {
    const controller = new AbortController();
    findSuggestions(plays, controller.signal, onSaved).then(
      () => setStatus("done"),
      (error) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setStatus("failed");
      },
    );
    return () => controller.abort();
  }, [plays, onSaved]);

  if (status === "done") return null;
  if (status === "failed") {
    return (
      <LoadError
        message="Couldn't look up every album played."
        onRetry={onRetry}
      />
    );
  }
  return (
    <p className="lede" role="status">
      Looking for albums in recent plays…
    </p>
  );
}
