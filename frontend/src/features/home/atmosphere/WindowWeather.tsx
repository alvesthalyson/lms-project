import type { Hotspot } from "../config";
import { boxStyle, clipOf } from "./geometry";
import { Fireworks } from "./Fireworks";
import { Particles } from "./Particles";
import type { Event } from "./season";
import type { Weather } from "./weather";

interface WindowWeatherProps {
  /** The round stained-glass window. */
  spot: Hotspot;
  weather: Weather;
  /** After dark the sun becomes a pale moon-glow. */
  night: boolean;
  /** The festival of the date: fireworks in August, bats at Halloween. */
  event?: Event;
}

/** The weather outside, seen through the stained-glass window: rain running on the glass, snow, cloud or sun. */
export function WindowWeather({ spot, weather, night, event = "none" }: WindowWeatherProps) {
  const fireworks = event === "hanabi" && weather !== "rain"; // rain puts the fireworks out
  return (
    <div className={`hm-weather hm-weather--${weather}${night ? " hm-weather--night" : ""}${fireworks ? " hm-weather--hanabi" : ""}`} style={{ ...boxStyle(spot), clipPath: clipOf(spot) }} data-weather={weather} aria-hidden>
      {weather === "rain" && (
        <>
          <Particles kind="rain" count={80} scale={4} />
          <span className="hm-weather-drips" />
        </>
      )}
      {weather === "snow" && <Particles kind="snow" count={46} scale={4} />}
      {weather === "clear" && !fireworks && <span className="hm-weather-sun" />}
      {fireworks && <Fireworks />}
      {event === "halloween" && <Particles kind="bat" count={3} scale={2.2} />}
    </div>
  );
}
