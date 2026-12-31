import "../styles/score-spread.css";

interface ScoreSpreadProps {
  /** How many albums have each score, from 0 up. At least one has some. */
  spread: number[];
}

/** A column for each whole score, with its number of albums on top. */
export function ScoreSpread({ spread }: ScoreSpreadProps) {
  const most = Math.max(...spread);
  return (
    <dl className="score-spread">
      {spread.map((count, score) => (
        <div key={score}>
          <dt>{score}</dt>
          <dd>
            {count.toLocaleString("en-GB")}
            <span
              className="spread-column"
              // Leaves a line above the tallest column for its number
              style={{ height: `calc((100% - 1lh) * ${count / most})` }}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}
