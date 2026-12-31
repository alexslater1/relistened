import { logOut } from "../data/account.ts";
import "../styles/top-bar.css";
import { ThemeToggle } from "./ThemeToggle.tsx";

/** `owner` is whether the owner is logged in, or null until that's known. */
export function TopBar({ owner }: { owner: boolean | null }) {
  return (
    <header className="top-bar">
      <a className="brand" href="#">
        Relistened
      </a>
      <nav className="pages">
        <a className="bar-link" href="#/diary">
          Diary
        </a>
        <a className="bar-link" href="#/stats">
          Stats
        </a>
        <a className="bar-link" href="#/suggested">
          Suggested
        </a>
        <a className="bar-link" href="#/later">
          Listen later
        </a>
      </nav>
      {owner === false && (
        <a className="bar-link" href="#/login">
          Log in
        </a>
      )}
      {owner && (
        <button className="bar-link" type="button" onClick={logOut}>
          Log out
        </button>
      )}
      <ThemeToggle />
    </header>
  );
}
