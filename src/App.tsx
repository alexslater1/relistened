import { TopBar } from "./components/TopBar.tsx";
import { useHash } from "./components/useHash.ts";
import { parseRoute } from "./lib/route.ts";
import { Search } from "./pages/Search.tsx";

export default function App() {
  const route = parseRoute(useHash());

  return (
    <>
      <TopBar />
      <main>
        {route.screen === "search" ? (
          <Search text={route.text} />
        ) : (
          <>
            <div className="page-head">
              <h1>Top albums</h1>
              <a className="find-album" href="#/search">
                Search albums
              </a>
            </div>
            <p className="lede">No albums have been logged yet.</p>
          </>
        )}
      </main>
    </>
  );
}
