/**
 * Sound for the Home, made in the browser with the Web Audio API: no audio files to download or license.
 * Everything is off until the reader turns it on (the speaker button). The browser only lets sound start after a
 * click or tap, so the context is created on that click, and resumed on the next one after a page reload.
 *
 * All functions are safe to call anywhere: with sound off, or in a browser without Web Audio (and in tests), they do nothing.
 */

import { nextGap, nextStep, noteFrequency, type Mood } from "./music";

type AudioContextClass = typeof AudioContext;

let enabled = false;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let ambientWanted = false;
let ambient: { stop: () => void } | null = null;
let unlockListening = false;
let lullabyStop: (() => void) | null = null;
let rainWanted = false;
let rain: { stop: () => void } | null = null;
let musicMood: Mood | null = null;
let music: { stop: () => void } | null = null;
let fireworksWanted = false;
let fireworks: { stop: () => void } | null = null;

const MASTER_VOLUME = 0.8;

function audioContextClass(): AudioContextClass | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: AudioContextClass; webkitAudioContext?: AudioContextClass };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/** The running context, or null when sound is off or unavailable. */
function context(): AudioContext | null {
  if (!enabled) return null;
  const AC = audioContextClass();
  if (!AC) return null;
  try {
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = MASTER_VOLUME;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
  } catch {
    return null;
  }
  return ctx;
}

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (!noise || noise.sampleRate !== c.sampleRate) {
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

/** A burst of filtered noise whose filter sweeps from f0 to f1: paper, wind, wood, sparkle. */
function noiseBurst(c: AudioContext, t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, q: number, peak: number, attack = 0.006): void {
  const source = c.createBufferSource();
  source.buffer = noiseBuffer(c);
  source.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f0, t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  source.connect(filter).connect(gain).connect(master!);
  source.start(t, Math.random() * 1.5);
  source.stop(t + dur + 0.05);
}

/** A pitched note that fades away: bells, thuds. */
function tone(c: AudioContext, t: number, freq: number, dur: number, peak: number, endFreq = freq, type: OscillatorType = "sine", out?: AudioNode): void {
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peak, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(out ?? master!);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

/** A held, soft note that swells in and out slowly: the pad under the lullaby. */
function pad(c: AudioContext, t: number, freq: number, dur: number, peak: number, out: AudioNode): void {
  const osc = c.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, t);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peak, t + dur * 0.35);
  gain.gain.linearRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

// ── one-shot sounds. `after` is how many seconds from now ─────────────────────────────────────────────

/** A page being flipped or fluttering past. */
export function flutter(after = 0, volume = 1): void {
  const c = context();
  if (!c) return;
  const t = c.currentTime + after;
  for (let k = 0; k < 3; k++) noiseBurst(c, t + k * 0.065, 0.1, "bandpass", rand(2800, 4600), 1700, 1.1, 0.11 * volume);
}

/** A book or a gust of pages rushing across the room. */
export function whoosh(after = 0, duration = 0.9, volume = 1): void {
  const c = context();
  if (!c) return;
  noiseBurst(c, c.currentTime + after, duration, "bandpass", rand(260, 420), rand(1500, 2400), 0.7, 0.17 * volume, duration * 0.4);
}

/** A wooden knock, like a book set down on a table. */
export function tock(after = 0, volume = 1): void {
  const c = context();
  if (!c) return;
  const t = c.currentTime + after;
  tone(c, t, 230, 0.14, 0.32 * volume, 85);
  noiseBurst(c, t, 0.05, "lowpass", 1400, 400, 0.8, 0.2 * volume, 0.002);
}

/** One footstep on a wooden stair. */
export function step(after = 0, volume = 1): void {
  const c = context();
  if (!c) return;
  const t = c.currentTime + after;
  tone(c, t, 120, 0.11, 0.26 * volume, 60);
  noiseBurst(c, t, 0.07, "lowpass", 900, 250, 0.7, 0.16 * volume, 0.002);
}

/** Going up or down the staircase. */
export function stairs(): void {
  for (let i = 0; i < 5; i++) step(i * 0.17, 0.8 + (i % 2) * 0.2);
}

/** Opening a shelf: a rustle of pages and a soft knock. */
export function openShelf(): void {
  flutter(0, 0.9);
  tock(0.18, 0.5);
}

/** The glittering bell of the recommendation appearing. */
export function chime(after = 0): void {
  const c = context();
  if (!c) return;
  const t = c.currentTime + after;
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
    tone(c, t + i * 0.09, f, 1.9, 0.15 / (1 + i * 0.25));
    tone(c, t + i * 0.09, f * 2.76, 0.7, 0.035); // the inharmonic partial that makes it sound like a bell
  });
  noiseBurst(c, t + 0.05, 0.9, "highpass", 6500, 9000, 0.7, 0.03, 0.05);
}

