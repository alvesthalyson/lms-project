import { describe, expect, it } from "vitest";

import { DEFAULT_COUNT, advance, populate, spawn, twinkle, type Kind } from "./simulation";

/** A repeatable "random": the same numbers every time. */
function seeded(seed = 7): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const KINDS: Kind[] = ["rain", "snow", "petal", "leaf", "dust", "firefly", "bat"];

describe("particles", () => {
  it("fills an area with the default amount of each kind, all inside it", () => {
    for (const kind of KINDS) {
      const list = populate(kind, DEFAULT_COUNT[kind], seeded());
      expect(list).toHaveLength(DEFAULT_COUNT[kind]);
      for (const p of list) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(1);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(1);
      }
    }
  });

  it("makes rain fall fast, snow slowly, and petals drift sideways as they fall", () => {
    const rng = seeded(3);
    expect(spawn("rain", rng).vy).toBeGreaterThan(spawn("snow", rng).vy * 5);
    expect(spawn("petal", rng).vx).toBeGreaterThan(0);
  });

  it("makes bats cross the sky sideways and come back from the other side", () => {
    const bat = { ...spawn("bat", seeded(2)), x: 1.09, vx: 0.08 };
    expect(bat.y).toBeLessThan(0.7);
    const next = advance(bat, "bat", 0.1, 1, seeded(5));
    expect(next.x).toBeLessThan(0);
    expect(next.x).toBeGreaterThanOrEqual(-0.1);
  });

  it("brings a particle that fell out of the area back in at the top", () => {
    const fallen = { ...spawn("snow", seeded()), y: 1.2 };
    const next = advance(fallen, "snow", 0.016, 1, seeded(5));
    expect(next.y).toBeLessThan(0.1);
  });

  it("keeps dust and fireflies in the area by wrapping around", () => {
    for (const kind of ["dust", "firefly"] as const) {
      const p = { ...spawn(kind, seeded()), x: 0.999, vx: 0.5 };
      const next = advance(p, kind, 0.1, 1);
      expect(next.x).toBeGreaterThanOrEqual(0);
      expect(next.x).toBeLessThan(1);
    }
  });

  it("draws fireflies towards the cursor when it is near, and not when it is far", () => {
    const base = { ...spawn("firefly", seeded()), x: 0.3, y: 0.5, vx: 0, vy: 0, phase: 0 };
    let near = base;
    let far = base;
    for (let i = 0; i < 30; i++) {
      near = advance(near, "firefly", 0.05, i * 0.05, seeded(), { x: 0.5, y: 0.5 });
      far = advance(far, "firefly", 0.05, i * 0.05, seeded(), { x: 0.99, y: 0.99 });
    }
    expect(near.x).toBeGreaterThan(base.x + 0.01); // moved towards the cursor, on its right
    expect(near.x).toBeLessThan(0.6); // gently: it did not shoot past it
    const drift = Math.hypot(far.x - base.x, far.y - base.y);
    expect(drift).toBeLessThan(Math.hypot(near.x - base.x, near.y - base.y));
  });

  it("never lets a firefly dart: its speed is capped", () => {
    let p = { ...spawn("firefly", seeded()), x: 0.1, y: 0.1 };
    for (let i = 0; i < 200; i++) p = advance(p, "firefly", 0.05, i * 0.05, seeded(), { x: 0.9, y: 0.9 });
    expect(Math.hypot(p.vx, p.vy)).toBeLessThanOrEqual(0.141);
  });

  it("twinkles between 0 and 1", () => {
    const p = spawn("dust", seeded());
    for (let t = 0; t < 20; t += 0.7) {
      const v = twinkle(p, t);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});
