/**
 * The little things that float in the air of the library: rain, snow, cherry petals, autumn leaves, dust in the
 * light and fireflies. This file is only the simulation (positions and speeds in 0..1 of the area they live in), so
 * it is easy to test; Particles.tsx draws it.
 */
export type Kind = "rain" | "snow" | "petal" | "leaf" | "dust" | "firefly" | "bat";

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Relative size, 0.5..1.5. */
  size: number;
  /** Sway/twinkle phase, radians. */
  phase: number;
  spin: number;
  angle: number;
  /** Which colour of the kind's palette. */
  tone: number;
}

/** A random source in [0, 1): replaceable so that tests are repeatable. */
export type Rng = () => number;

/** How many of each fill an area, by default (they scale with the area when drawn). */
export const DEFAULT_COUNT: Readonly<Record<Kind, number>> = { rain: 90, snow: 70, petal: 26, leaf: 20, dust: 38, firefly: 22, bat: 6 };

const rand = (rng: Rng, a: number, b: number): number => a + (b - a) * rng();

export function spawn(kind: Kind, rng: Rng = Math.random, anywhere = true): Particle {
  const base: Particle = { x: rng(), y: anywhere ? rng() : -0.05, vx: 0, vy: 0, size: rand(rng, 0.6, 1.4), phase: rng() * Math.PI * 2, spin: 0, angle: 0, tone: Math.floor(rng() * 3) };
  switch (kind) {
    case "rain":
      return { ...base, vx: -0.05, vy: rand(rng, 1.1, 1.7), size: rand(rng, 0.6, 1.2) };
    case "snow":
      return { ...base, vx: rand(rng, -0.015, 0.015), vy: rand(rng, 0.05, 0.13), size: rand(rng, 0.5, 1.5) };
    case "petal":
      return { ...base, vx: rand(rng, 0.01, 0.045), vy: rand(rng, 0.035, 0.075), spin: rand(rng, -2, 2), angle: rng() * 6.28 };
    case "leaf":
      return { ...base, vx: rand(rng, -0.02, 0.03), vy: rand(rng, 0.045, 0.09), spin: rand(rng, -1.6, 1.6), angle: rng() * 6.28, size: rand(rng, 0.8, 1.5) };
    case "dust":
      return { ...base, vx: rand(rng, -0.006, 0.006), vy: rand(rng, -0.012, 0.004), size: rand(rng, 0.4, 1.1) };
    case "firefly":
      return { ...base, vx: rand(rng, -0.02, 0.02), vy: rand(rng, -0.02, 0.02), size: rand(rng, 0.7, 1.3) };
    case "bat": // a bat crosses the sky, left to right or right to left, on a wavy path in the upper part
      return { ...base, y: rand(rng, 0.08, 0.6), vx: (rng() < 0.5 ? -1 : 1) * rand(rng, 0.05, 0.1), vy: 0, size: rand(rng, 0.8, 1.4) };
  }
}

export function populate(kind: Kind, count: number, rng: Rng = Math.random): Particle[] {
  return Array.from({ length: count }, () => spawn(kind, rng));
}

export interface Pointer {
  x: number;
  y: number;
}

/** How near (0..1 of the area) a firefly must be to feel the cursor, and how hard it is drawn to it. */
const FIREFLY_RANGE = 0.5;

/**
 * Move a particle by `dt` seconds (`t` is the time in seconds, for the swaying). Particles that leave the area come
 * back from the other side, so the sky never empties. Fireflies drift on their own and are drawn towards `pointer`.
 */
export function advance(p: Particle, kind: Kind, dt: number, t: number, rng: Rng = Math.random, pointer: Pointer | null = null): Particle {
  let { x, y, vx, vy, angle } = p;
  switch (kind) {
    case "rain":
      break;
    case "snow":
    case "petal":
    case "leaf":
      x += Math.sin(t * 0.9 + p.phase) * 0.012 * dt * 10;
      angle += p.spin * dt;
      break;
    case "dust":
      x += Math.sin(t * 0.5 + p.phase) * 0.004 * dt * 10;
      y += Math.cos(t * 0.37 + p.phase) * 0.003 * dt * 10;
      break;
    case "bat":
      y += Math.sin(t * 1.7 + p.phase) * 0.02 * dt * 10;
      break;
    case "firefly": {
      vx += Math.sin(t * 0.7 + p.phase * 3) * 0.05 * dt;
      vy += Math.cos(t * 0.6 + p.phase * 2) * 0.05 * dt;
      if (pointer) {
        const dx = pointer.x - x;
        const dy = pointer.y - y;
        const dist = Math.hypot(dx, dy);
        if (dist < FIREFLY_RANGE && dist > 0.02) {
          const pull = (1 - dist / FIREFLY_RANGE) * 0.5 * dt; // gentle: they follow, they do not dart
          vx += (dx / dist) * pull;
          vy += (dy / dist) * pull;
        }
      }
      const speed = Math.hypot(vx, vy);
      const limit = 0.14;
      if (speed > limit) {
        vx = (vx / speed) * limit;
        vy = (vy / speed) * limit;
      }
      vx *= 1 - 0.8 * dt; // a little drag
      vy *= 1 - 0.8 * dt;
      break;
    }
  }
  x += vx * dt;
  y += vy * dt;

  // wrap around
  if (kind === "bat") {
    x = ((x + 0.1) % 1.2 + 1.2) % 1.2 - 0.1; // it leaves on one side and comes back from the other
    y = Math.min(0.9, Math.max(0.03, y));
  } else if (kind === "firefly" || kind === "dust") {
    x = ((x % 1) + 1) % 1;
    y = ((y % 1) + 1) % 1;
  } else if (y > 1.05 || x > 1.1 || x < -0.1) {
    return spawn(kind, rng, false);
  }
  return { ...p, x, y, vx, vy, angle };
}

/** The brightness of a twinkling particle (fireflies, dust): 0..1. */
export function twinkle(p: Particle, t: number, speed = 1.6): number {
  return 0.5 + 0.5 * Math.sin(t * speed + p.phase * 4);
}
