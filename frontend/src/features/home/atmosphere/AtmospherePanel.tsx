import { useEffect, useRef, useState } from "react";

import { useT } from "@/lib/i18n/useT";
import type { Key } from "@/lib/i18n/dictionaries";

import { formatDay, presetDay, type PRESET_DAYS } from "./season";
import { useScene } from "./scene";
import type { WeatherChoice } from "./weather";

const LOOKS: ReadonlyArray<{ kind: keyof typeof PRESET_DAYS; key: Key }> = [
  { kind: "christmas", key: "atmo.christmas" },
  { kind: "winter", key: "atmo.winter" },
  { kind: "sakura", key: "atmo.sakura" },
  { kind: "summer", key: "atmo.summer" },
  { kind: "hanabi", key: "atmo.hanabi" },
  { kind: "autumn", key: "atmo.autumn" },
  { kind: "halloween", key: "atmo.halloween" },
];

const WEATHERS: ReadonlyArray<{ value: WeatherChoice; key: Key }> = [
  { value: "auto", key: "atmo.auto" },
  { value: "clear", key: "atmo.clear" },
  { value: "cloudy", key: "atmo.cloudy" },
  { value: "rain", key: "atmo.rain" },
  { value: "snow", key: "atmo.snow" },
];

function clock(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * The presenter's panel: pick the day, the hour and the weather the library dresses itself for, to show every look
 * (Christmas, cherry blossom, a rainy night...) without waiting for the calendar. "Back to normal" returns to the
 * real clock. Nothing is saved.
 */
export function AtmospherePanel() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const scene = useScene();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const today = new Date();
  const year = today.getFullYear();
  const shownDay = scene.day ?? formatDay(today);
  const shownHour = scene.hour ?? today.getHours() + today.getMinutes() / 60;
  const changed = scene.day !== null || scene.hour !== null || scene.weather !== "auto" || scene.realWeather;

  return (
    <div className="hm-atmo" ref={root}>
      <button type="button" className="hm-pill hm-pill--ghost" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
        <span aria-hidden>🎬</span> {t("atmo.open")}
        {changed && <span className="hm-atmo-dot" aria-hidden />}
      </button>
      {open && (
        <section className="hm-atmo-panel" role="dialog" aria-label={t("atmo.title")}>
          <h2>{t("atmo.title")}</h2>

          <div className="hm-atmo-row">
            <label htmlFor="atmo-date">{t("atmo.date")}</label>
            <input id="atmo-date" type="date" value={shownDay} onChange={(e) => scene.setDay(e.target.value || null)} />
            <button type="button" className="hm-atmo-chip" onClick={() => scene.setDay(null)} disabled={scene.day === null}>
              {t("atmo.today")}
            </button>
          </div>
          <div className="hm-atmo-chips" role="group" aria-label={t("atmo.looks")}>
            {LOOKS.map(({ kind, key }) => (
              <button key={kind} type="button" className="hm-atmo-chip" aria-pressed={scene.day === presetDay(kind, year)} onClick={() => scene.setDay(presetDay(kind, year))}>
                {t(key)}
              </button>
            ))}
          </div>

          <div className="hm-atmo-row">
            <label htmlFor="atmo-hour">{t("atmo.hour")}</label>
            <input id="atmo-hour" type="range" min={0} max={23.5} step={0.5} value={shownHour} onChange={(e) => scene.setHour(Number(e.target.value))} />
            <output htmlFor="atmo-hour">{clock(shownHour)}</output>
            <button type="button" className="hm-atmo-chip" onClick={() => scene.setHour(null)} disabled={scene.hour === null}>
              {t("atmo.now")}
            </button>
          </div>

          <div className="hm-atmo-chips" role="group" aria-label={t("atmo.weather")}>
            {WEATHERS.map(({ value, key }) => (
              <button key={value} type="button" className="hm-atmo-chip" aria-pressed={scene.weather === value} onClick={() => scene.setWeather(value)}>
                {t(key)}
              </button>
            ))}
          </div>
          <label className="hm-atmo-check">
            <input type="checkbox" checked={scene.realWeather} onChange={(e) => scene.setRealWeather(e.target.checked)} /> {t("atmo.real")}
          </label>

          <div className="hm-atmo-foot">
            <button type="button" className="hm-atmo-chip" onClick={() => scene.reset()} disabled={!changed}>
              {t("atmo.reset")}
            </button>
            <button type="button" className="hm-atmo-chip" onClick={() => setOpen(false)}>
              {t("atmo.close")}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
