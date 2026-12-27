import { describe, expect, it } from "vitest";

import { CONSTELLATIONS, constellationOn, moonOn, moonShape } from "./sky";

describe("moonOn", () => {
  it("is new on a known new moon and full about two weeks later", () => {
    const fresh = moonOn(new Date(Date.UTC(2000, 0, 6, 18, 14)));
    expect(fresh.name).toBe("new");
    expect(fresh.illumination).toBeLessThan(0.01);
    const full = moonOn(new Date(Date.UTC(2000, 0, 21, 4, 40))); // the full moon of January 2000
    expect(full.name).toBe("full");
    expect(full.illumination).toBeGreaterThan(0.98);
  });

  it("goes through every phase in a month, growing then shrinking", () => {
    const start = Date.UTC(2026, 11, 1);
    const names = new Set<string>();
    for (let day = 0; day < 30; day += 1) names.add(moonOn(new Date(start + day * 86_400_000)).name);
    expect(names.size).toBe(8);
  });

  it("keeps the fraction inside 0..1 for dates before the reference too", () => {
    const before = moonOn(new Date(Date.UTC(1990, 5, 1)));
    expect(before.fraction).toBeGreaterThanOrEqual(0);
    expect(before.fraction).toBeLessThan(1);
  });
});

describe("moonShape", () => {
  it("draws nothing for a new moon and a whole disc for a full one", () => {
    expect(moonShape(0).kind).toBe("none");
    expect(moonShape(0.5).kind).toBe("full");
  });

  it("lights the right half while it grows and the left half while it shrinks", () => {
    const growing = moonShape(0.25);
    const shrinking = moonShape(0.75);
    expect(growing.kind === "path" && growing.d.startsWith("M50 10 A40 40 0 0 1 50 90")).toBe(true);
    expect(shrinking.kind === "path" && shrinking.d.startsWith("M50 10 A40 40 0 0 0 50 90")).toBe(true);
  });

  it("narrows the ellipse towards the quarter", () => {
    const radius = (f: number): number => {
      const shape = moonShape(f);
      return shape.kind === "path" ? Number(/A([\d.]+) 40 0 0 [01] 50 10/.exec(shape.d)![1]) : NaN;
    };
    expect(radius(0.25)).toBe(0);
    expect(radius(0.1)).toBeGreaterThan(radius(0.2));
    expect(radius(0.4)).toBeGreaterThan(radius(0.3));
  });
});

describe("constellationOn", () => {
  it("follows the season of the northern hemisphere", () => {
    expect(constellationOn(new Date(2026, 11, 27)).id).toBe("orion");
    expect(constellationOn(new Date(2026, 0, 15)).id).toBe("orion");
    expect(constellationOn(new Date(2026, 3, 10)).id).toBe("leo");
    expect(constellationOn(new Date(2026, 7, 5)).id).toBe("scorpius");
    expect(constellationOn(new Date(2026, 9, 31)).id).toBe("pegasus");
  });

  it("only draws lines between stars that exist, inside the board", () => {
    for (const c of Object.values(CONSTELLATIONS)) {
      for (const [a, b] of c.lines) {
        expect(c.stars[a]).toBeDefined();
        expect(c.stars[b]).toBeDefined();
      }
      for (const [x, y] of c.stars) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(100);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(100);
      }
    }
  });
});
