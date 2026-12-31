import "../styles/score-input.css";

interface ScoreInputProps {
  /** As typed, so it can be empty. */
  score: string;
  onChange(score: string): void;
}

/** A slider and a number box for the same score. */
export function ScoreInput({ score, onChange }: ScoreInputProps) {
  const limits = { min: 0, max: 10, step: 0.1 };
  return (
    <fieldset className="score-input">
      <legend>Score out of 10</legend>
      <input
        type="range"
        aria-label="Score slider"
        {...limits}
        value={score || 5}
        onChange={(e) => onChange(Number(e.target.value).toFixed(1))}
      />
      <input
        type="number"
        aria-label="Score"
        inputMode="decimal"
        {...limits}
        value={score}
        onChange={(e) => onChange(e.target.value)}
        required
      />
    </fieldset>
  );
}
