import type { TrendPoint } from "./types";

/** The geometry of the chart, in the units of its SVG viewBox. */
export interface Frame {
  width: number;
  height: number;
  /** Space left around the plot for the labels. */
  pad: { top: number; right: number; bottom: number; left: number };
}

export const FRAME: Frame = { width: 640, height: 220, pad: { top: 14, right: 12, bottom: 26, left: 30 } };

/** A "nice" top for the vertical axis: 4 becomes 4, 7 becomes 8, 23 becomes 25 (never below 4, so a flat line does not fill the chart). */
export function niceMax(value: number): number {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  for (const factor of [1, 2, 2.5, 5, 10]) if (value <= factor * step) return factor * step;
  return 10 * step;
}

export function xAt(index: number, count: number, frame: Frame = FRAME): number {
  const inner = frame.width - frame.pad.left - frame.pad.right;
  return frame.pad.left + (count <= 1 ? inner / 2 : (index / (count - 1)) * inner);
}

export function yAt(value: number, max: number, frame: Frame = FRAME): number {
  const inner = frame.height - frame.pad.top - frame.pad.bottom;
  return frame.pad.top + inner - (Math.min(value, max) / max) * inner;
}

/** A smooth line through the points (Catmull-Rom turned into Béziers), as the `d` of an SVG path. */
export function linePath(points: readonly { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M${points[0]!.x},${points[0]!.y}`;
  let d = `M${points[0]!.x.toFixed(1)},${points[0]!.y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

/** The same line closed down to the bottom of the plot, to fill under it. */
export function areaPath(points: readonly { x: number; y: number }[], frame: Frame = FRAME): string {
  if (points.length < 2) return "";
  const bottom = frame.height - frame.pad.bottom;
  return `${linePath(points)} L${points[points.length - 1]!.x.toFixed(1)},${bottom} L${points[0]!.x.toFixed(1)},${bottom} Z`;
}

export function pointsOf(series: readonly TrendPoint[], key: "loans" | "returns", max: number, frame: Frame = FRAME) {
  return series.map((point, index) => ({ x: xAt(index, series.length, frame), y: yAt(point[key], max, frame) }));
}

/** Which day the pointer is over: `x` is where it is in the SVG's own units. */
export function nearestIndex(x: number, count: number, frame: Frame = FRAME): number {
  if (count <= 1) return 0;
  const inner = frame.width - frame.pad.left - frame.pad.right;
  const index = Math.round(((x - frame.pad.left) / inner) * (count - 1));
  return Math.min(count - 1, Math.max(0, index));
}

/** How much `current` is above (+) or below (-) `previous`, in percent; null when there was nothing before to compare with. */
export function changePercent(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** "Dec 1" (or "1 de dez.", "12月1日"): the label under the axis and in the tooltip, in the reader's language. */
export function dayLabel(iso: string, locale = "en"): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year!, month! - 1, day!)));
}
