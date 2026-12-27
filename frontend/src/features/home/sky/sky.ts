/**
 * The sky of a day, worked out from the date alone (no network): the phase of the moon and the constellation
 * of the season. The constellations are those a reader in the northern hemisphere (Japan) sees in the evening.
 */

const SYNODIC_MONTH = 29.530588853; // days between two new moons
const NEW_MOON_2000 = Date.UTC(2000, 0, 6, 18, 14); // a known new moon

export type MoonName =
  | "new"
  | "waxingCrescent"
  | "firstQuarter"
  | "waxingGibbous"
  | "full"
  | "waningGibbous"
  | "lastQuarter"
  | "waningCrescent";

const MOON_NAMES: readonly MoonName[] = [
  "new",
  "waxingCrescent",
  "firstQuarter",
  "waxingGibbous",
  "full",
  "waningGibbous",
  "lastQuarter",
  "waningCrescent",
];

export interface Moon {
  /** Where the moon is in its month: 0 = new, 0.5 = full, back to 1 = new. */
  fraction: number;
  /** How much of the disc is lit, 0..1. */
  illumination: number;
  name: MoonName;
}

export function moonOn(date: Date): Moon {
  const days = (date.getTime() - NEW_MOON_2000) / 86_400_000;
  const fraction = (((days % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH) / SYNODIC_MONTH;
  const illumination = (1 - Math.cos(2 * Math.PI * fraction)) / 2;
  return { fraction, illumination, name: MOON_NAMES[Math.round(fraction * 8) % 8]! };
}

export type MoonShape = { kind: "none" } | { kind: "full" } | { kind: "path"; d: string };

/**
 * The lit part of the moon as an SVG path on a disc of radius 40 centred at (50, 50): the lit half circle
 * (right side while it grows, left while it shrinks) closed by the terminator, half an ellipse.
 */
export function moonShape(fraction: number): MoonShape {
  const f = ((fraction % 1) + 1) % 1;
  const angle = 2 * Math.PI * f;
  const k = Math.cos(angle); // 1 new .. 0 quarter .. -1 full
  if (k > 0.985) return { kind: "none" };
  if (k < -0.985) return { kind: "full" };
  const rx = Math.round(40 * Math.abs(k) * 100) / 100;
  const waxing = f < 0.5;
  const crescent = k > 0;
  // seen from the bottom up the terminator bulges to the unlit side for a crescent, to the lit side for a gibbous moon
  const outerSweep = waxing ? 1 : 0;
  const innerSweep = waxing === crescent ? 0 : 1;
  return { kind: "path", d: `M50 10 A40 40 0 0 ${outerSweep} 50 90 A${rx} 40 0 0 ${innerSweep} 50 10 Z` };
}

export type ConstellationId = "orion" | "leo" | "scorpius" | "pegasus";

export interface Constellation {
  id: ConstellationId;
  /** Stars as [x, y] on a 100x100 board, with a size (1 small .. 3 bright). */
  stars: ReadonlyArray<readonly [number, number, number]>;
  /** Lines between stars, by index. */
  lines: ReadonlyArray<readonly [number, number]>;
}

export const CONSTELLATIONS: Readonly<Record<ConstellationId, Constellation>> = {
  orion: {
    id: "orion",
    stars: [[50, 8, 1], [30, 20, 3], [70, 20, 2], [42, 52, 2], [50, 50, 2], [58, 48, 2], [34, 84, 1], [72, 82, 3]],
    lines: [[0, 1], [0, 2], [1, 3], [2, 5], [3, 4], [4, 5], [3, 6], [5, 7]],
  },
  leo: {
    id: "leo",
    stars: [[20, 72, 3], [24, 56, 1], [30, 40, 2], [24, 26, 1], [32, 16, 1], [42, 14, 1], [62, 36, 2], [60, 56, 1], [86, 52, 2]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 8], [8, 7], [7, 6]],
  },
  scorpius: {
    id: "scorpius",
    stars: [[34, 8, 1], [28, 14, 1], [36, 22, 1], [44, 42, 3], [48, 54, 1], [54, 64, 1], [64, 74, 1], [78, 80, 1], [88, 68, 1], [92, 52, 2]],
    lines: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]],
  },
  pegasus: {
    id: "pegasus",
    stars: [[30, 50, 2], [30, 26, 2], [68, 26, 2], [68, 54, 2], [86, 12, 1], [18, 64, 1], [8, 80, 1]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [0, 5], [5, 6]],
  },
};

/** The constellation to look for on a date: Orion in winter, Leo in spring, Scorpius in summer, Pegasus in autumn. */
export function constellationOn(date: Date): Constellation {
  const month = date.getMonth(); // 0 = January
  if (month === 11 || month <= 1) return CONSTELLATIONS.orion;
  if (month <= 4) return CONSTELLATIONS.leo;
  if (month <= 7) return CONSTELLATIONS.scorpius;
  return CONSTELLATIONS.pegasus;
}
