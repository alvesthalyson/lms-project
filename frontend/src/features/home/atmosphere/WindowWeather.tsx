import type { Hotspot } from "../config";
import { boxStyle, clipOf } from "./geometry";
import { Particles } from "./Particles";
import type { Weather } from "./weather";

interface WindowWeatherProps {
  /** The round stained-glass window. */
  spot: Hotspot;
  weather: Weather;
  /** After dark the sun becomes a pale moon-glow. */
  night: boolean;
}

/** The weather outside, seen through the stained-glass window: rain running on the glass, snow, cloud or sun. */
export function WindowWeather({ spot, weather, night }: WindowWeatherProps) {
  return (
    <div className={`hm-weather hm-weather--${weather}${night ? " hm-weather--night" : ""}`} style={{ ...boxStyle(spot), clipPath: clipOf(spot) }} data-weather={weather} aria-hidden>
      {weather === "rain" && (
        <>
          <Particles kind="rain" count={80} scale={4} />
          <span className="hm-weather-drips" />
        </>
      )}
      {weather === "snow" && <Particles kind="snow" count={46} scale={4} />}
      {weather === "clear" && <span className="hm-weather-sun" />}
    </div>
  );
}
