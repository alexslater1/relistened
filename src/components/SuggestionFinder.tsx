import { useEffect, useState } from "react";
import { findSuggestions, type Lookup } from "../data/suggestions.ts";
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
  const [lookup, setLookup] = useState<Lookup | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    findSuggestions(plays, controller.signal, onSaved, setLookup).then(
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
      {lookup
        ? `Looking up ${lookup.title} (${lookup.position} of ${lookup.total}). New albums can take 10 seconds or more each, but only the first time.`
        : "Looking for albums in recent plays…"}
    </p>
  );
}
