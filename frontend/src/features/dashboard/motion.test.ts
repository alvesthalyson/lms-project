import { describe, expect, it } from "vitest";

import { interpolate } from "./motion";

describe("interpolate", () => {
  it("scales every number and keeps the words and the decimals", () => {
    expect(interpolate("146 / 148", 0)).toBe("0 / 0");
    expect(interpolate("146 / 148", 0.5)).toBe("73 / 74");
    expect(interpolate("6.50", 0.5)).toBe("3.25");
    expect(interpolate("31%", 1)).toBe("31%");
    expect(interpolate("70 titles", 0)).toBe("0 titles");
  });
});
