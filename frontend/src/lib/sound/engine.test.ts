import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Just enough of Web Audio to see what the engine builds. Nodes chain like the real ones: a.connect(b).connect(c). */
class FakeParam {
  value = 0;
  setValueAtTime = vi.fn();
  setTargetAtTime = vi.fn();
  linearRampToValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
  cancelScheduledValues = vi.fn();
}
class FakeNode {
  frequency = new FakeParam();
  gain = new FakeParam();
  Q = { value: 0 };
  type = "";
  buffer: unknown = null;
  loop = false;
  connect = vi.fn((target: unknown) => target);
  disconnect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
}
const made = { contexts: 0, sources: 0, oscillators: 0 };
/** The clock of the fake context, so that a test can let time pass. */
const clock = { now: 10 };
class FakeAudioContext {
  get currentTime(): number {
    return clock.now;
  }
  sampleRate = 8000;
  state = "running";
  destination = new FakeNode();
  constructor() {
    made.contexts++;
  }
  resume = vi.fn(() => Promise.resolve());
  createGain = () => new FakeNode();
  createBiquadFilter = () => new FakeNode();
  createBufferSource = () => {
    made.sources++;
    return new FakeNode();
  };
  createOscillator = () => {
    made.oscillators++;
    return new FakeNode();
  };
  createBuffer = (_channels: number, length: number, rate: number) => ({ sampleRate: rate, getChannelData: () => new Float32Array(length) });
}

async function freshEngine() {
  vi.resetModules();
  return import("./engine");
}

beforeEach(() => {
  made.contexts = made.sources = made.oscillators = 0;
  clock.now = 10;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("sound engine", () => {
  it("does nothing, and never touches audio, while sound is off", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();

    sfx.flutter();
    sfx.chime();
    sfx.stairs();
    sfx.reveal([{ kind: "page", delay: 0 }], 2);
    sfx.startAmbient();

    expect(made).toEqual({ contexts: 0, sources: 0, oscillators: 0 });
  });

  it("does not break in a browser without Web Audio", async () => {
    const sfx = await freshEngine();
    sfx.setSoundEnabled(true);
    expect(() => {
      sfx.openShelf();
      sfx.chime();
      sfx.startAmbient();
      sfx.stopAmbient();
    }).not.toThrow();
  });

  it("turning sound on creates one context and the sounds then use it", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();
    sfx.setSoundEnabled(true);
    expect(made.contexts).toBe(1);

    sfx.flutter(); // three paper bursts
    expect(made.sources).toBe(3);
    sfx.tock(); // a thump and a click
    expect(made.oscillators).toBe(1);
    expect(made.sources).toBe(4);
    sfx.chime(); // four bells with an overtone each
    expect(made.oscillators).toBe(1 + 8);
    expect(made.contexts).toBe(1);
  });

  it("the recommendation flight sounds the books, some pages and then the bell", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();
    sfx.setSoundEnabled(true);

    sfx.reveal(
      [
        { kind: "book", delay: 0.1 },
        { kind: "page", delay: 0.2 },
        { kind: "page", delay: 0.3 },
      ],
      2.3,
    );
    expect(made.oscillators).toBe(8); // the chime
    // 1 whoosh + 1 page flutter (3 bursts; the second page is skipped) + 1 shimmer of the bell
    expect(made.sources).toBe(1 + 3 + 1);
  });

  it("sound off silences everything again", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();
    sfx.setSoundEnabled(true);
    sfx.setSoundEnabled(false);
    const before = { ...made };
    sfx.chime();
    sfx.flutter();
    expect(made).toEqual(before);
    expect(sfx.isSoundEnabled()).toBe(false);
  });

  it("the ambience starts with sound, crackles on a timer and stops when asked", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("AudioContext", FakeAudioContext);
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const sfx = await freshEngine();
    sfx.setSoundEnabled(true);

    sfx.startAmbient();
    expect(made.sources).toBe(1); // the room tone
    vi.advanceTimersByTime(400);
    expect(made.sources).toBeGreaterThan(1); // a crackle

    sfx.stopAmbient();
    const after = made.sources;
    vi.advanceTimersByTime(2000);
    expect(made.sources).toBe(after);
    vi.restoreAllMocks();
  });
});

describe("hourglass sound", () => {
  it("taps the glass and trickles sand when on, and is silent when off", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();
    sfx.sand();
    expect(made.contexts).toBe(0);
    sfx.setSoundEnabled(true);
    sfx.sand();
    expect(made.oscillators).toBe(2);
    expect(made.sources).toBe(5);
  });
});

