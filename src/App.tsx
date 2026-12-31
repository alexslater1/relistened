import { useEffect } from "react";
import { TopBar } from "./components/TopBar.tsx";
import { useHash } from "./components/useHash.ts";
import { useOwner } from "./data/useOwner.ts";
import { parseRoute } from "./lib/route.ts";
import { Login } from "./pages/Login.tsx";
import { Search } from "./pages/Search.tsx";

export default function App() {
  const route = parseRoute(useHash());
  const owner = useOwner();

  useEffect(() => {
    // Replaced, so the back button doesn't return to the login screen
    if (owner && route.screen === "login") window.location.replace("#");
  }, [owner, route.screen]);

  function screen() {
    if (route.screen === "search") {
      if (owner === null) return <p className="lede">Loading…</p>;
      // The address keeps the search, so it runs after logging in
      if (!owner) return <Login reason="Then you can search for an album." />;
      return <Search text={route.text} />;
    }
    if (route.screen === "login" && !owner) {
      return <Login reason="Only the owner of this log can change it." />;
    }
    return (
      <>
        <div className="page-head">
          <h1>Top albums</h1>
          {owner && (
            <a className="find-album" href="#/search">
              Search albums
            </a>
          )}
        </div>
        <p className="lede">No albums have been logged yet.</p>
      </>
    );
  }

  return (
    <>
      <TopBar owner={owner} />
      <main>{screen()}</main>
    </>
  );
}
