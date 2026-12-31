import { TopBar } from "./components/TopBar.tsx";

export default function App() {
  return (
    <>
      <TopBar />
      <main>
        <h1>Top albums</h1>
        <p className="lede">No albums have been logged yet.</p>
      </main>
    </>
  );
}
