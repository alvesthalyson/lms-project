import { describe, expect, it, vi } from "vitest";

import { fetchWeather, resolveWeather, usualWeather, weatherFromCode } from "./weather";

describe("weatherFromCode", () => {
  it("groups the WMO codes into what the window can show", () => {
    expect([0, 1].map(weatherFromCode)).toEqual(["clear", "clear"]);
    expect([2, 3, 45].map(weatherFromCode)).toEqual(["cloudy", "cloudy", "cloudy"]);
    expect([51, 63, 80, 95].map(weatherFromCode)).toEqual(["rain", "rain", "rain", "rain"]);
    expect([71, 75, 86].map(weatherFromCode)).toEqual(["snow", "snow", "snow"]);
  });
});

describe("resolveWeather", () => {
  it("prefers the presenter's choice, then the real weather, then the usual one of the season", () => {
    expect(resolveWeather("rain", "snow", "none")).toBe("rain");
    expect(resolveWeather("auto", "cloudy", "christmas")).toBe("cloudy");
    expect(resolveWeather("auto", null, "christmas")).toBe("snow");
    expect(resolveWeather("auto", null, "none")).toBe("clear");
    expect(usualWeather("autumn")).toBe("cloudy");
    expect(usualWeather("halloween")).toBe("cloudy");
    expect(usualWeather("hanabi")).toBe("clear");
  });
});

describe("fetchWeather", () => {
  const answer = (body: unknown, ok = true) => vi.fn(() => Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response));

  it("asks for the current weather code with the position rounded to two decimals", async () => {
    const fetcher = answer({ current: { weather_code: 61 } });
    expect(await fetchWeather(35.68123, 139.76912, fetcher)).toBe("rain");
    expect(fetcher).toHaveBeenCalledWith("https://api.open-meteo.com/v1/forecast?latitude=35.68&longitude=139.77&current=weather_code");
  });

  it("gives null when the service fails or answers something else", async () => {
    expect(await fetchWeather(0, 0, answer({}, false))).toBeNull();
    expect(await fetchWeather(0, 0, answer({ current: {} }))).toBeNull();
    expect(await fetchWeather(0, 0, vi.fn(() => Promise.reject(new Error("offline"))))).toBeNull();
  });
});
