import { useEffect } from "react";
import { TopBar } from "./components/TopBar.tsx";
import { useHash } from "./components/useHash.ts";
import { useOwner } from "./data/useOwner.ts";
import { parseRoute } from "./lib/route.ts";
import { AddByHand } from "./pages/AddByHand.tsx";
import { AlbumPage } from "./pages/AlbumPage.tsx";
import { Diary } from "./pages/Diary.tsx";
import { ListenLater } from "./pages/ListenLater.tsx";
import { Log } from "./pages/Log.tsx";
import { Login } from "./pages/Login.tsx";
import { ScoreSuggestion } from "./pages/ScoreSuggestion.tsx";
import { Search } from "./pages/Search.tsx";
import { Stats } from "./pages/Stats.tsx";
import { Suggested } from "./pages/Suggested.tsx";
import { TopAlbums } from "./pages/TopAlbums.tsx";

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
    if (route.screen === "album") {
      return (
        <AlbumPage
          key={hash}
          id={route.id}
          listenId={route.listenId}
          owner={owner}
        />
      );
    }
    if (route.screen === "diary") return <Diary />;
    if (route.screen === "stats") return <Stats period={route.period} />;
    if (route.screen === "later") return <ListenLater owner={owner} />;
    if (route.screen === "suggested") return <Suggested owner={owner} />;
    if (route.screen !== "albums" && route.screen !== "login") {
      if (owner === null) return <p className="lede">Loading…</p>;
      // The address keeps the screen, so it opens after logging in
      if (!owner) return <Login reason="Then you can log an album." />;
    }
    if (route.screen === "search") return <Search text={route.text} />;
    if (route.screen === "add") return <AddByHand />;
    if (route.screen === "log") return <Log key={hash} album={route.album} />;
    if (route.screen === "suggestion") {
      return <ScoreSuggestion key={route.id} id={route.id} />;
    }
    // Already logged in, so the effect above is about to leave this screen
    if (route.screen === "login") return null;
    return <TopAlbums filters={route.filters} owner={owner} />;
  }

  return (
    <>
      <TopBar owner={owner} />
      <main>{screen()}</main>
    </>
  );
}