/** A country chosen on the globe: two soft bell notes. */
export function pickCountry(): void {
  const c = context();
  if (!c) return;
  const t = c.currentTime;
  tone(c, t, 784, 0.9, 0.18);
  tone(c, t + 0.1, 1174.7, 1.1, 0.15);
}

/** The globe opening: a short whirr. */
export function globeOpen(): void {
  const c = context();
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, 0.5, "bandpass", 500, 1600, 2.2, 0.09, 0.15);
  tone(c, t + 0.28, 660, 0.5, 0.1);
}

/** The flight of the recommendation: pages flutter and books whoosh when each one leaves, then the bell rings. */
export function reveal(flyers: ReadonlyArray<{ kind: "page" | "book"; delay: number }>, arrival: number): void {
  if (!context()) return;
  flyers.slice(0, 26).forEach((f, i) => {
    if (f.kind === "book") whoosh(f.delay + 0.05, 0.85, 0.7);
    else if (i % 2 === 0) flutter(f.delay + 0.05, 0.8);
  });
  chime(arrival);
}

// ── ambience: room tone and a crackling fire, looped while the Home is open ──────────────────────────────

function buildAmbient(c: AudioContext): { stop: () => void } {
  const source = c.createBufferSource();
  source.buffer = noiseBuffer(c);
  source.loop = true;
  const low = c.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 320;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, c.currentTime);
  gain.gain.linearRampToValueAtTime(0.045, c.currentTime + 2.5); // fades in
  source.connect(low).connect(gain).connect(master!);
  source.start();

  const crackle = window.setInterval(() => {
    const now = context();
    if (!now || Math.random() > 0.55) return;
    const t = now.currentTime;
    const pops = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < pops; i++) noiseBurst(now, t + i * rand(0.02, 0.08), rand(0.015, 0.05), "highpass", rand(1500, 3500), 900, 0.8, rand(0.015, 0.06), 0.001);
  }, 380);

  return {
    stop: () => {
      window.clearInterval(crackle);
      const t = c.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0.0001, t + 0.6);
      source.stop(t + 0.7);
    },
  };
}

function maybeStartAmbient(): void {
  if (!ambientWanted || ambient) return;
  const c = context();
  if (!c || c.state !== "running") return;
  ambient = buildAmbient(c);
}

/** After a reload the browser keeps the context asleep until the next click or tap: wake it then. */
function unlockOnNextGesture(): void {
  if (unlockListening || typeof document === "undefined") return;
  unlockListening = true;
  const wake = (): void => {
    const c = context();
    if (!c) return;
    void c.resume().then(() => {
      maybeStartAmbient();
      maybeStartRain();
      maybeStartMusic();
      maybeStartFireworks();
      if (c.state === "running") {
        document.removeEventListener("pointerdown", wake);
        unlockListening = false;
      }
    });
  };
  document.addEventListener("pointerdown", wake);
}

/** Ask for the ambience (on while the Home is shown). It only sounds when sound is on. */
export function startAmbient(): void {
  ambientWanted = true;
  maybeStartAmbient();
}

export function stopAmbient(): void {
  ambientWanted = false;
  ambient?.stop();
  ambient = null;
}

// ── rain on the glass: a soft, steady hush under the room tone, while it rains outside the window ──────

function buildRain(c: AudioContext): { stop: () => void } {
  const source = c.createBufferSource();
  source.buffer = noiseBuffer(c);
  source.loop = true;
  const high = c.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = 700;
  const low = c.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 5200;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, c.currentTime);
  gain.gain.linearRampToValueAtTime(0.05, c.currentTime + 1.8); // it begins gently
  source.connect(high).connect(low).connect(gain).connect(master!);
  source.start();
  // here and there a heavier drop on the pane
  const drops = window.setInterval(() => {
    const now = context();
    if (!now || Math.random() > 0.5) return;
    noiseBurst(now, now.currentTime, rand(0.02, 0.05), "bandpass", rand(2200, 4200), 1400, 1.4, rand(0.02, 0.05), 0.002);
  }, 260);
  return {
    stop: () => {
      window.clearInterval(drops);
      const t = c.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0.0001, t + 0.8);
      source.stop(t + 0.9);
    },
  };
}

function maybeStartRain(): void {
  if (!rainWanted || rain) return;
  const c = context();
  if (!c || c.state !== "running") return;
  rain = buildRain(c);
}

/** Rain outside: the hush of it joins the room tone while it rains (only when sound is on). */
export function setRain(on: boolean): void {
  rainWanted = on;
  if (on) {
    maybeStartRain();
    return;
  }
  rain?.stop();
  rain = null;
}

