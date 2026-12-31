import { useState } from "react";
import { logIn } from "../data/account.ts";
import "../styles/login.css";

/** `reason` says what logging in is for. */
export function Login({ reason }: { reason: string }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setProblem(null);
    setProblem(
      await logIn(String(form.get("email")), String(form.get("password"))),
    );
    setBusy(false);
  }

  return (
    <>
      <h1>Log in</h1>
      <p className="lede">{reason}</p>
      <form
        className="login"
        onSubmit={(e) => {
          e.preventDefault(); // keeps what was typed if it's wrong
          submit(new FormData(e.currentTarget));
        }}
      >
        <label>
          Email
          <input type="email" name="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        {problem && <p role="alert">{problem}</p>}
        <button type="submit" disabled={busy}>
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>
    </>
  );
}
