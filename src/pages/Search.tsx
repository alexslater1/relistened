import { useEffect, useRef, useState } from "react";
import { SearchResults } from "../components/SearchResults.tsx";
import { searchHash } from "../lib/route.ts";
import "../styles/search.css";

/** `text` is what's been searched for, or empty before the first search. */
export function Search({ text }: { text: string }) {
  const [attempt, setAttempt] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  // Going back or forward changes the search without typing
  useEffect(() => {
    if (input.current) input.current.value = text;
  }, [text]);

  function submit() {
    const next = input.current?.value.trim();
    if (!next) return;
    input.current?.blur(); // closes a phone's keyboard, which covers the results
    if (next === text) setAttempt(attempt + 1);
    else window.location.hash = searchHash(next);
  }

  return (
    <>
      <h1>Search albums</h1>
      <form
        className="search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          ref={input}
          type="search"
          aria-label="Album or artist"
          placeholder="Album or artist"
          autoComplete="off"
          spellCheck={false}
          autoFocus={!text}
          defaultValue={text}
        />
        <button type="submit">Search</button>
      </form>
      <p className="by-hand">
        Can&apos;t find it? <a href="#/add">Add it by hand</a>
      </p>
      {text && (
        <SearchResults
          key={`${attempt} ${text}`}
          text={text}
          onRetry={() => setAttempt(attempt + 1)}
        />
      )}
    </>
  );
}
