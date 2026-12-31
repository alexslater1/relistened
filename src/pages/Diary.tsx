import { useLayoutEffect } from "react";
import { LoadError } from "../components/LoadError.tsx";
import { useAlbums } from "../data/useAlbums.ts";
import { monthAndYear, shortDate } from "../lib/dates.ts";
import { groupByMonth } from "../lib/diary.ts";
import { listenHash } from "../lib/route.ts";
import "../styles/diary.css";

/** Every listen, newest first, under month headings. */
export function Diary() {
  const { albums, failed, retry } = useAlbums();

  useLayoutEffect(() => {
    // The browser tries this before the list has loaded, when it's too short
    if (albums && window.history.state?.diaryScroll) {
      window.scrollTo(0, window.history.state.diaryScroll);
    }
  }, [albums]);

  /** Kept with this visit to the diary, so only Back returns to it. */
  function rememberScroll() {
    window.history.replaceState({ diaryScroll: window.scrollY }, "");
  }

  function list() {
    if (failed) {
      return <LoadError message="Couldn't load the diary." onRetry={retry} />;
    }
    if (!albums) return <p className="lede">Loading…</p>;
    const months = groupByMonth(albums);
    if (months.length === 0) {
      return <p className="lede">No listens have been logged yet.</p>;
    }
    return months.map(({ month, entries }) => (
      <section key={month} className="diary-month">
        <h2>{monthAndYear(month)}</h2>
        <ol>
          {entries.map(({ album, listen }) => (
            <li key={listen.id}>
              <a
                href={listenHash(album.id, listen.id)}
                onClick={rememberScroll}
              >
                <span className="date">{shortDate(listen.listenedOn)}</span>
                <span className="details">
                  <strong>{album.title}</strong>
                  <span>{album.artist}</span>
                </span>
                <span className="score">{listen.score.toFixed(1)}</span>
              </a>
            </li>
          ))}
        </ol>
      </section>
    ));
  }

  return (
    <>
      <h1>Diary</h1>
      {list()}
    </>
  );
}
