import type { RoomAtmosphere } from "../config";
import { ringPoints, swagPoints } from "./geometry";

const COLORS = ["#ff5a4e", "#ffd24a", "#62d36f", "#5cabff"] as const;
const HALLOWEEN = ["#ff8a1e", "#9a5cff", "#ffb347", "#8dff6a"] as const;
const HANABI = ["#ff4d4d", "#fff1c9", "#ffb43a", "#ff7aa8"] as const; // paper lanterns of a summer festival

export type Look = "christmas" | "halloween" | "hanabi";
const PALETTES: Record<Look, readonly string[]> = { christmas: COLORS, halloween: HALLOWEEN, hanabi: HANABI };

/**
 * Christmas (and, in other colours, Halloween and the August festival): a string of lights across the top and a ring around the round window, twinkling out of step. It is
 * drawn in a viewBox with the picture's own proportions, so every bulb stays put whatever the screen size.
 */
export function FestiveLights({ atmosphere, aspect, look = "christmas" }: { atmosphere: RoomAtmosphere; aspect: number; look?: Look }) {
  const colors = PALETTES[look];
  const W = 1000;
  const H = W / aspect;
  const { rose, swag } = atmosphere;
  const ring = ringPoints(rose.x * W, rose.y * H, rose.r * W * 1.12, 26).map((b) => ({ ...b, id: "r" }));
  const string = swagPoints(
    [swag.from[0] * W, swag.from[1] * H],
    [swag.bend[0] * W, swag.bend[1] * H],
    [swag.to[0] * W, swag.to[1] * H],
    34,
  ).map((b) => ({ ...b, id: "s" }));
  const wire = `M ${swag.from[0] * W} ${swag.from[1] * H} Q ${swag.bend[0] * W} ${swag.bend[1] * H} ${swag.to[0] * W} ${swag.to[1] * H}`;
  return (
    <svg className="hm-lights" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden focusable="false" data-testid="festive-lights" data-style={look}>
      <path d={wire} className="hm-lights-wire" />
      <circle cx={rose.x * W} cy={rose.y * H} r={rose.r * W * 1.12} className="hm-lights-wire hm-lights-wire--ring" />
      {[...string, ...ring].map((b, i) => (
        <g key={`${b.id}${i}`} className="hm-bulb" style={{ animationDelay: `${((i * 0.37) % 2.4).toFixed(2)}s`, color: colors[b.tone] }}>
          <circle cx={b.x} cy={b.y} r={5.5} className="hm-bulb-halo" />
          <circle cx={b.x} cy={b.y} r={2.1} className="hm-bulb-core" />
        </g>
      ))}
    </svg>
  );
}
