import { useState } from "react";
import "../styles/cover.css";

/** An album's front cover, or a blank square if it doesn't have one. */
export function Cover({ releaseGroupId }: { releaseGroupId: string | null }) {
  const [missing, setMissing] = useState(false);
  if (!releaseGroupId || missing) return <span className="cover" />;
  return (
    <img
      className="cover"
      src={`https://coverartarchive.org/release-group/${releaseGroupId}/front-250`}
      alt=""
      loading="lazy"
      onError={() => setMissing(true)}
    />
  );
}
