import { loadListenLater } from "./listenLater.ts";
import { useLoaded } from "./useLoaded.ts";

/** Albums saved to listen to later, or null until they've loaded. */
export function useListenLater() {
  const { loaded: saved, ...rest } = useLoaded(loadListenLater);
  return { saved, ...rest };
}
