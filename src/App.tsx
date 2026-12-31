import { useEffect } from "react";
import { TopBar } from "./components/TopBar.tsx";
import { useHash } from "./components/useHash.ts";
import { useOwner } from "./data/useOwner.ts";
import { parseRoute } from "./lib/route.ts";
import { AddByHand } from "./pages/AddByHand.tsx";
import { Log } from "./pages/Log.tsx";
import { Login } from "./pages/Login.tsx";
import { Search } from "./pages/Search.tsx";

export default function App() {
  const hash = useHash();
  const route = parseRoute(hash);
  const owner = useOwner();

  useEffect(() => {
    // Replaced, so the back button doesn't return to the login screen
    if (owner && route.screen === "login") window.location.replace("#");
  }, [owner, route.screen]);

  function screen() {
    if (route.screen === "login" && !owner) {
      return <Login reason="Only the owner of this log can change it." />;
    }
    if (route.screen !== "albums" && route.screen !== "login") {
      if (owner === null) return <p className="lede">Loading…</p>;
      // The address keeps the screen, so it opens after logging in
      if (!owner) return <Login reason="Then you can log an album." />;
    }
    if (route.screen === "search") return <Search text={route.text} />;
    if (route.screen === "add") return <AddByHand />;
    if (route.screen === "log") return <Log key={hash} album={route.album} />;
    return (
      <>
        <div className="page-head">
          <h1>Top albums</h1>
          {owner && (
            <a className="find-album" href="#/search">
              Log an album
            </a>
          )}
        </div>
        <p className="lede">Logged albums will be listed here.</p>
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
