/**
 * The music of the library: a slow, never-repeating tune that follows the season and the hour. This file is only the
 * theory (which scale, how fast, how loud, which note comes next), so it is easy to test; engine.ts plays it.
 */
export type MoodSeason = "winter" | "spring" | "summer" | "hanabi" | "halloween" | "autumn";

export interface Mood {
  /** The tonic, in Hz. */
  root: number;
  /** Semitones above the tonic that the tune may use. */
  scale: readonly number[];
  /** Average seconds between notes. */
  gap: number;
  /** How many octaves of the scale the tune may wander over. */
  octaves: number;
  /** 0..1, relative loudness. */
  volume: number;
  /** The voice: sine is a soft bell, triangle a wooden flute. */
  voice: OscillatorType;
  /** The drone under it, in semitones above the tonic (a fifth, mostly). */
  drone: number;
}

const MAJOR_PENTATONIC = [0, 2, 4, 7, 9] as const;
const MINOR_PENTATONIC = [0, 3, 5, 7, 10] as const;
const HIRAJOSHI = [0, 2, 3, 7, 8] as const; // the sound of Japan, for the cherry blossoms
const DORIAN = [0, 2, 3, 5, 7, 9, 10] as const;
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10] as const; // dark and uneasy, for Halloween

const BY_SEASON: Readonly<Record<MoodSeason, Mood>> = {
  winter: { root: 196, scale: MINOR_PENTATONIC, gap: 3.4, octaves: 2, volume: 0.8, voice: "sine", drone: 7 },
  spring: { root: 261.63, scale: HIRAJOSHI, gap: 2.4, octaves: 2, volume: 0.9, voice: "triangle", drone: 7 },
  summer: { root: 261.63, scale: MAJOR_PENTATONIC, gap: 1.9, octaves: 2, volume: 1, voice: "triangle", drone: 7 },
  hanabi: { root: 293.66, scale: MAJOR_PENTATONIC, gap: 1.3, octaves: 2, volume: 1, voice: "triangle", drone: 7 },
  autumn: { root: 220, scale: DORIAN, gap: 3, octaves: 2, volume: 0.85, voice: "sine", drone: 7 },
  halloween: { root: 164.81, scale: PHRYGIAN, gap: 3.8, octaves: 2, volume: 0.9, voice: "triangle", drone: 6 },
};

/** The hour (0..24) as how awake the room is: 0 in the deep of the night, 1 in the day. */
function awake(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 8 && h < 18) return 1;
  if (h >= 22 || h < 5) return 0;
  if (h >= 18) return 1 - (h - 18) / 4; // evening, getting quieter
  if (h < 8) return (h - 5) / 3; // dawn, waking
  return 1;
}

/** The mood of a season at an hour: the same tune, slower and softer at night, livelier by day. */
export function moodFor(season: MoodSeason, hour: number): Mood {
  const base = BY_SEASON[season];
  const a = awake(hour);
  return { ...base, gap: base.gap * (1.7 - 0.7 * a), volume: base.volume * (0.55 + 0.45 * a) };
}

/** The frequency of step `index` of the mood's scale, counting upward through the octaves (0 is the tonic). */
export function noteFrequency(mood: Mood, index: number): number {
  const length = mood.scale.length;
  const octave = Math.floor(index / length);
  const degree = ((index % length) + length) % length;
  return mood.root * 2 ** ((mood.scale[degree]! + 12 * octave) / 12);
}

/** The next step of the tune: a small walk up or down the scale, kept inside the octaves the mood allows. */
export function nextStep(mood: Mood, previous: number, rng: () => number = Math.random): number {
  const top = mood.scale.length * mood.octaves - 1;
  const jump = Math.floor(rng() * 5) - 2; // -2..+2
  const moved = jump === 0 ? (rng() < 0.5 ? 1 : -1) : jump;
  return Math.min(top, Math.max(0, previous + moved));
}

/** Seconds until the next note: around the mood's gap, never the same twice. */
export function nextGap(mood: Mood, rng: () => number = Math.random): number {
  return mood.gap * (0.6 + 0.9 * rng());
}
