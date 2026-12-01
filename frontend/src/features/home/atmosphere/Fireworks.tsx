import { useEffect, useRef } from "react";

import { brightness, isOver, launch, stepBurst, type Burst } from "./burst";

function reducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Hanabi: fireworks bursting in the sky of the (positioned) parent (`wide`: many, big, over the whole area, each lighting it up at the bang). Takes no clicks, pauses with the page, and is still for readers who asked for less motion. */
export function Fireworks({ scale = 1, wide = false }: { scale?: number; wide?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion()) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 1;
    let h = 1;
    const fit = (): void => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const box = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(box.width));
      h = Math.max(1, Math.round(box.height));
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    fit();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    observer?.observe(canvas);

    let bursts: Burst[] = wide ? [launch(Math.random, true), launch(Math.random, true)] : [launch()];
    let wait = 0.5;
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
      wait -= dt;
      if (wait <= 0) {
        bursts.push(launch(Math.random, wide));
        wait = wide ? 0.25 + Math.random() * 0.55 : 0.7 + Math.random() * 0.9;
      }
      bursts = bursts.map((b) => stepBurst(b, dt)).filter((b) => !isOver(b));
      ctx.clearRect(0, 0, w, h);
      const unit = Math.max(1.2, (w / 1000) * 2.2 * scale);
      for (const b of bursts) {
        const a = brightness(b);
        if (wide && b.age < 0.45) {
          // the flash of the bang lights up the air around it
          const r = Math.max(w, h) * 0.34;
          const flash = ctx.createRadialGradient(b.x * w, b.y * h, 0, b.x * w, b.y * h, r);
          flash.addColorStop(0, `hsla(${b.hue}, 100%, 78%, ${((1 - b.age / 0.45) * 0.5).toFixed(3)})`);
          flash.addColorStop(1, `hsla(${b.hue}, 100%, 70%, 0)`);
          ctx.fillStyle = flash;
          ctx.beginPath();
          ctx.arc(b.x * w, b.y * h, r, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const s of b.sparks) {
          ctx.fillStyle = `hsla(${b.hue}, 95%, 68%, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, unit * (0.6 + a * 0.7), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
    frame = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [scale, wide]);

  return <canvas ref={canvasRef} className="hm-particles" aria-hidden />;
}
