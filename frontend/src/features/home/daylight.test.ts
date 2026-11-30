import { describe, expect, it } from "vitest";

import { daylightAt, phaseAt } from "./daylight";

const alpha = (color: string): number => Number(/,\s*([\d.]+)\)$/.exec(color)![1]);

describe("daylightAt", () => {
  it("leaves the room as painted at midday", () => {
    for (const h of [9, 12, 15.5]) expect(alpha(daylightAt(h, "light").color)).toBe(0);
    expect(daylightAt(12, "light").phase).toBe("day");
  });

  it("warms the room at dawn and in the golden hour, and darkens it blue at dusk and at night", () => {
    expect(daylightAt(6, "light").color).toBe("rgba(255, 150, 140, 0.380)");
    expect(daylightAt(18.5, "light").color).toBe("rgba(255, 120, 50, 0.400)");
    expect(daylightAt(21, "light").phase).toBe("night");
    expect(daylightAt(23, "light").color).toBe("rgba(14, 22, 70, 0.500)");
    expect(daylightAt(19, "light").phase).toBe("dusk");
  });

  it("changes gradually, and midnight joins the end of the day without a jump", () => {
    const a = alpha(daylightAt(16.25, "light").color); // half way between 15.5 (0) and 17 (0.22)
    expect(a).toBeGreaterThan(0.09);
    expect(a).toBeLessThan(0.13);
    expect(daylightAt(24, "light").color).toBe(daylightAt(0, "light").color);
    expect(daylightAt(25, "light").color).toBe(daylightAt(1, "light").color);
  });

  it("is only a hint under the dark theme, whose picture already is the night", () => {
    expect(alpha(daylightAt(18.5, "dark").color)).toBeCloseTo(alpha(daylightAt(18.5, "light").color) / 2, 3);
  });

  it("names the phase of every hour of the day", () => {
    expect([3, 5, 12, 17, 19, 21].map(phaseAt)).toEqual(["night", "dawn", "day", "golden", "dusk", "night"]);
  });
});
