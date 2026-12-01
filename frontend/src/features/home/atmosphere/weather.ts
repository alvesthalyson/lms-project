import { useEffect, useState } from "react";

import type { Event } from "./season";

export type Weather = "clear" | "cloudy" | "rain" | "snow";
export type WeatherChoice = "auto" | Weather;

/** WMO weather codes (the ones Open-Meteo reports) grouped into what the window can show. */
export function weatherFromCode(code: number): Weather {
  if (code === 0 || code === 1) return "clear";
  if (code === 2 || code === 3 || code === 45 || code === 48) return "cloudy";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return "rain";
  return "clear";
}

/** What the window shows when nothing says otherwise: the weather the season usually brings. */
export function usualWeather(event: Event): Weather {
  if (event === "christmas" || event === "winter") return "snow";
  if (event === "autumn" || event === "halloween") return "cloudy";
  return "clear";
}

/** The weather the window shows: the presenter's choice, else the real weather where the reader is, else the usual one. */
export function resolveWeather(choice: WeatherChoice, real: Weather | null, event: Event): Weather {
  if (choice !== "auto") return choice;
  return real ?? usualWeather(event);
}

export async function fetchWeather(lat: number, lon: number, fetcher: typeof fetch = fetch): Promise<Weather | null> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=weather_code`;
    const response = await fetcher(url);
    if (!response.ok) return null;
    const body = (await response.json()) as { current?: { weather_code?: unknown } };
    const code = body.current?.weather_code;
    return typeof code === "number" ? weatherFromCode(code) : null;
  } catch {
    return null;
  }
}

const REFRESH_MS = 30 * 60 * 1000;

/**
 * The real weather where the reader is. It asks the browser for the position only when `enabled` (the reader chose
 * it), and the position never leaves the browser except as two rounded numbers sent to the weather service.
 */
export function useRealWeather(enabled: boolean): Weather | null {
  const [weather, setWeather] = useState<Weather | null>(null);
  useEffect(() => {
    if (!enabled || typeof navigator === "undefined" || !navigator.geolocation) {
      setWeather(null);
      return;
    }
    let alive = true;
    let timer: number | undefined;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const load = (): void => {
          void fetchWeather(coords.latitude, coords.longitude).then((w) => alive && w && setWeather(w));
        };
        load();
        timer = window.setInterval(load, REFRESH_MS);
      },
      () => alive && setWeather(null),
      { maximumAge: REFRESH_MS, timeout: 10_000 },
    );
    return () => {
      alive = false;
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, [enabled]);
  return weather;
}
