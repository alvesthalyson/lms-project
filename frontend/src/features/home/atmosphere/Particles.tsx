import { useEffect, useRef, type MutableRefObject } from "react";

import { DEFAULT_COUNT, advance, populate, twinkle, type Kind, type Particle, type Pointer } from "./simulation";

interface ParticlesProps {
  kind: Kind;
  /** How many; defaults to a good amount for the kind. */
  count?: number;
  /** Where the cursor is, 0..1 of this area (fireflies follow it). Updated by the parent without re-rendering. */
  pointerRef?: MutableRefObject<Pointer | null>;
  /** Draw them larger or smaller (1 = as designed for a 1000 px wide area). */
  scale?: number;
  className?: string;
}

const PETALS = ["#ffc7d8", "#ffadc6", "#fff0f5"];
const LEAVES = ["#d97d26", "#b4501b", "#e3a52f"];

function reducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function draw(ctx: CanvasRenderingContext2D, kind: Kind, list: readonly Particle[], w: number, h: number, t: number, unit: number): void {
  ctx.clearRect(0, 0, w, h);
  for (const p of list) {
    const x = p.x * w;
    const y = p.y * h;
    const s = p.size * unit;
    switch (kind) {
      case "rain": {
        ctx.strokeStyle = "rgba(215, 232, 255, 0.8)";
        ctx.lineWidth = Math.max(1.2, s * 0.9);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + p.vx * 22 * s, y + 16 * s);
        ctx.stroke();
        break;
      }
      case "snow": {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.55 + 0.35 * p.size / 1.5})`;
        ctx.beginPath();
        ctx.arc(x, y, s * 1.6, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "petal":
      case "leaf": {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.angle);
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(t * 1.3 + p.phase))); // it tumbles
        ctx.fillStyle = (kind === "petal" ? PETALS : LEAVES)[p.tone] ?? "#fff";
        ctx.beginPath();
        if (kind === "petal") ctx.ellipse(0, 0, s * 3.2, s * 2.1, 0, 0, Math.PI * 2);
        else {
          ctx.moveTo(-s * 4, 0);
          ctx.quadraticCurveTo(0, -s * 3.4, s * 4, 0);
          ctx.quadraticCurveTo(0, s * 3.4, -s * 4, 0);
        }
        ctx.fill();
        ctx.restore();
        break;
      }
      case "dust": {
        const a = 0.15 + 0.5 * twinkle(p, t, 0.9);
        ctx.fillStyle = `rgba(255, 232, 178, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, s * 1.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "bat": {
        const flap = Math.sin(t * 11 + p.phase * 5); // the wings beat
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(p.vx < 0 ? -1 : 1, 1);
        ctx.fillStyle = "rgba(18, 8, 28, 0.92)";
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.2);
        ctx.quadraticCurveTo(s * 4, -s * (3.5 + 3 * flap), s * 8, -s * (1 + 2 * flap));
        ctx.quadraticCurveTo(s * 5.5, s * 0.6, s * 4, s * 1.2);
        ctx.quadraticCurveTo(s * 2, s * 0.2, 0, s * 2.2);
        ctx.quadraticCurveTo(-s * 2, s * 0.2, -s * 4, s * 1.2);
        ctx.quadraticCurveTo(-s * 5.5, s * 0.6, -s * 8, -s * (1 + 2 * flap));
        ctx.quadraticCurveTo(-s * 4, -s * (3.5 + 3 * flap), 0, -s * 1.2);
        ctx.fill();
        ctx.restore();
        break;
      }
      case "firefly": {
        const a = 0.25 + 0.75 * twinkle(p, t);
        const r = s * 7;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, `rgba(255, 244, 160, ${a.toFixed(3)})`);
        glow.addColorStop(0.35, `rgba(214, 240, 110, ${(a * 0.45).toFixed(3)})`);
        glow.addColorStop(1, "rgba(214, 240, 110, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
  }
}

/**
 * A canvas that fills its (positioned) parent with floating particles. It does not take clicks, stops while the page
 * is hidden, and draws nothing for readers who asked the system for less motion.
 */
export function Particles({ kind, count, pointerRef, scale = 1, className }: ParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion()) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const list: Particle[] = populate(kind, count ?? DEFAULT_COUNT[kind]);
    let w = 1;
    let h = 1;
    let unit = 1;
    const fit = (): void => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const box = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(box.width));
      h = Math.max(1, Math.round(box.height));
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      unit = Math.max(0.5, (w / 1000) * scale);
    };
    fit();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    observer?.observe(canvas);

    let frame = 0;
    let last = performance.now();
    const loop = (now: number): void => {
      frame = window.requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const pointer = pointerRef?.current ?? null;
      for (let i = 0; i < list.length; i++) list[i] = advance(list[i]!, kind, dt, t, Math.random, pointer);
      draw(ctx, kind, list, w, h, t, unit);
    };
    frame = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [kind, count, pointerRef, scale]);

  return <canvas ref={canvasRef} className={className ? `hm-particles ${className}` : "hm-particles"} aria-hidden />;
}
