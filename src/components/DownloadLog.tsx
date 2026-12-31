import { useState } from "react";
import { loadDownload } from "../data/download.ts";
import { today } from "../lib/dates.ts";
import "../styles/download-log.css";

/** Downloads a copy of everything, whatever the list is narrowed to. */
export function DownloadLog() {
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      saveFile(await loadDownload(), `relistened-${today()}.json`);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <div className="download-log">
      <button type="button" disabled={busy} onClick={download}>
        {busy ? "Downloading…" : "Download everything logged"}
      </button>
      {failed && (
        <p role="alert">
          Couldn't download everything. Check your connection and try again.
        </p>
      )}
    </div>
  );
}

function saveFile(contents: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([contents], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