describe("rose sound", () => {
  it("rustles, then plays one glass note per landing petal (at most twelve); silent when off", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();
    sfx.bloom([3, 3.1, 3.2]);
    expect(made.contexts).toBe(0);
    sfx.setSoundEnabled(true);
    sfx.bloom([3, 3.1, 3.2]);
    expect(made.oscillators).toBe(3);
    expect(made.sources).toBe(6); // the rustle
    sfx.bloom(Array.from({ length: 30 }, (_, i) => 3 + i * 0.1));
    expect(made.oscillators).toBe(3 + 12);
  });
  it("plays the portal: a whoosh, a swell, nine rising notes and a shimmer; silent when off", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();
    sfx.portal();
    expect(made.contexts).toBe(0);
    sfx.setSoundEnabled(true);
    sfx.portal();
    expect(made.oscillators).toBe(1 + 9); // the swell and the notes
    expect(made.sources).toBe(2); // the whoosh and the shimmer
  });

  it("hums a lullaby in the background that fades in, goes on scheduling, and stops; silent when off", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();
    const idle = sfx.lullaby();
    expect(made.contexts).toBe(0);
    idle();
    sfx.setSoundEnabled(true);
    const stop = sfx.lullaby();
    expect(made.oscillators).toBeGreaterThanOrEqual(3 + 6); // the first chord's pad, and most of its notes
    const first = made.oscillators;
    clock.now += 8; // a bar later, the next one comes within reach
    vi.advanceTimersByTime(1000);
    expect(made.oscillators).toBeGreaterThan(first);
    stop();
    const stopped = made.oscillators;
    vi.advanceTimersByTime(20000);
    expect(made.oscillators).toBe(stopped);
  });

  it("stops the lullaby when the sound is turned off", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();
    sfx.setSoundEnabled(true);
    sfx.lullaby();
    sfx.setSoundEnabled(false);
    const count = made.oscillators;
    vi.advanceTimersByTime(20000);
    expect(made.oscillators).toBe(count);
  });

  it("plays rain only while it rains and sound is on, and stops it with the sound", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();

    sfx.setRain(true); // sound is still off: nothing starts
    expect(made.sources).toBe(0);

    sfx.setSoundEnabled(true); // ...and when it is turned on, the rain that was wanted starts
    expect(made.sources).toBe(1);
    sfx.setRain(true); // asking again does not double it
    expect(made.sources).toBe(1);

    sfx.setRain(false);
    sfx.setRain(true);
    expect(made.sources).toBe(2);

    sfx.setSoundEnabled(false);
    const count = made.sources;
    vi.advanceTimersByTime(5000);
    expect(made.sources).toBe(count); // the drops stopped too
  });

  it("plays the music of the library only with sound on, changes mood without restarting, and stops with the sound", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const { moodFor } = await import("./music");
    const sfx = await freshEngine();

    sfx.setMusic(moodFor("winter", 22)); // sound is still off: nothing starts
    expect(made.oscillators).toBe(0);

    sfx.setSoundEnabled(true); // the tune that was wanted begins: two drone voices
    expect(made.oscillators).toBe(2);
    sfx.setMusic(moodFor("hanabi", 20)); // a new season: the same drone, retuned
    expect(made.oscillators).toBe(2);

    vi.advanceTimersByTime(1300); // the first note and its overtone
    expect(made.oscillators).toBeGreaterThanOrEqual(4);

    sfx.setMusic(null);
    sfx.setMusic(moodFor("summer", 12));
    expect(made.oscillators).toBeGreaterThanOrEqual(6); // a new tune, a new drone

    sfx.setSoundEnabled(false);
    const count = made.oscillators;
    vi.advanceTimersByTime(30000);
    expect(made.oscillators).toBe(count);
  });

  it("plays fireworks far away only while the sky has them and sound is on", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sfx = await freshEngine();

    sfx.setFireworks(true);
    vi.advanceTimersByTime(5000);
    expect(made.oscillators).toBe(0);

    sfx.setSoundEnabled(true);
    vi.advanceTimersByTime(700);
    expect(made.oscillators).toBeGreaterThanOrEqual(1); // the first thump
    const first = made.oscillators;
    vi.advanceTimersByTime(8000);
    expect(made.oscillators).toBeGreaterThan(first);

    sfx.setFireworks(false);
    const count = made.oscillators;
    vi.advanceTimersByTime(8000);
    expect(made.oscillators).toBe(count);
  });
});
