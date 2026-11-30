import type { MutableRefObject } from "react";

import { phaseAt } from "../daylight";
import type { Room } from "../config";
import { FestiveLights } from "./FestiveLights";
import { boxStyle } from "./geometry";
import { Particles } from "./Particles";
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
 * window, the lights of Christmas, cherry petals and autumn leaves, the dust in the sunbeams and, as the day ends,
 * fireflies that follow the cursor. What shows depends on the (real or chosen) date, hour and weather.
 */
export function RoomAtmosphereLayer({ room, clock, pointerRef }: RoomAtmosphereLayerProps) {
  const { atmosphere } = room;
  const phase = phaseAt(clock.hour);
  const sunny = phase === "dawn" || phase === "day" || phase === "golden";
  const evening = phase === "golden" || phase === "dusk" || phase === "night";

  return (
    <div className="hm-atmo-layer" aria-hidden data-event={clock.event} data-phase={phase}>
      {room.tree && <WindowWeather spot={room.tree} weather={clock.weather} night={phase === "night" || phase === "dusk"} />}

      {atmosphere && sunny && (
        <div className="hm-motes" style={{ ...boxStyle(atmosphere.beams) }} data-testid="dust">
          <Particles kind="dust" count={34} scale={0.9} />
        </div>
      )}

      {clock.event === "sakura" && <Particles kind="petal" count={40} scale={2} className="hm-season" />}
      {clock.event === "autumn" && <Particles kind="leaf" count={26} scale={2.3} className="hm-season" />}
      {clock.event === "christmas" && atmosphere && <FestiveLights atmosphere={atmosphere} aspect={room.aspect} />}

      {evening && <Particles kind="firefly" count={20} scale={1} pointerRef={pointerRef} className="hm-season" />}
    </div>
  );
}