// ── music: a slow tune that follows the season and the hour, over a soft drone ─────────────────────────

function buildMusic(c: AudioContext): { stop: () => void } {
  // the drone: the tonic and a fifth above it, very quiet, that swells in
  const out = c.createGain();
  out.gain.setValueAtTime(0.0001, c.currentTime);
  out.gain.linearRampToValueAtTime(1, c.currentTime + 3);
  out.connect(master!);
  const low = c.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 500;
  low.connect(out);
  const drones = [0, 1].map((i) => {
    const osc = c.createOscillator();
    osc.type = "sine";
    const g = c.createGain();
    g.gain.value = i === 0 ? 0.018 : 0.011;
    osc.connect(g).connect(low);
    osc.start();
    return osc;
  });
  const tuneDrone = (mood: Mood): void => {
    const t = c.currentTime;
    drones[0]!.frequency.setTargetAtTime(mood.root / 2, t, 1.5);
    drones[1]!.frequency.setTargetAtTime((mood.root / 2) * 2 ** (mood.drone / 12), t, 1.5);
  };
  let step = 3;
  let timer = 0;
  const play = (): void => {
    const mood = musicMood;
    const now = context();
    if (mood && now) {
      tuneDrone(mood);
      step = nextStep(mood, step);
      const f = noteFrequency(mood, step);
      const t = now.currentTime;
      tone(now, t, f, 2.4, 0.05 * mood.volume, f, mood.voice, out); // the note
      tone(now, t, f * 2, 1.2, 0.012 * mood.volume, f * 2, "sine", out); // its soft overtone
      if (Math.random() < 0.25) tone(now, t + 0.35, noteFrequency(mood, step + 2), 2, 0.03 * mood.volume, undefined, mood.voice, out); // sometimes a second one follows
    }
    timer = window.setTimeout(play, 1000 * (mood ? nextGap(mood) : 2));
  };
  if (musicMood) tuneDrone(musicMood);
  timer = window.setTimeout(play, 1200);
  return {
    stop: () => {
      window.clearTimeout(timer);
      const t = c.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0.0001, t + 1);
      for (const osc of drones) osc.stop(t + 1.1);
    },
  };
}

function maybeStartMusic(): void {
  if (!musicMood || music) return;
  const c = context();
  if (!c || c.state !== "running") return;
  music = buildMusic(c);
}

/** The tune of the library for this season and hour, or null for silence. It changes smoothly, without restarting; it only sounds when sound is on. */
export function setMusic(mood: Mood | null): void {
  musicMood = mood;
  if (mood) {
    maybeStartMusic();
    return;
  }
  music?.stop();
  music = null;
}

// ── hanabi: fireworks in the distance ─────────────────────────────────────────────────────────────

/** One firework: a low thump, a crack and the crackle of falling sparks. */
export function boom(after = 0, volume = 1): void {
  const c = context();
  if (!c) return;
  const t = c.currentTime + after;
  tone(c, t, 95, 0.5, 0.3 * volume, 38);
  noiseBurst(c, t, 0.12, "bandpass", 1800, 600, 0.9, 0.14 * volume, 0.002);
  noiseBurst(c, t + 0.25, 0.9, "highpass", 5000, 7500, 0.7, 0.05 * volume, 0.05);
}

function buildFireworks(): { stop: () => void } {
  let timer = 0;
  const next = (): void => {
    boom(0, 0.5 + Math.random() * 0.5);
    if (Math.random() < 0.35) boom(rand(0.15, 0.4), 0.4);
    timer = window.setTimeout(next, rand(900, 2600));
  };
  timer = window.setTimeout(next, 600);
  return { stop: () => window.clearTimeout(timer) };
}

function maybeStartFireworks(): void {
  if (!fireworksWanted || fireworks) return;
  const c = context();
  if (!c || c.state !== "running") return;
  fireworks = buildFireworks();
}

/** Fireworks sounding far away, while the sky of the library has them (only when sound is on). */
export function setFireworks(on: boolean): void {
  fireworksWanted = on;
  if (on) {
    maybeStartFireworks();
    return;
  }
  fireworks?.stop();
  fireworks = null;
}

/** The speaker button. Call it from the click so the browser lets the sound start. */
export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (!on) {
    ambient?.stop();
    ambient = null;
    rain?.stop();
    rain = null;
    music?.stop();
    music = null;
    fireworks?.stop();
    fireworks = null;
    lullabyStop?.();
    return;
  }
  context();
  maybeStartAmbient();
  maybeStartRain();
  maybeStartMusic();
  maybeStartFireworks();
  unlockOnNextGesture();
}

export function isSoundEnabled(): boolean {
  return enabled;
}

