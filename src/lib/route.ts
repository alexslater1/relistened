export type Route =
  | { screen: "albums" }
  | { screen: "login" }
  | { screen: "search"; text: string };

/** The screen for an address's hash. Anything unknown is the album list. */
export function parseRoute(hash: string): Route {
  const [path, query] = hash.split("?", 2);
  if (path === "#/search") {
    const text = new URLSearchParams(query).get("for") ?? "";
    return { screen: "search", text: text.trim() };
  }
  if (path === "#/login") return { screen: "login" };
  return { screen: "albums" };
}

/** The hash that searches for albums matching `text`. */
export function searchHash(text: string): string {
  return `#/search?${new URLSearchParams({ for: text })}`;
}
