import { describe, expect, it } from "vitest";

import { HOME_ROOMS } from "../config";
import { boxStyle, clipOf, ringPoints, swagPoints } from "./geometry";

describe("geometry", () => {
  it("clips a layer along a hotspot's outline, in percent of its own box", () => {
    const clip = clipOf(HOME_ROOMS.upstairs.tree!)!;
    expect(clip.startsWith("polygon(")).toBe(true);
    const numbers = [...clip.matchAll(/(-?[\d.]+)%/g)].map((m) => Number(m[1]));
    expect(numbers.length).toBe(HOME_ROOMS.upstairs.tree!.shape!.length * 2);
    for (const n of numbers) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(100);
    }
    expect(clipOf({ id: "x", left: 0, top: 0, width: 1, height: 1, rotate: 0, skewY: 0 })).toBeUndefined();
  });

  it("positions a box in percent", () => {
    expect(boxStyle({ left: 0.25, top: 0.5, width: 0.1, height: 0.2 })).toEqual({ left: "25%", top: "50%", width: "10%", height: "20%" });
  });

  it("spreads bulbs on a ring starting at the top, and along a string from one end to the other", () => {
    const ring = ringPoints(100, 100, 50, 4);
    expect(ring[0]!.x).toBeCloseTo(100);
    expect(ring[0]!.y).toBeCloseTo(50);
    expect(ring[1]!.x).toBeCloseTo(150);
    const swag = swagPoints([0, 0], [50, 100], [100, 0], 5);
    expect(swag[0]).toMatchObject({ x: 0, y: 0 });
    expect(swag[4]!.x).toBeCloseTo(100);
    expect(swag[2]!.y).toBeCloseTo(50); // it sags in the middle
    expect(swag.map((b) => b.tone)).toEqual([0, 1, 2, 3, 0]);
  });
});
