import { useEffect, useState } from "react";

/** Readers who asked their system for less motion get the final picture at once. */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The text with every number in it scaled by `progress` (0..1), keeping each number's decimals: "146 / 148" at 0.5 is "73 / 74". */
export function interpolate(text: string, progress: number): string {
  return text.replace(/\d+(?:\.\d+)?/g, (match) => {
    const decimals = match.split(".")[1]?.length ?? 0;
    return (parseFloat(match) * progress).toFixed(decimals);
  });
}

const easeOut = (t: number): number => 1 - (1 - t) ** 3;

/** Counts the numbers of `text` up from zero the first time it appears; later changes show at once (the card flags them). */
export function useCountUp(text: string, ms = 900): string {
  const [progress, setProgress] = useState(() => (prefersReducedMotion() || typeof requestAnimationFrame !== "function" ? 1 : 0));
  useEffect(() => {
    if (progress >= 1) return undefined;
    // The clock is the one the browser hands to each animation frame (not performance.now(), which in some environments counts from another origin).
    let start: number | null = null;
    let frame = 0;
    const tick = (now: number): void => {
      start ??= now;
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      setProgress(t >= 1 ? 1 : easeOut(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it runs once, when the number appears
  }, []);
  return progress >= 1 ? text : interpolate(text, progress);
}

/** A bar or ring that starts empty and grows to `value` (the CSS transition does the moving), then follows later changes. */
export function useGrow(value: number): number {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
  useEffect(() => {
    if (typeof requestAnimationFrame !== "function") {
      setShown(value);
      return undefined;
    }
    const frame = requestAnimationFrame(() => setShown(value));
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}
