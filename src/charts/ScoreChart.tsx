import type { Listen } from "../lib/albums.ts";
import { longDate } from "../lib/dates.ts";
import "../styles/score-chart.css";
import { nearest, placeListens, scoreY } from "./layout.ts";
import { useWidth } from "./useWidth.ts";

interface ScoreChartProps {
  /** Oldest first, with at least one. */
  listens: Listen[];
  /** The index of the listen being shown. */
  selected: number;
  onSelect(index: number): void;
}

const HEIGHT = 220;
const TICKS = [0, 2, 4, 6, 8, 10];

/** Every score for an album over time. Tapping picks the closest one. */
export function ScoreChart({ listens, selected, onSelect }: ScoreChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const plot = { left: 32, right: width - 10, top: 10, bottom: HEIGHT - 30 };
  const points = placeListens(listens, plot);
  const first = longDate(listens[0].listenedOn);
  const last = longDate(listens[listens.length - 1].listenedOn);

  return (
    <div ref={ref} className="score-chart" style={{ minHeight: HEIGHT }}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={
            first === last
              ? `Scores on ${first}`
              : `Scores from ${first} to ${last}`
          }
          onClick={(e) => {
            const { left, top } = e.currentTarget.getBoundingClientRect();
            onSelect(
              nearest(points, { x: e.clientX - left, y: e.clientY - top }),
            );
          }}
        >
          {TICKS.map((score) => (
            <g key={score}>
              <line
                className="grid-line"
                x1={plot.left}
                x2={width}
                y1={scoreY(score, plot)}
                y2={scoreY(score, plot)}
              />
              <text x={20} y={scoreY(score, plot) + 4} textAnchor="end">
                {score}
              </text>
            </g>
          ))}
          {first === last ? (
            <text x={points[0].x} y={HEIGHT - 8} textAnchor="middle">
              {first}
            </text>
          ) : (
            <>
              <text x={plot.left} y={HEIGHT - 8}>
                {first}
              </text>
              <text x={width} y={HEIGHT - 8} textAnchor="end">
                {last}
              </text>
            </>
          )}
          <polyline
            className="score-line"
            points={points.map(({ x, y }) => `${x},${y}`).join(" ")}
          />
          {points.map(({ x, y }, i) => (
            <circle key={listens[i].id} className="dot" cx={x} cy={y} r={5} />
          ))}
          <circle
            className="selected-ring"
            cx={points[selected].x}
            cy={points[selected].y}
            r={9}
          />
        </svg>
      )}
    </div>
  );
}
