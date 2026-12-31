import { logHash } from "../lib/route.ts";
import "../styles/form.css";

/** Names an album that search can't find, then opens the form to log it. */
export function AddByHand() {
  function submit(form: FormData) {
    window.location.hash = logHash({
      releaseGroupId: null,
      title: String(form.get("title")).trim(),
      artist: String(form.get("artist")).trim(),
      type: null,
    });
  }

  return (
    <>
      <h1>Add by hand</h1>
      <p className="lede">For an album that search can&apos;t find.</p>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(new FormData(e.currentTarget));
        }}
      >
        <label>
          Title
          <input
            name="title"
            autoComplete="off"
            pattern=".*\S.*"
            title="The album's title"
            autoFocus
            required
          />
        </label>
        <label>
          Artist
          <input
            name="artist"
            autoComplete="off"
            pattern=".*\S.*"
            title="The artist's name"
            required
          />
        </label>
        <button type="submit">Continue</button>
      </form>
    </>
  );
}
