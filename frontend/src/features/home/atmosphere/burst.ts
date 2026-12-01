/**
 * A firework (hanabi): a burst of sparks that fly out from one point, slow down, fall and fade. Positions are in 0..1
 * of the area they live in. This file is only the simulation, so it is easy to test; Fireworks.tsx draws it.
 */
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Burst {
  /** Where it burst (0..1 of the area), for the flash of light. */
  x: number;
  y: number;
  sparks: Spark[];
  /** Seconds since it burst. */
  age: number;
  /** Colour, as a hue (0..360). */
  hue: number;
}

/** How long a burst lasts before it is gone. */
export const BURST_SECONDS = 1.9;
const SPARKS = 38;
const GRAVITY = 0.22;
const DRAG = 1.6;

export type Rng = () => number;

/** A new burst somewhere in the upper part of the area (`wide`: over almost all of it, and bigger, for the whole room). */
export function launch(rng: Rng = Math.random, wide = false): Burst {
  const x = wide ? 0.06 + rng() * 0.88 : 0.15 + rng() * 0.7;
  const y = wide ? 0.08 + rng() * 0.5 : 0.12 + rng() * 0.36;
  const power = (wide ? 0.3 : 0.22) + rng() * 0.16;
  const sparks = Array.from({ length: SPARKS }, (_, i) => {
    const angle = (i / SPARKS) * Math.PI * 2 + rng() * 0.2;
    const speed = power * (0.7 + rng() * 0.3);
    return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
  });
  return { x, y, sparks, age: 0, hue: Math.floor(rng() * 360) };
}

export function stepBurst(burst: Burst, dt: number): Burst {
  const slow = Math.max(0, 1 - DRAG * dt);
  const sparks = burst.sparks.map((s) => {
    const vx = s.vx * slow;
    const vy = s.vy * slow + GRAVITY * dt;
    return { x: s.x + vx * dt, y: s.y + vy * dt, vx, vy };
  });
  return { ...burst, sparks, age: burst.age + dt };
}

/** How visible the burst still is: 1 at the bang, 0 when it is over. */
export function brightness(burst: Burst): number {
  return Math.max(0, 1 - burst.age / BURST_SECONDS) ** 1.4;
}

export const isOver = (burst: Burst): boolean => burst.age >= BURST_SECONDS;
