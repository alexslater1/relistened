import { loadSuggestions } from "./suggestions.ts";
import { useLoaded } from "./useLoaded.ts";

/** Suggestions still to be scored or dismissed, or null until they've loaded. */
export function useSuggestions() {
  const { loaded: suggestions, ...rest } = useLoaded(loadSuggestions);
  return { suggestions, ...rest };
}
