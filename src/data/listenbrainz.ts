const PLAYS_URL = "https://api.listenbrainz.org/1/user/alexslater1/listens";
const TIMEOUT_MS = 10_000;

/**
 * When the newest play started, or null if there are no plays. Throws if
 * ListenBrainz sends anything else, such as its "Verifying your browser" page.
 */
export async function loadLastPlay(): Promise<Date | null> {
  const response = await fetch(`${PLAYS_URL}?count=1`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`ListenBrainz answered with ${response.status}`);
  }
  const { payload }: { payload: { listens: { listened_at: number }[] } } =
    await response.json();
  if (payload.listens.length === 0) return null;
  return new Date(payload.listens[0].listened_at * 1000);
}
