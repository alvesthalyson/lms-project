import { describe, expect, it } from "vitest";

import { BURST_SECONDS, brightness, isOver, launch, stepBurst } from "./burst";

const seeded = (): (() => number) => {
  let n = 7;
  return () => ((n = (n * 16807) % 2147483647) / 2147483647);
};

describe("fireworks", () => {
  it("bursts inside the upper part of the area, in every direction", () => {
    const burst = launch(seeded());
    expect(burst.sparks.length).toBeGreaterThan(20);
    for (const s of burst.sparks) {
      expect(s.x).toBeGreaterThan(0.1);
      expect(s.x).toBeLessThan(0.9);
      expect(s.y).toBeLessThan(0.55);
    }
    expect(Math.min(...burst.sparks.map((s) => s.vy))).toBeLessThan(0);
    expect(Math.max(...burst.sparks.map((s) => s.vy))).toBeGreaterThan(0);
  });

  it("can burst wide and big to fill a whole room, and remembers where it burst", () => {
    const rng = seeded();
    const wide = Array.from({ length: 30 }, () => launch(rng, true));
    expect(Math.min(...wide.map((x) => x.x))).toBeLessThan(0.3);
    expect(Math.max(...wide.map((x) => x.x))).toBeGreaterThan(0.7);
    for (const burst of wide) expect(burst.sparks[0]).toMatchObject({ x: burst.x, y: burst.y });
  });

  it("flies out, slows down and falls", () => {
    const first = launch(seeded());
    let burst = first;
    for (let i = 0; i < 20; i++) burst = stepBurst(burst, 0.05);
    const speed = (b: typeof first): number => Math.max(...b.sparks.map((s) => Math.hypot(s.vx, s.vy)));
    expect(speed(burst)).toBeLessThan(speed(first));
    const mean = (b: typeof first): number => b.sparks.reduce((a, s) => a + s.y, 0) / b.sparks.length;
    expect(mean(burst)).toBeGreaterThan(mean(first) - 0.2);
  });

  it("fades out and is over after its time", () => {
    let burst = launch(seeded());
    expect(brightness(burst)).toBe(1);
    burst = stepBurst(burst, BURST_SECONDS / 2);
    expect(brightness(burst)).toBeLessThan(1);
    expect(brightness(burst)).toBeGreaterThan(0);
    expect(isOver(burst)).toBe(false);
    burst = stepBurst(burst, BURST_SECONDS);
    expect(isOver(burst)).toBe(true);
    expect(brightness(burst)).toBe(0);
  });
});
