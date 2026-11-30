import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// The first test of a file runs cold (modules compile on demand) and can take over a second on a busy
// machine, which is longer than Testing Library's default 1 s wait for async queries.
configure({ asyncUtilTimeout: 4000 });

// Vitest runs without globals, so Testing Library's automatic cleanup is not registered: do it here.
afterEach(() => {
  cleanup();
});

// Some Node versions leave jsdom without a usable localStorage: give the tests a small in-memory one then.
if (typeof window !== "undefined" && typeof window.localStorage?.getItem !== "function") {
  const data = new Map<string, string>();
  const memory: Storage = {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, String(value)),
  };
  Object.defineProperty(window, "localStorage", { value: memory, configurable: true });
}

// jsdom does not draw: the particle canvases get "no 2D context" and simply stay empty, without its "not implemented" noise.
if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
}
