import { useEffect, useState } from "react";

import type { Theme } from "@/lib/i18n/store";

/**
 * The light of the library follows the reader's clock: a rosy glow at dawn, plain daylight, golden amber in the late
 * afternoon, and a deep blue dusk and night. It is one colour laid over the painted room (multiplied with it), so
 * every hotspot stays exactly where it is.
 */
export type Phase = "night" | "dawn" | "day" | "golden" | "dusk";

type Stop = readonly [hour: number, r: number, g: number, b: number, alpha: number];

// [hour, r, g, b, alpha]: the colour is blended between neighbouring stops. The first and last are the same, so the day wraps around.
const STOPS: readonly Stop[] = [
  [0, 14, 22, 70, 0.5],
  [4.5, 20, 30, 80, 0.48],
  [6, 255, 150, 140, 0.38],
  [7.5, 255, 205, 160, 0.18],
  [9, 255, 240, 210, 0],
  [15.5, 255, 240, 210, 0],
  [17, 255, 185, 90, 0.22],
  [18.5, 255, 120, 50, 0.4],
  [20, 70, 50, 130, 0.48],
  [22, 14, 22, 70, 0.5],
  [24, 14, 22, 70, 0.5],
];

/** The night picture already is the night, so under the dark theme the glow is only a hint. */
const DARK_THEME_SHARE = 0.5;

export interface Daylight {
  phase: Phase;
  /** CSS colour (with alpha) to multiply over the room. */
  color: string;
}

export function phaseAt(hour: number): Phase {
  if (hour < 4.5 || hour >= 20) return "night";
  if (hour < 9) return "dawn";
  if (hour < 15.5) return "day";
  if (hour < 18.5) return "golden";
  return "dusk";
}

/** The light at `hour` (0 up to 24, with the minutes as a fraction). */
export function daylightAt(hour: number, theme: Theme): Daylight {
  const h = ((hour % 24) + 24) % 24;
  let upper = STOPS.findIndex(([at]) => at >= h);
  if (upper <= 0) upper = upper === 0 ? 1 : STOPS.length - 1;
  const [h0, r0, g0, b0, a0] = STOPS[upper - 1]!;
  const [h1, r1, g1, b1, a1] = STOPS[upper]!;
  const k = h1 === h0 ? 0 : (h - h0) / (h1 - h0);
  const mix = (from: number, to: number): number => from + (to - from) * k;
  const alpha = mix(a0, a1) * (theme === "dark" ? DARK_THEME_SHARE : 1);
  return {
    phase: phaseAt(h),
    color: `rgba(${Math.round(mix(r0, r1))}, ${Math.round(mix(g0, g1))}, ${Math.round(mix(b0, b1))}, ${alpha.toFixed(3)})`,
  };
}

const REFRESH_MS = 5 * 60 * 1000;

function hourNow(): number {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}

/** The light for the reader's local time, refreshed every few minutes (so the room darkens while they read). */
export function useDaylight(theme: Theme, enabled: boolean): Daylight | null {
  const [hour, setHour] = useState(hourNow);
  useEffect(() => {
    if (!enabled) return;
    setHour(hourNow());
    const timer = window.setInterval(() => setHour(hourNow()), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [enabled]);
  return enabled ? daylightAt(hour, theme) : null;
}
