import { LoadError } from "../components/LoadError.tsx";
import { useSuggestions } from "../data/useSuggestions.ts";
import { Log } from "./Log.tsx";

/** The form for logging a suggested listen. */
export function ScoreSuggestion({ id }: { id: number }) {
  const { suggestions, failed, retry } = useSuggestions();

  if (failed) {
    return (
      <>
        <h1>Log a listen</h1>
        <LoadError message="Couldn't load the suggestion." onRetry={retry} />
      </>
    );
  }
  if (!suggestions) return <p className="lede">Loading…</p>;

  const suggestion = suggestions.find((saved) => saved.id === id);
  if (!suggestion) {
    return (
      <>
        <h1>Log a listen</h1>
        <p className="lede">
          This isn&apos;t in <a href="#/suggested">Suggested</a> any more. It
          may have been scored or dismissed already.
        </p>
      </>
    );
  }
  return <Log album={suggestion.album} suggestion={suggestion} />;
}
