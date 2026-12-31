// Geometry for the score chart, kept apart from the component so it can be
// tested on its own

import type { Listen } from "../lib/albums.ts";

export interface Point {
  x: number;
  y: number;
}

/** The edges of the area that points are drawn in. */
export interface Plot {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** How far down a score out of 10 goes. */
export function scoreY(score: number, { top, bottom }: Plot): number {
  return bottom - (score / 10) * (bottom - top);
}

/**
 * Where each listen goes, oldest first. Gaps between them match the time
 * between them, and listens that are all on one day go in the middle.
 */
export function placeListens(listens: Listen[], plot: Plot): Point[] {
  const times = listens.map((listen) => Date.parse(listen.listenedOn));
  const first = times[0];
  const span = times[times.length - 1] - first;
  return listens.map((listen, i) => ({
    x:
      plot.left +
      (plot.right - plot.left) * (span ? (times[i] - first) / span : 0.5),
    y: scoreY(listen.score, plot),
  }));
}

/** The index of the point closest to `to`. */
export function nearest(points: Point[], to: Point): number {
  const distances = points.map(({ x, y }) => Math.hypot(x - to.x, y - to.y));
  return distances.indexOf(Math.min(...distances));
}
