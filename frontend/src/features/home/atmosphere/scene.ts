import { useEffect, useState } from "react";
import { create } from "zustand";

import { eventOn, parseDay, type Event } from "./season";
import { resolveWeather, useRealWeather, type Weather, type WeatherChoice } from "./weather";

/**
 * The state of the "scene": the date, the hour and the weather the Home dresses itself for. By default they follow
 * the reader's clock and the weather where they are; the presenter can set them by hand in the Atmosphere panel to
 * show every look (Christmas, cherry blossom, a rainy night...). Nothing here is saved: a reload goes back to "now".
 */
interface SceneState {
  /** A day chosen by hand (`YYYY-MM-DD`), or null for today. */
  day: string | null;
  /** An hour chosen by hand (0..24, minutes as a fraction), or null for the real time. */
  hour: number | null;
  weather: WeatherChoice;
  /** Look the real weather up (asks the browser where the reader is). */
  realWeather: boolean;
  setDay: (day: string | null) => void;
  setHour: (hour: number | null) => void;
  setWeather: (weather: WeatherChoice) => void;
  setRealWeather: (on: boolean) => void;
  reset: () => void;
}

const INITIAL = { day: null, hour: null, weather: "auto", realWeather: false } as const;

export const useScene = create<SceneState>()((set) => ({
  ...INITIAL,
  setDay: (day) => set({ day }),
  setHour: (hour) => set({ hour }),
  setWeather: (weather) => set({ weather }),
  setRealWeather: (realWeather) => set({ realWeather }),
  reset: () => set({ ...INITIAL }),
}));

function minuteNow(): number {
  return Math.floor(Date.now() / 60_000);
}

export interface SceneClock {
  /** The date of the scene (the chosen day, else today). */
  date: Date;
  /** The hour of the scene, 0..24. */
  hour: number;
  event: Event;
  weather: Weather;
}

/** The scene as the Home sees it, kept up to date as the clock moves. */
export function useSceneClock(): SceneClock {
  const { day, hour, weather: choice, realWeather } = useScene();
  const [, tick] = useState(minuteNow);
  useEffect(() => {
    const timer = window.setInterval(() => tick(minuteNow()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const real = useRealWeather(realWeather);

  const now = new Date();
  const chosen = day ? parseDay(day) : null;
  const date = chosen ?? now;
  const hourNow = now.getHours() + now.getMinutes() / 60;
  const event = eventOn(date);
  return { date, hour: hour ?? hourNow, event, weather: resolveWeather(choice, real, event) };
}
