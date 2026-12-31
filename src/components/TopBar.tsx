import "../styles/top-bar.css";
import { ThemeToggle } from "./ThemeToggle.tsx";

export function TopBar() {
  return (
    <header className="top-bar">
      <a className="brand" href="#">
        Relistened
      </a>
      <ThemeToggle />
    </header>
  );
}
