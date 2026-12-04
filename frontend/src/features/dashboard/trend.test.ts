import { describe, expect, it } from "vitest";

import { FRAME, areaPath, changePercent, dayLabel, linePath, nearestIndex, niceMax, pointsOf, xAt, yAt } from "./trend";

describe("trend geometry", () => {
  it("rounds the top of the axis up to a tidy number, never below 4", () => {
    expect([0, 3, 4, 5, 7, 12, 23, 90, 101].map(niceMax)).toEqual([4, 4, 4, 5, 10, 20, 25, 100, 200]);
  });

  it("puts the first day at the left edge of the plot, the last at the right, and zero at the bottom", () => {
    expect(xAt(0, 30)).toBe(FRAME.pad.left);
    expect(xAt(29, 30)).toBe(FRAME.width - FRAME.pad.right);
    expect(yAt(0, 10)).toBe(FRAME.height - FRAME.pad.bottom);
    expect(yAt(10, 10)).toBe(FRAME.pad.top);
    expect(yAt(99, 10)).toBe(FRAME.pad.top); // never above the top
  });

  it("draws a smooth line through every point, and an area closed along the bottom", () => {
    const points = pointsOf([{ date: "2026-12-01", loans: 1, returns: 0 }, { date: "2026-12-02", loans: 3, returns: 1 }, { date: "2026-12-03", loans: 2, returns: 2 }], "loans", 4);
    const line = linePath(points);
    expect(line.startsWith("M")).toBe(true);
    expect(line.match(/C/g)).toHaveLength(2);
    expect(areaPath(points).endsWith("Z")).toBe(true);
    expect(areaPath(points.slice(0, 1))).toBe("");
  });

  it("finds the day under the pointer, and stays inside the chart", () => {
    expect(nearestIndex(FRAME.pad.left, 30)).toBe(0);
    expect(nearestIndex(FRAME.width, 30)).toBe(29);
    expect(nearestIndex(-50, 30)).toBe(0);
    expect(nearestIndex(xAt(10, 30), 30)).toBe(10);
  });
});

describe("trend labels", () => {
  it("compares with the period before, and says nothing when there was none", () => {
    expect(changePercent(12, 10)).toBe(20);
    expect(changePercent(5, 10)).toBe(-50);
    expect(changePercent(3, 0)).toBeNull();
  });

  it("writes the day as a short label", () => {
    expect(dayLabel("2026-12-01")).toBe("Dec 1");
    expect(dayLabel("2026-12-01", "ja-JP")).toBe("12月1日");
  });
});
