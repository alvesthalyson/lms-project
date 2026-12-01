import type { MutableRefObject } from "react";

import { phaseAt } from "../daylight";
import type { Room } from "../config";
import { FestiveLights } from "./FestiveLights";
import { Fireworks } from "./Fireworks";
import { boxStyle } from "./geometry";
import { Particles } from "./Particles";
import { seasonOf } from "./season";
import type { Pointer } from "./simulation";
import type { SceneClock } from "./scene";
import { WindowWeather } from "./WindowWeather";

interface RoomAtmosphereLayerProps {
  room: Room;
  clock: SceneClock;
  pointerRef: MutableRefObject<Pointer | null>;
}

/**
 * Everything that floats or glows over the painted room, in one layer that takes no clicks: the weather in the
 * window, the lights of Christmas, cherry petals, autumn leaves, Halloween bats, the dust in the sunbeams and, as the day ends,
 * fireflies that follow the cursor. What shows depends on the (real or chosen) date, hour and weather.
 */
export function RoomAtmosphereLayer({ room, clock, pointerRef }: RoomAtmosphereLayerProps) {
  const { atmosphere } = room;
  const phase = phaseAt(clock.hour);
  const sunny = phase === "dawn" || phase === "day" || phase === "golden";
  const evening = phase === "golden" || phase === "dusk" || phase === "night";

  return (
    <div className="hm-atmo-layer" aria-hidden data-event={clock.event} data-phase={phase}>
      <div className="hm-grade" data-season={seasonOf(clock.event)} />

      {[room.tree, atmosphere?.glass].map(
        (spot) => spot && <WindowWeather key={spot.id} spot={spot} weather={clock.weather} event={clock.event} night={phase === "night" || phase === "dusk"} />,
      )}

      {atmosphere && sunny && (
        <div className="hm-motes" style={{ ...boxStyle(atmosphere.beams) }} data-testid="dust">
          <Particles kind="dust" count={34} scale={0.9} />
        </div>
      )}

      {clock.event === "sakura" && <Particles kind="petal" count={40} scale={2} className="hm-season" />}
      {clock.event === "autumn" && <Particles kind="leaf" count={26} scale={2.3} className="hm-season" />}
      {clock.event === "christmas" && atmosphere && <FestiveLights atmosphere={atmosphere} aspect={room.aspect} />}
      {clock.event === "halloween" && atmosphere && <FestiveLights atmosphere={atmosphere} aspect={room.aspect} look="halloween" />}
      {clock.event === "hanabi" && atmosphere && <FestiveLights atmosphere={atmosphere} aspect={room.aspect} look="hanabi" />}
      {clock.event === "hanabi" && clock.weather !== "rain" && <Fireworks wide scale={1.6} />}
      {clock.event === "halloween" && <Particles kind="bat" count={5} scale={2.6} className="hm-season" />}

      {evening && <Particles kind="firefly" count={20} scale={1} pointerRef={pointerRef} className="hm-season" />}
    </div>
  );
}

