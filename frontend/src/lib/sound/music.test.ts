import { describe, expect, it } from "vitest";

import { moodFor, nextGap, nextStep, noteFrequency, type MoodSeason } from "./music";

const SEASONS: MoodSeason[] = ["winter", "spring", "summer", "hanabi", "halloween", "autumn"];

function seeded(seed = 11): () => number {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

describe("moodFor", () => {
  it("gives every season its own scale", () => {
    const scales = SEASONS.map((s) => moodFor(s, 12).scale.join(","));
    expect(new Set(scales).size).toBeGreaterThanOrEqual(4);
    expect(moodFor("spring", 12).scale).toEqual([0, 2, 3, 7, 8]); // Japanese, for the cherry blossoms
  });

  it("is slower and softer at night than by day, and wakes up with the morning", () => {
    for (const season of SEASONS) {
      const night = moodFor(season, 2);
      const day = moodFor(season, 13);
      expect(night.gap).toBeGreaterThan(day.gap);
      expect(night.volume).toBeLessThan(day.volume);
      expect(moodFor(season, 6.5).gap).toBeLessThan(night.gap);
      expect(moodFor(season, 6.5).gap).toBeGreaterThan(day.gap);
    }
  });

  it("makes the summer festival livelier than a winter night", () => {
    expect(moodFor("hanabi", 20).gap).toBeLessThan(moodFor("winter", 20).gap);
  });
});

describe("the tune", () => {
  it("climbs by octaves: the step after the last degree is the tonic an octave up", () => {
    const mood = moodFor("summer", 12);
    expect(noteFrequency(mood, 0)).toBeCloseTo(mood.root);
    expect(noteFrequency(mood, mood.scale.length)).toBeCloseTo(mood.root * 2);
    expect(noteFrequency(mood, 2)).toBeCloseTo(mood.root * 2 ** (4 / 12));
  });

  it("wanders by small steps and never leaves the octaves of the mood", () => {
    const mood = moodFor("autumn", 12);
    const rng = seeded();
    let step = 4;
    const top = mood.scale.length * mood.octaves - 1;
    for (let i = 0; i < 400; i++) {
      const next = nextStep(mood, step, rng);
      expect(Math.abs(next - step)).toBeLessThanOrEqual(2);
      expect(next).toBeGreaterThanOrEqual(0);
      expect(next).toBeLessThanOrEqual(top);
      step = next;
    }
  });

  it("does not wait the same time twice, and stays near the mood's gap", () => {
    const mood = moodFor("winter", 12);
    const rng = seeded(5);
    const gaps = Array.from({ length: 50 }, () => nextGap(mood, rng));
    expect(new Set(gaps.map((g) => g.toFixed(3))).size).toBeGreaterThan(40);
    for (const gap of gaps) {
      expect(gap).toBeGreaterThanOrEqual(mood.gap * 0.6);
      expect(gap).toBeLessThanOrEqual(mood.gap * 1.5);
    }
  });
});
