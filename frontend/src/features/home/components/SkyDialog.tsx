import { useEffect, useRef } from "react";

import { useT } from "@/lib/i18n/useT";

import type { Weather } from "../atmosphere/weather";
import { constellationOn, moonOn, moonShape } from "../sky/sky";

interface SkyDialogProps {
  date: Date;
  weather: Weather;
  /** Opens the Science shelf; omitted when the library has no such category. */
  onScience?: () => void;
  onClose: () => void;
}

/**
 * The telescope of the third floor: the sky of the day — the phase of the moon, the constellation of the season
 * and the weather outside. Modal dialog: Esc, the X button and a click outside close it.
 */
export function SkyDialog({ date, weather, onScience, onClose }: SkyDialogProps) {
  const { t } = useT();
  const closeRef = useRef<HTMLButtonElement>(null);
  const moon = moonOn(date);
  const shape = moonShape(moon.fraction);
  const constellation = constellationOn(date);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [onClose]);

  const moonName = t(`sky.m.${moon.name}`);
  const starName = t(`sky.c.${constellation.id}`);
  const pct = Math.round(moon.illumination * 100);

  return (
    <div className="hm-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="hm-panel sky-panel" role="dialog" aria-modal="true" aria-labelledby="sky-title">
        <button ref={closeRef} type="button" className="hm-close" onClick={onClose} aria-label={t("sky.close")}>
          ×
        </button>
        <div className="sky-body">
          <header>
            <p className="hm-kicker">{t("sky.kicker")}</p>
            <h2 id="sky-title">{t("sky.title")}</h2>
            <p className="gl-hint">{t("sky.hint")}</p>
          </header>

          <div className="sky-grid">
            <figure className="sky-card">
              <svg viewBox="0 0 100 100" className="sky-art" role="img" aria-label={`${moonName}, ${t("sky.moonLit", { pct })}`}>
                <circle cx="50" cy="50" r="40" className="sky-moon-dark" />
                {shape.kind === "full" && <circle cx="50" cy="50" r="40" className="sky-moon-lit" />}
                {shape.kind === "path" && <path d={shape.d} className="sky-moon-lit" />}
                <circle cx="50" cy="50" r="40" className="sky-moon-rim" />
              </svg>
              <figcaption>
                <strong>{moonName}</strong>
                <span>{t("sky.moonLit", { pct })}</span>
              </figcaption>
            </figure>

            <figure className="sky-card">
              <svg viewBox="0 0 100 100" className="sky-art" role="img" aria-label={`${t("sky.constellation")}: ${starName}`}>
                {constellation.lines.map(([a, b]) => (
                  <line
                    key={`${a}-${b}`}
                    x1={constellation.stars[a]![0]}
                    y1={constellation.stars[a]![1]}
                    x2={constellation.stars[b]![0]}
                    y2={constellation.stars[b]![1]}
                    className="sky-line"
                  />
                ))}
                {constellation.stars.map(([x, y, size], i) => (
                  <circle key={i} cx={x} cy={y} r={1.2 + size * 0.9} className="sky-star" />
                ))}
              </svg>
              <figcaption>
                <strong>{starName}</strong>
                <span>{t("sky.constellation")}</span>
              </figcaption>
            </figure>
          </div>

          <p className="gl-status sky-weather" role="status">
            <strong>{t(`atmo.${weather}`)}.</strong> {t(`sky.tip.${weather}`)}
          </p>

          {onScience && (
            <button type="button" className="hm-pill sky-science" onClick={onScience}>
              🔭 {t("sky.science")}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
