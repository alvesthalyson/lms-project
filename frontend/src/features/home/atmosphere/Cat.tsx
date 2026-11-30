import { useEffect, useRef, useState } from "react";

import * as sfx from "@/lib/sound/engine";
import { useT } from "@/lib/i18n/useT";

import type { Box } from "../config";
import { boxStyle } from "./geometry";

const STRETCH_MS = 2600;

/**
 * The cat of the library, asleep on the rug. A click wakes it: it stretches, opens its eyes, purrs, and goes back to
 * sleep. Drawn as an SVG, so it stays sharp at any size.
 */
export function Cat({ box }: { box: Box }) {
  const { t } = useT();
  const [awake, setAwake] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const wake = (): void => {
    sfx.purr();
    setAwake(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAwake(false), STRETCH_MS);
  };

  return (
    <button type="button" className={awake ? "hm-cat hm-cat--awake" : "hm-cat"} style={boxStyle(box)} onClick={wake} aria-label={t("cat.label")} title={t("cat.label")}>
      <svg viewBox="0 0 200 110" aria-hidden focusable="false">
        <ellipse className="cat-shadow" cx="100" cy="100" rx="82" ry="8" />
        <g className="cat-body">
          {/* tail curled round the body */}
          <path className="cat-fur" d="M158 92 C196 90 198 58 172 56 C160 55 156 64 164 68" fill="none" strokeWidth="11" strokeLinecap="round" />
          <path className="cat-stripe" d="M186 76 L194 74 M180 63 L188 58" fill="none" strokeWidth="3" strokeLinecap="round" />
          {/* the curled body */}
          <ellipse className="cat-fur-fill" cx="100" cy="72" rx="66" ry="30" />
          <path className="cat-stripe" d="M70 48 q4 10 0 18 M88 44 q4 12 0 22 M106 44 q4 12 0 22 M124 47 q4 10 0 19" fill="none" strokeWidth="4" strokeLinecap="round" />
          <ellipse className="cat-belly" cx="64" cy="88" rx="30" ry="12" />
          <g className="cat-head">
            <path className="cat-fur-fill" d="M30 60 L33 36 L48 48 Z M74 60 L71 36 L56 48 Z" />
            <path className="cat-ear" d="M36 52 L36 43 L43 49 Z M68 52 L68 43 L61 49 Z" />
            <ellipse className="cat-fur-fill" cx="52" cy="68" rx="29" ry="25" />
            <path className="cat-stripe" d="M52 45 v9 M44 46 l2 8 M60 46 l-2 8" fill="none" strokeWidth="3" strokeLinecap="round" />
            <ellipse className="cat-muzzle" cx="52" cy="76" rx="13" ry="9" />
            <path className="cat-nose" d="M48 71 h8 l-4 5 Z" />
            <path className="cat-mouth" d="M52 76 q-4 5 -8 2 M52 76 q4 5 8 2" fill="none" strokeWidth="1.5" strokeLinecap="round" />
            {/* asleep: two curves; awake: two bright eyes */}
            <path className="cat-eye cat-eye--shut" d="M36 66 q6 5 12 0 M56 66 q6 5 12 0" fill="none" strokeWidth="2.6" strokeLinecap="round" />
            <g className="cat-eye cat-eye--open">
              <ellipse cx="42" cy="65" rx="5.5" ry="6" fill="#9ed36a" />
              <ellipse cx="62" cy="65" rx="5.5" ry="6" fill="#9ed36a" />
              <ellipse cx="42" cy="65" rx="1.8" ry="5" fill="#1c1208" />
              <ellipse cx="62" cy="65" rx="1.8" ry="5" fill="#1c1208" />
            </g>
            <path className="cat-whisker" d="M40 78 L14 74 M40 81 L14 84 M64 78 L90 74 M64 81 L90 84" fill="none" strokeWidth="1" strokeLinecap="round" />
          </g>
          <ellipse className="cat-paw" cx="84" cy="94" rx="14" ry="7" />
        </g>
        <g className="cat-zzz" fill="#fff4d6">
          <text x="92" y="30" fontSize="14">z</text>
          <text x="106" y="20" fontSize="11">z</text>
          <text x="117" y="12" fontSize="8">z</text>
        </g>
      </svg>
    </button>
  );
}