/** Sound was left on in an earlier visit: enable it without touching audio yet (the browser forbids that before a click). */
export function restoreSoundEnabled(): void {
  enabled = true;
  unlockOnNextGesture();
}

/** The hourglass: a soft glass tap and a trickle of falling sand. */
export function sand(): void {
  const c = context();
  if (!c) return;
  const t = c.currentTime;
  tone(c, t, 1320, 0.18, 0.05);
  tone(c, t + 0.01, 1980, 0.12, 0.03);
  for (let i = 0; i < 5; i++) noiseBurst(c, t + 0.1 + i * 0.07, 0.09, "highpass", 5200, 4200, 0.7, 0.03);
}

/**
 * The rose opens: a soft rustle of petals while they fly in, and one glass note as each labelled petal lands.
 * `landings` are the moments, in seconds from now, at which the petals settle.
 */
export function bloom(landings: readonly number[]): void {
  const c = context();
  if (!c) return;
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const t = c.currentTime;
  for (let i = 0; i < 6; i++) noiseBurst(c, t + 0.15 + i * 0.4, 0.5, "highpass", 3000, 1800, 0.7, 0.02);
  landings.slice(0, 12).forEach((at, i) => {
    const octave = Math.floor(i / scale.length) + 1;
    tone(c, t + at, scale[i % scale.length]! * octave, 1.1, 0.05);
  });
}

/**
 * The window opens onto the forest: a long whoosh that rises as the camera goes through the glass, a run of glass
 * notes that climb with it, a low swell, and a shimmer when the light flashes and the forest appears.
 */
export function portal(): void {
  const c = context();
  if (!c) return;
  const t = c.currentTime;
  const scale = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
  noiseBurst(c, t + 0.1, 2.6, "bandpass", 220, 3200, 1.1, 0.06, 1.4);
  tone(c, t + 0.2, 110, 2.8, 0.05, 220);
  scale.forEach((freq, i) => tone(c, t + 0.9 + i * 0.22, freq, 1.2, 0.04));
  noiseBurst(c, t + 2.2, 1.8, "highpass", 5000, 2200, 0.7, 0.03, 0.2);
}

// ── the lullaby ───────────────────────────────────────────────────────────────────────────────────────

/** Four slow chords (A minor, F, C, G): the three notes of each, low, and the same three an octave or two higher. */
const LULLABY_CHORDS = [
  [110, 164.81, 220],
  [87.31, 130.81, 174.61],
  [130.81, 196, 261.63],
  [98, 146.83, 196],
];
const LULLABY_BAR = 8;
const LULLABY_STEP = LULLABY_BAR / 6;
const LULLABY_ARPEGGIO = [0, 1, 2, 1, 2, 1];

/**
 * A soft, low melody for the background while a story is told: a pad of slow chords under a music box that picks out
 * their notes, now and then leaving a gap, like someone humming. It fades in, and fades out when stopped. Returns the
 * function that stops it; with sound off it does nothing.
 */
export function lullaby(): () => void {
  const c = context();
  if (!c) return () => undefined;
  lullabyStop?.();
  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, c.currentTime);
  bus.gain.linearRampToValueAtTime(1, c.currentTime + 4);
  bus.connect(master!);

  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let bar = 0;
  let nextBar = c.currentTime + 0.3;

  const schedule = (): void => {
    if (stopped) return;
    while (nextBar < c.currentTime + 4) {
      const chord = LULLABY_CHORDS[bar % LULLABY_CHORDS.length]!;
      for (const freq of chord) pad(c, nextBar, freq, LULLABY_BAR + 2, 0.016, bus);
      LULLABY_ARPEGGIO.forEach((index, i) => {
        if (Math.random() < 0.22) return; // a rest
        const freq = chord[index]! * (i % 3 === 2 ? 4 : 2);
        const at = nextBar + i * LULLABY_STEP + rand(0, 0.08);
        tone(c, at, freq, 2.6, 0.02, freq, "sine", bus);
        tone(c, at, freq * 2.76, 1.2, 0.004, freq * 2.76, "sine", bus); // a little bell in the note
      });
      bar += 1;
      nextBar += LULLABY_BAR;
    }
    timer = setTimeout(schedule, 1000);
  };
  schedule();

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    if (lullabyStop === stop) lullabyStop = null;
    try {
      bus.gain.cancelScheduledValues(c.currentTime);
      bus.gain.setValueAtTime(bus.gain.value, c.currentTime);
      bus.gain.linearRampToValueAtTime(0.0001, c.currentTime + 1.5);
    } catch {
      /* the context may already be closed */
    }
    setTimeout(() => bus.disconnect(), 2500);
  };
  lullabyStop = stop;
  return stop;
}
