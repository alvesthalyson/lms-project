import type { CSSProperties } from "react";

import type { Box, Hotspot } from "../config";

/** Position a box of the picture (fractions) inside the room, which has the picture's own shape. */
export function boxStyle(box: Box): CSSProperties {
  return { left: `${box.left * 100}%`, top: `${box.top * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` };
}

/** `clip-path` that cuts a layer laid over a hotspot's box along the hotspot's outline; undefined for a plain rectangle. */
export function clipOf(spot: Hotspot): string | undefined {
  if (!spot.shape || spot.shape.length < 3) return undefined;
  const pct = (v: number): string => `${Math.round(v * 1000) / 10}%`;
  const points = spot.shape.map(([x, y]) => `${pct((x - spot.left) / spot.width)} ${pct((y - spot.top) / spot.height)}`);
  return `polygon(${points.join(", ")})`;
}

export interface Bulb {
  x: number;
  y: number;
  /** 0..3, which colour of the string. */
  tone: number;
}

/** `count` points on a circle (centre cx, cy; radius r), starting at the top. */
export function ringPoints(cx: number, cy: number, r: number, count: number): Bulb[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, tone: i % 4 };
  });
}

/** `count` points along a quadratic curve that starts at `from`, is pulled towards `bend` and ends at `to`. */
export function swagPoints(from: readonly [number, number], bend: readonly [number, number], to: readonly [number, number], count: number): Bulb[] {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0 : i / (count - 1);
    const u = 1 - t;
    return {
      x: u * u * from[0] + 2 * u * t * bend[0] + t * t * to[0],
      y: u * u * from[1] + 2 * u * t * bend[1] + t * t * to[1],
      tone: i % 4,
    };
  });
}
